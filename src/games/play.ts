/**
 * Oyun ekranı: tüm modları ve seans akışını barındırır.
 * Enter: devam, Esc: duraklat. Oyun sırasında gereksiz arayüz gizlenir.
 */
import type { App, Screen } from '../app';
import { resolveChar, shouldPreventDefault, type RawKey } from '../layout/input';
import { charSet, extrasOpen, shiftOpen } from '../engine/progression';
import { ERGO_TIPS } from '../data/phrases-tr';
import { KeyboardView } from '../ui/keyboard';
import { HandsView } from '../ui/hands';
import { Hud } from '../ui/hud';
import { h, fmtPct, fmtNum, fmtTime, keyLabel } from '../ui/dom';
import { Feedback } from './feedback';
import { createRound } from './registry';
import { FreeController, LessonController, SessionController, type Controller } from './session';
import { roundKeys } from './practice';
import { lessonById } from './lessons';
import { shortcutFrom, NEWLINE } from '../layout/special';
import { markIntroduced, processOutcome } from './outcome';
import { levelFromXp } from '../stats/rewards';
import type { GameId } from '../stats/profile';
import type { Round, RoundEnv, RoundOutcome, RoundSpec } from './types';

type Overlay = { el: HTMLElement; onKey: (raw: RawKey) => boolean; destroy?: () => void };

