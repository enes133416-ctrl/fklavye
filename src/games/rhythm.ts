/**
 * Ritim: metronom eşliğinde, her vuruşta bir tuş. Harfler notalar gibi
 * sağdan sola akar; vuruş çizgisine gelince basılır. Telaşı ve takılmayı önler.
 */
import { generateText } from '../engine/textgen';
import { fingerForChar } from '../layout/fLayout';
import { h, keyLabel } from '../ui/dom';
import { genOptions } from './practice';
import { Tally } from './tally';
import type { Round, RoundEnv } from './types';

interface Note {
  ch: string;
  t: number;
  el: HTMLElement;
  judged: boolean;
}

export const MIN_BPM = 40;
export const MAX_BPM = 220;

export function nextBpm(bpm: number, acc: number): number {
  if (acc >= 0.92) return Math.min(MAX_BPM, bpm + 6);
  if (acc < 0.8) return Math.max(MIN_BPM, bpm - 6);
  return bpm;
}

export function rhythmRound(env: RoundEnv): Round {
  const { app, fb, hud } = env;
  const p = app.data.progress;
  const bpm = p.rhythmBpm;
  const beat = 60000 / bpm;
  const window = Math.min(240, beat * 0.45);
  const limit = env.spec.timeLimitMs ?? 75_000;
  const maxNotes = Math.floor(limit / beat) - 4;
  let text = '';
  while (text.length < maxNotes) text += (text ? ' ' : '') + generateText({ ...genOptions(app, { ...env.spec, level: Math.min(0.4, env.spec.level ?? 0.3) }, 6), punctuation: false });
  text = text.slice(0, Math.max(10, maxNotes)).trimEnd();

  const field = h('div', { class: 'rhythm' }, h('div', { class: 'lane' }));
  const hit = h('div', { class: 'hit' });
  const judge = h('div', { class: 'judge' });
  field.append(hit, judge);
  env.area.appendChild(field);
  hud.setItems([
    { id: 'acc', label: 'İsabet' },
    { id: 'perfect', label: 'Mükemmel' },
    { id: 'bpm', label: 'Tempo', small: true },
    { id: 'combo', label: 'Seri', small: true, cls: 'combo' },
  ]);
  hud.set('bpm', `${bpm}/dk`);

  const tally = new Tally(app.data.stats);
  const notes: Note[] = [];
  const lead = beat * 4; // 4 vuruşluk sayım
  let start = 0;
  let pausedAt = 0;
  let finished = false;
  let lastBeat = -1;
  let cursor = 0;
  let perfect = 0;
  const offsets: number[] = [];
  const pxPerMs = 0.32 * (90 / bpm) + 0.12;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const f = fingerForChar(ch);
    const el = h('div', { class: 'note' + (ch === ' ' ? ' sp' : ''), style: f && f !== 'TH' ? `--fc: var(--finger-${f})` : '' }, ch === ' ' ? '␣' : keyLabel(ch));
    el.style.display = 'none';
    field.appendChild(el);
    notes.push({ ch, t: lead + i * beat, el, judged: false });
  }

  const showJudge = (txt: string, color: string) => {
    judge.textContent = txt;
    judge.style.color = color;
  };

  const paint = () => {
    hud.set('acc', tally.chars ? '%' + Math.round((tally.correct / tally.chars) * 100) : '–');
    hud.set('perfect', String(perfect));
    hud.set('combo', String(fb.combo));
  };
  paint();
  showJudge('Hazır ol… 4 vuruş sonra başlıyor', 'var(--muted)');

  const end = (now: number, aborted = false) => {
    if (finished) return;
    finished = true;
    const result = tally.result(now);
    // Ritim düzenliliği: zamanlama sapmasından
    if (offsets.length > 4) {
      const mean = offsets.reduce((a, b) => a + b, 0) / offsets.length;
      const sd = Math.sqrt(offsets.reduce((a, b) => a + (b - mean) ** 2, 0) / offsets.length);
      result.regularity = Math.max(0, Math.min(1, 1 - sd / (beat / 2)));
    }
    result.wpm = (bpm / 5) * result.accuracy;
    const nb = nextBpm(bpm, result.accuracy);
    if (!aborted) p.rhythmBpm = nb;
    env.finish({
      result,
      success: result.accuracy >= 0.85,
      extra: { bpm, nextBpm: nb, perfect, message: nb > bpm ? `Harika ritim! Tempo ${bpm} → ${nb} vuruş/dk 🥁` : nb < bpm ? `Tempo biraz yavaşlıyor: ${nb} vuruş/dk. Rahat ve düzenli.` : `Tempo ${bpm} vuruş/dk'da kalıyor. Güzel ve düzenli!` },
      roundAcc: tally.roundAcc,
      aborted,
    });
  };

  const judgeNote = (n: Note, ok: boolean, label: string, color: string) => {
    n.judged = true;
    n.el.classList.add(ok ? 'ok' : 'miss');
    showJudge(label, color);
    paint();
  };

  let shownNext: string | null | undefined;
  const showNext = (c: string | null) => {
    if (c !== shownNext) {
      shownNext = c;
      fb.next(c);
    }
  };

  return {
    onChar(ch, raw, now) {
      if (finished || pausedAt || !start || ch === null) return;
      const t = now - start;
      while (cursor < notes.length && notes[cursor].judged) cursor++;
      const n = notes[cursor];
      if (!n) return;
      const off = t - n.t;
      if (off < -window) {
        showJudge('Erken — vuruşu bekle', 'var(--warn)');
        return;
      }
      const prev = notes[cursor - 1]?.ch;
      const prev2 = notes[cursor - 2]?.ch;
      const r = tally.key(n.ch, ch, raw.code, now, prev, prev2);
      fb.key({ kind: r.ok ? 'correct' : 'error', target: n.ch, ghost: r.ghost, wordDone: false, rt: r.rt }, raw.code, now);
      if (r.ok) {
        offsets.push(off);
        if (Math.abs(off) < 70) {
          perfect++;
          judgeNote(n, true, 'Mükemmel!', 'var(--good)');
        } else judgeNote(n, true, off < 0 ? 'İyi (erken)' : 'İyi (geç)', 'var(--accent2)');
      } else judgeNote(n, false, r.ghost ? '👻 Q alışkanlığı' : 'Yanlış tuş', 'var(--bad)');
    },
    frame(now) {
      if (finished || pausedAt) return;
      if (!start) start = now;
      const t = now - start;
      const b = Math.floor(t / beat);
      if (b !== lastBeat && b >= 0) {
        lastBeat = b;
        app.sound.metronome(b % 4 === 0);
        hit.classList.remove('beat');
        void hit.offsetWidth;
        hit.classList.add('beat');
        if (b < 4) showJudge(String(4 - b), 'var(--muted)');
        else if (b === 4) showJudge('', '');
      }
      const W = field.clientWidth || 1200;
      const hx = W * 0.18;
      for (let i = cursor; i < notes.length; i++) {
        const n = notes[i];
        const x = hx + (n.t - t) * pxPerMs;
        if (x > W + 60) break;
        if (!n.judged && t - n.t > window) {
          tally.miss(n.ch, now);
          fb.combo = 0;
          judgeNote(n, false, 'Kaçtı', 'var(--muted)');
        }
        n.el.style.display = '';
        n.el.style.transform = `translateX(${x}px)`;
        if (x < -80) n.el.style.display = 'none';
      }
      while (cursor < notes.length && notes[cursor].judged) cursor++;
      showNext(notes[cursor]?.ch ?? null);
      if (cursor >= notes.length) end(now);
    },
    remainingMs(now) {
      if (!start) return null;
      const last = notes[notes.length - 1]?.t ?? 0;
      return Math.max(0, last - (now - start) + window);
    },
    pause(now) {
      pausedAt = now;
    },
    resume(now) {
      if (start && pausedAt) start += now - pausedAt;
      pausedAt = 0;
    },
    abort(now) {
      end(now, true);
    },
    destroy() {
      finished = true;
    },
  };
}
