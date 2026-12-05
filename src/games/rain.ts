/**
 * Kelime Yağmuru: yukarıdan kelimeler düşer, yere değmeden yaz.
 * Hız motorun önerdiği zorluğa ve kullanıcının temposuna göre ayarlanır.
 * Kombo çarpanı, can sistemi; zayıf tuşlu kelimeler farklı renkte ve ekstra puanlı.
 */
import { generateWords } from '../engine/textgen';
import { paramsFor } from '../engine/difficulty';
import { median } from '../engine/stats';
import { qGhostCodeFor, codeForChar } from '../layout/fLayout';
import { h } from '../ui/dom';
import { keyWeakness } from './hints';
import { genOptions } from './practice';
import { Tally } from './tally';
import type { Round, RoundEnv } from './types';

interface Drop {
  word: string;
  el: HTMLElement;
  typedEl: HTMLElement;
  restEl: HTMLElement;
  x: number;
  y: number;
  idx: number;
  weak: boolean;
  born: number;
}

export function rainRound(env: RoundEnv): Round {
  const { app, fb, hud } = env;
  const d = app.data;
  const level = env.spec.level ?? d.progress.difficulty.level;
  const tempo = paramsFor(level).tempo;
  const keyRts = Object.values(d.stats.keys).flatMap((k) => k.rts);
  const msPerChar = Math.max(220, Math.min(900, median(keyRts) || 600));
  const words = generateWords({ ...genOptions(app, env.spec, 120), maxLen: 8 });
  const avgLen = words.reduce((a, w) => a + w.length, 0) / words.length;
  const fallMs = Math.max(4500, Math.min(15000, 3500 + avgLen * msPerChar * 2.4)) / tempo;
  const spawnMs = fallMs / 2.7;
  const kw = keyWeakness(app);
  const weakKeys = new Set(Object.keys(d.stats.keys).filter((k) => d.progress.open.includes(k) && kw(k) > 0.45));

  const field = h('div', { class: 'rain' }, h('div', { class: 'ground' }));
  env.area.appendChild(field);
  hud.setItems([
    { id: 'score', label: 'Puan' },
    { id: 'lives', label: 'Can' },
    { id: 'mult', label: 'Çarpan', cls: 'combo' },
    { id: 'caught', label: 'Kelime', small: true },
    { id: 'acc', label: 'Doğruluk', small: true },
  ]);

  const tally = new Tally(d.stats);
  const drops: Drop[] = [];
  let wi = 0;
  let locked: Drop | null = null;
  let lives = 3;
  let score = 0;
  let caught = 0;
  let combo = 0;
  let start = 0;
  let lastSpawn = 0;
  let lastFrame = 0;
  let paused = false;
  let finished = false;
  const limit = env.spec.timeLimitMs ?? 90_000;
  let elapsed = 0;

  const mult = () => (combo >= 20 ? 4 : combo >= 10 ? 3 : combo >= 5 ? 2 : 1);
  const paintHud = () => {
    hud.set('score', String(score));
    hud.set('lives', '❤️'.repeat(lives) + '🤍'.repeat(Math.max(0, 3 - lives)));
    hud.set('mult', '×' + mult());
    hud.set('caught', String(caught));
    hud.set('acc', tally.chars ? '%' + Math.round((tally.correct / tally.chars) * 100) : '–');
  };
  paintHud();

  const spawn = (now: number) => {
    const word = words[wi++ % words.length];
    const typedEl = h('span', { class: 't' });
    const restEl = h('span', null, word);
    const weak = [...word].some((c) => weakKeys.has(c));
    const el = h('div', { class: 'drop' + (weak ? ' weak' : '') }, typedEl, restEl);
    const w = field.clientWidth || 1200;
    const x = 30 + Math.random() * Math.max(100, w - 60 - word.length * 20 - 40);
    field.appendChild(el);
    const drop: Drop = { word, el, typedEl, restEl, x, y: -40, idx: 0, weak, born: now };
    el.style.transform = `translate(${x}px, -40px)`;
    drops.push(drop);
  };

  const remove = (dr: Drop, cls?: string) => {
    const i = drops.indexOf(dr);
    if (i >= 0) drops.splice(i, 1);
    if (locked === dr) locked = null;
    if (cls) {
      dr.el.classList.add(cls);
      setTimeout(() => dr.el.remove(), 320);
    } else dr.el.remove();
  };

  const nextChar = () => (locked ? locked.word[locked.idx] : null);

  const end = (now: number, aborted = false) => {
    if (finished) return;
    finished = true;
    tally.words = caught;
    const result = tally.result(now);
    env.finish({
      result,
      success: lives > 0 && result.accuracy >= 0.85,
      extra: { caught, score, bestCombo: fb.bestCombo, message: lives > 0 ? `${caught} kelime yakaladın, ${score} puan! 🌧️` : `${caught} kelime yakaladın. Yağmur bu sefer hızlıydı — bir dahakine biraz yavaşlayacak.` },
      roundAcc: tally.roundAcc,
      aborted,
    });
  };

  let shownNext: string | null | undefined;
  const showNext = (c: string | null) => {
    if (c !== shownNext) {
      shownNext = c;
      fb.next(c);
    }
  };
  showNext(null);

  return {
    onChar(ch, raw, now) {
      if (finished || paused || ch === null || ch === ' ') return;
      if (!start) start = now;
      if (!locked) {
        // En alttaki eşleşen kelimeye kilitlen
        const cands = drops.filter((x) => x.word[0] === ch).sort((a, b) => b.y - a.y);
        if (cands.length) {
          locked = cands[0];
          locked.el.classList.add('locked');
        } else {
          // Eşleşen yok: Q hayaleti mi? En alttaki kelimenin ilk harfine göre bak
          const target = [...drops].sort((a, b) => b.y - a.y)[0];
          if (target) {
            const t = target.word[0];
            const r = tally.key(t, ch, raw.code, now);
            fb.key({ kind: 'error', target: t, ghost: r.ghost, wordDone: false, rt: null }, raw.code, now);
          } else tally.stray(now);
          combo = 0;
          paintHud();
          return;
        }
      }
      const dr = locked;
      const target = dr.word[dr.idx];
      const r = tally.key(target, ch, raw.code, now, dr.word[dr.idx - 1], dr.word[dr.idx - 2]);
      fb.key({ kind: r.ok ? 'correct' : 'error', target, ghost: r.ghost, wordDone: r.ok && dr.idx === dr.word.length - 1, rt: r.rt }, raw.code, now);
      if (r.ok) {
        dr.idx++;
        dr.typedEl.textContent = dr.word.slice(0, dr.idx);
        dr.restEl.textContent = dr.word.slice(dr.idx);
        if (dr.idx >= dr.word.length) {
          caught++;
          combo++;
          const pts = dr.word.length * 10 * mult() * (dr.weak ? 1.5 : 1);
          score += Math.round(pts);
          if (combo % 5 === 0) app.sound.combo(combo);
          app.particles.burstAt(dr.el, dr.weak ? '#e3a35f' : '#6fc48a', 12);
          remove(dr, 'boom');
          tally.resetRhythm();
        }
      } else {
        combo = 0;
        if (r.ghost) {
          const q = qGhostCodeFor(target);
          if (q) env.kb.ghost(q, codeForChar(target));
        }
      }
      showNext(nextChar());
      paintHud();
    },
    frame(now) {
      if (finished || paused) {
        lastFrame = now;
        return;
      }
      if (!lastFrame) lastFrame = now;
      const dt = Math.min(100, now - lastFrame);
      lastFrame = now;
      elapsed += dt;
      if (elapsed - lastSpawn >= spawnMs || drops.length === 0) {
        lastSpawn = elapsed;
        spawn(now);
      }
      const H = field.clientHeight || 500;
      const speed = (H + 40) / fallMs;
      for (const dr of [...drops]) {
        dr.y += speed * dt;
        dr.el.style.transform = `translate(${dr.x}px, ${dr.y}px)`;
        if (dr.y > H - 34) {
          lives--;
          combo = 0;
          app.sound.soft();
          remove(dr, 'boom');
          paintHud();
          if (lives <= 0) return end(now);
        }
      }
      if (locked && !drops.includes(locked)) locked = null;
      showNext(nextChar());
      if (elapsed >= limit) end(now);
    },
    remainingMs: () => Math.max(0, limit - elapsed),
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    abort(now) {
      end(now, true);
    },
    destroy() {
      finished = true;
    },
  };
}