export function playScreen(app: App, params?: Record<string, unknown>): Screen {
  const mode = (params?.mode as GameId | 'session') ?? 'session';
  const lessonId = params?.lessonId as string | undefined;
  const ctrl: Controller = lessonById(lessonId) ? new LessonController(app, lessonId!) : mode === 'session' ? new SessionController(app) : new FreeController(app, mode);
  const d = app.data;

  const title = h('div', { class: 'play-title' });
  const sub = h('div', { class: 'play-sub' });
  const phasebar = h('div', { class: 'phasebar' });
  const timer = h('div', { class: 'timer' });
  const modeChip = h('span', { class: 'chip live', title: 'Giriş modu' }, app.inputModeLabel());
  const fsBtn = h('button', { class: 'btn small ghost', tabindex: '-1', title: 'Tam ekran', onclick: () => toggleFullscreen() }, '⛶');
  const pauseBtn = h('button', { class: 'btn small ghost', tabindex: '-1', title: 'Duraklat (Esc)', onclick: () => pause() }, '⏸ Esc');
  const top = h('div', { class: 'play-top' }, h('div', null, title, sub), phasebar, h('div', { class: 'spacer' }), modeChip, timer, fsBtn, pauseBtn);
  const arena = h('div', { class: 'arena' });
  const hud = new Hud();
  const kb = new KeyboardView(d.settings.keyboardType, { showNumbers: true });
  const hands = new HandsView();
  const kbWrap = h('div', { class: 'kb-wrap' }, kb.el, hands.el);
  const tip = h('div', { class: 'tipline' });
  const el = h('div', { class: 'play' }, top, arena, hud.el, kbWrap, tip);
  const fb = new Feedback(app, kb, hands, kbWrap);

  let round: Round | null = null;
  let spec: RoundSpec | null = null;
  let overlay: Overlay | null = null;
  let roundStartWall = 0;
  let pausedAt = 0;
  let destroyed = false;
  let raf = 0;
  let tipIdx = Math.floor(Math.random() * ERGO_TIPS.length);

  const offMode = app.onModeChange(() => (modeChip.textContent = app.inputModeLabel()));
  const offCaps = app.onCapsChange(() => fb.refreshNext());

  /** Turda açık olan Enter/Caps/Ctrl */
  let extras = extrasOpen(d.progress.open);

  function refreshKeyboard(full = false): void {
    const keys = roundKeys(app, spec);
    extras = extrasOpen(keys);
    fb.capsHint = extras.caps;
    fb.hintKeys = spec?.lessonId ? keys : undefined;
    kb.setOpen(charSet(keys), shiftOpen(keys), extras);
    fb.refreshHint(full ? 0 : undefined);
  }

  function renderPhases(): void {
    phasebar.textContent = '';
    if (ctrl.kind !== 'session') return;
    ctrl.phases.forEach((p, i) => {
      const pct = Math.min(1, p.usedMs / Math.max(1, p.durMs));
      phasebar.appendChild(
        h('div', { class: 'ph' + (i === ctrl.phaseIndex ? ' cur' : ''), style: `--w:${Math.max(1, p.durMs / 60000)}` }, h('i', { style: `width:${(i < ctrl.phaseIndex ? 1 : pct) * 100}%` }), h('span', null, p.label)),
      );
    });
  }

  function startNext(): void {
    if (destroyed) return;
    round?.destroy?.();
    round = null;
    spec = ctrl.next();
    if (!spec) return finishAll();
    arena.textContent = '';
    arena.className = 'arena';
    title.textContent = spec.title;
    sub.textContent = spec.subtitle ?? '';
    refreshKeyboard(Boolean(spec.introKey));
    renderPhases();
    if (d.settings.ergoTips) tip.textContent = '💡 ' + ERGO_TIPS[tipIdx++ % ERGO_TIPS.length];
    const env: RoundEnv = {
      app,
      area: arena,
      kb,
      hands,
      hud,
      fb,
      spec,
      setSub: (t) => (sub.textContent = t),
      finish: (o) => onRoundFinished({ ...o, spec: spec! }),
    };
    if (spec.introKey) {
      kb.setNext(spec.introKey);
      app.sound.unlock();
    }
    roundStartWall = performance.now();
    round = createRound(env);
    (document.activeElement as HTMLElement | null)?.blur?.();
    loop();
  }

  function loop(): void {
    cancelAnimationFrame(raf);
    const step = (t: number) => {
      if (destroyed) return;
      if (round && !overlay) round.frame?.(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  const ticker = setInterval(() => {
    if (!round || overlay) return;
    const now = performance.now();
    round.tick?.(now);
    const rem = round.remainingMs?.(now);
    if (rem !== null && rem !== undefined) timer.textContent = fmtTime(rem);
    else if (ctrl.kind === 'session') {
      const ph = ctrl.phases[ctrl.phaseIndex];
      timer.textContent = ph ? fmtTime(Math.max(0, ph.durMs - ph.usedMs - (now - roundStartWall))) : '';
    } else timer.textContent = '';
    // Yorgunluk: oyun sırasında da kontrol et
    const sig = app.fatigue.check(now);
    if (sig.tired) showBreak(sig.reason === 'long' ? 'Bir süredir aralıksız çalışıyorsun.' : 'Parmakların biraz yorulmuş olabilir.');
  }, 250);

  function onRoundFinished(o: RoundOutcome): void {
    if (!round) return;
    const wall = performance.now() - roundStartWall;
    round.destroy?.();
    round = null;
    if (o.spec.introKey) markIntroduced(app, o.spec.introKey);
    const lvlBefore = levelFromXp(d.progress.xp);
    const info = processOutcome(app, o);
    ctrl.record(o, wall);
    renderPhases();
    const msgs: string[] = [];
    if (info.unlocked) {
      app.sound.unlock();
      app.toast(`🔓 Yeni tuş açıldı: ${keyLabel(info.unlocked)}`, 'unlock', 4500);
      msgs.push(`Yeni tuş açıldı: ${keyLabel(info.unlocked)} — sıradaki turda tanışacaksınız.`);
    }
    for (const b of info.rewards.badges) app.toast(`${b.icon} Rozet: ${b.name}`, 'good', 4500);
    for (const q of info.rewards.quests) app.toast(`✅ Görev tamam: ${q.title} (+${q.xp} XP)`, 'good', 4500);
    if (info.rewards.levelUp && info.rewards.levelUp > lvlBefore) {
      app.sound.level();
      app.toast(`⭐ Seviye ${info.rewards.levelUp}!`, 'good', 4500);
    }
    if (o.aborted) return;
    showBetween(o, info.rewards.xp, msgs);
  }

  /** Turlar arası kısa, pozitif sonuç kartı */
  function showBetween(o: RoundOutcome, xp: number, msgs: string[]): void {
    const r = o.result;
    const praise =
      o.spec.easy && o.success
        ? 'Güzel bitirdin! 🎉'
        : r.accuracy >= 0.97
          ? 'Tertemiz! ✨'
          : r.accuracy >= 0.9
            ? 'Çok iyi gidiyorsun 👍'
            : 'Güzel, devam — tempo kendiliğinden gelecek 🙂';
    const extra = o.extra.message ? h('p', null, String(o.extra.message)) : null;
    const box = h(
      'div',
      { class: 'box' },
      h('h2', null, praise),
      extra,
      h(
        'div',
        { class: 'kpis', style: 'grid-template-columns:repeat(4,1fr);margin:14px 0' },
        kpi(fmtPct(r.accuracy), 'Doğruluk'),
        kpi(fmtPct(r.regularity), 'Ritim'),
        kpi(fmtNum(r.wpm), 'DBK'),
        kpi('+' + xp, 'XP'),
      ),
      ...msgs.map((m) => h('p', { class: 'muted' }, m)),
      h('p', { class: 'muted' }, h('kbd', null, 'Enter'), ' / ', h('kbd', null, 'Boşluk'), ' devam · ', h('kbd', null, 'Esc'), ' menü'),
    );
    const ov = h('div', { class: 'overlay' }, box);
    let auto = setTimeout(() => close(), 6000);
    const close = () => {
      clearTimeout(auto);
      closeOverlay();
      if (shouldBreak()) return;
      startNext();
    };
    openOverlay({
      el: ov,
      onKey: (raw) => {
        if (raw.code === 'Enter' || raw.code === 'Space' || raw.code === 'NumpadEnter') close();
        else if (raw.code === 'Escape') {
          clearTimeout(auto);
          closeOverlay();
          exit();
        } else {
          clearTimeout(auto);
          auto = setTimeout(() => close(), 8000);
        }
        return true;
      },
      destroy: () => clearTimeout(auto),
    });
  }

  function shouldBreak(): boolean {
    const sig = app.fatigue.check(performance.now());
    if (sig.tired) {
      showBreak(sig.reason === 'long' ? 'Bir süredir aralıksız çalışıyorsun.' : 'Parmakların biraz yorulmuş olabilir.', true);
      return true;
    }
    return false;
  }

  /** Mola: el esnetme animasyonu ve geri sayım */
  function showBreak(reason: string, thenNext = false): void {
    if (overlay) return;
    const now = performance.now();
    round?.pause?.(now);
    let left = 30;
    const cd = h('div', { class: 'countdown' }, String(left));
    const stretch = h('div', {
      class: 'stretch',
      html: `<svg viewBox="0 0 180 120" width="180" height="120"><g fill="var(--finger-LI)">${[0, 1, 2, 3, 4]
        .map((i) => `<rect class="f" x="${20 + i * 30}" y="${i === 0 ? 60 : 20 + Math.abs(2 - i) * 8}" width="22" height="${i === 0 ? 50 : 90 - Math.abs(2 - i) * 8}" rx="11"/>`)
        .join('')}</g></svg>`,
    });
    const box = h(
      'div',
      { class: 'box' },
      h('h2', null, 'Harika gidiyorsun, 30 saniye parmaklarını gevşet 🙌'),
      h('p', { class: 'muted' }, reason, ' Kısa molalar öğrenmeyi hızlandırır.'),
      stretch,
      h('p', null, 'Parmaklarını aç-kapa, bileklerini yavaşça çevir, omuzlarını gevşet.'),
      cd,
      h('p', { class: 'muted' }, h('kbd', null, 'Enter'), ' molayı bitir'),
    );
    const iv = setInterval(() => {
      left--;
      cd.textContent = left > 0 ? String(left) : 'Hazırsın! ✨';
      if (left === 0) app.sound.soft();
    }, 1000);
    const done = () => {
      clearInterval(iv);
      app.fatigue.rested(performance.now());
      closeOverlay();
      if (thenNext || !round) startNext();
      else round.resume?.(performance.now());
    };
    openOverlay({
      el: h('div', { class: 'overlay' }, box),
      onKey: (raw) => {
        if (raw.code === 'Enter' || raw.code === 'NumpadEnter' || (left <= 0 && raw.code === 'Space')) done();
        return true;
      },
      destroy: () => clearInterval(iv),
    });
  }

  function pause(): void {
    if (overlay) return;
    pausedAt = performance.now();
    round?.pause?.(pausedAt);
    const box = h(
      'div',
      { class: 'box' },
      h('h2', null, 'Duraklatıldı'),
      h('p', { class: 'muted' }, 'Tam ekran için ⛶ düğmesi veya F11.'),
      h('div', { class: 'row', style: 'justify-content:center;margin-top:14px' }, h('button', { class: 'btn primary', onclick: () => resume() }, 'Devam (Enter)'), h('button', { class: 'btn', onclick: () => exit() }, ctrl.kind === 'session' ? 'Seansı bitir (Esc)' : 'Menüye dön (Esc)')),
    );
    openOverlay({
      el: h('div', { class: 'overlay' }, box),
      onKey: (raw) => {
        if (raw.code === 'Enter' || raw.code === 'NumpadEnter' || raw.code === 'Space') resume();
        else if (raw.code === 'Escape') exit();
        return true;
      },
    });
  }

  function resume(): void {
    closeOverlay();
    round?.resume?.(performance.now());
  }

  function exit(): void {
    closeOverlay();
    // Erken bitirilen turun o ana kadarki sonucu da kaydedilsin
    if (round) round.abort?.(performance.now());
    if (round) {
      round.destroy?.();
      round = null;
    }
    if (ctrl.outcomes.some((o) => o.result.chars > 0)) finishAll(true);
    else app.go('home');
  }

  function finishAll(early = false): void {
    app.store.saveNow();
    app.go('summary', { ctrl, early });
  }

  function openOverlay(o: Overlay): void {
    closeOverlay();
    overlay = o;
    el.appendChild(o.el);
  }

  function closeOverlay(): void {
    if (!overlay) return;
    overlay.destroy?.();
    overlay.el.remove();
    overlay = null;
  }

  function toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  requestAnimationFrame(() => startNext());

  return {
    el,
    onKey(raw, e) {
      if (overlay) return overlay.onKey(raw);
      if (raw.code === 'Escape') {
        pause();
        return true;
      }
      if (!round) return shouldPreventDefault(raw);
      if (raw.code === 'Backspace') {
        round.onBackspace?.();
        return true;
      }
      if (raw.code === 'Tab') return true;
      const t = e.timeStamp || performance.now();
      if (raw.code === 'Enter' || raw.code === 'NumpadEnter') {
        if (!extras.enter || !round.acceptsSpecial) return false;
        round.onChar(NEWLINE, raw, t);
        return true;
      }
      if (raw.ctrlKey && !raw.altKey && !raw.metaKey) {
        // Ctrl kısayolu (yalnız Ctrl açıkken; tarayıcının kendi kısayolu engellenir)
        if (!extras.ctrl || !round.acceptsSpecial || raw.shiftKey) return false;
        const sc = shortcutFrom(raw.code, raw.key, app.inputMode);
        if (!sc) return false;
        round.onChar(sc, raw, t);
        return true;
      }
      const ch = resolveChar(raw, app.inputMode);
      if (ch !== null || raw.code === 'Space') round.onChar(ch, raw, t);
      return shouldPreventDefault(raw);
    },
    destroy() {
      destroyed = true;
      clearInterval(ticker);
      cancelAnimationFrame(raf);
      closeOverlay();
      round?.destroy?.();
      fb.destroy();
      offMode();
      offCaps();
      app.store.saveNow();
    },
  };
}

function kpi(v: string, k: string): HTMLElement {
  return h('div', { class: 'kpi' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k));
}
