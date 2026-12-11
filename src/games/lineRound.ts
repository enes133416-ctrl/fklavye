/**
 * Satır tabanlı tur: Ders, Tanışma, Akış, Hayalet Avı, Boss, Hikâye, Yarış
 * hepsi bunu kullanır. Tek satır kayan metin + TypingCore.
 */
import { TypingCore, regularity, type KeyResult, type RoundResult } from '../engine/typingCore';
import { median } from '../engine/stats';
import { TextLine } from '../ui/textLine';
import { fmtNum, fmtPct, h } from '../ui/dom';
import type { HudItem } from '../ui/hud';
import type { Round, RoundEnv, RoundExtra } from './types';

export interface LineHooks {
  /** Satır bitince sıradaki metin; null → tur biter */
  more?(): string | null;
  onKey?(res: KeyResult, core: TypingCore, line: TextLine, now: number): void;
  onLine?(core: TypingCore, line: TextLine): void;
  extra?(): RoundExtra;
  success?(r: RoundResult): boolean;
  shouldEnd?(now: number): boolean;
  frame?(now: number, core: TypingCore, line: TextLine): void;
  hud?: HudItem[];
  hudUpdate?(r: RoundResult): void;
}

export function defaultHud(bigSpeed = false): HudItem[] {
  return [
    { id: 'acc', label: 'Doğruluk' },
    { id: 'reg', label: 'Ritim' },
    { id: 'wpm', label: 'DBK', small: !bigSpeed },
    { id: 'combo', label: 'Seri', small: true, cls: 'combo' },
  ];
}

export function mergeResults(cores: TypingCore[], now: number): RoundResult {
  const started = cores.filter((c) => c.startTime);
  const res = started.map((c) => c.result(c.lastTime));
  const chars = res.reduce((a, r) => a + r.chars, 0);
  const correctFirst = res.reduce((a, r) => a + r.correctFirst, 0);
  const first = started[0]?.startTime ?? 0;
  const last = Math.max(0, ...started.map((c) => c.lastTime));
  const durationMs = first ? Math.max(1, Math.min(now, last || now) - first) : 0;
  const typed = started.reduce((a, c) => a + c.pos, 0);
  const errorChars: Record<string, number> = {};
  for (const r of res) for (const [k, v] of Object.entries(r.errorChars)) errorChars[k] = (errorChars[k] ?? 0) + v;
  return {
    chars,
    correctFirst,
    accuracy: chars ? correctFirst / chars : 1,
    wpm: durationMs > 0 ? typed / 5 / (durationMs / 60000) : 0,
    durationMs,
    ghosts: res.reduce((a, r) => a + r.ghosts, 0),
    errors: res.reduce((a, r) => a + r.errors, 0),
    regularity: regularity(started.flatMap((c) => c.intervals)),
    medianRt: median(started.flatMap((c) => c.rts)),
    words: res.reduce((a, r) => a + r.words, 0),
    errorChars,
  };
}

export function mergeRoundAcc(cores: TypingCore[]): Map<string, { n: number; ok: number }> {
  const m = new Map<string, { n: number; ok: number }>();
  for (const c of cores)
    for (const [k, v] of c.roundAcc) {
      const r = m.get(k) ?? { n: 0, ok: 0 };
      r.n += v.n;
      r.ok += v.ok;
      m.set(k, r);
    }
  return m;
}

export function lineRound(env: RoundEnv, text: string, hooks: LineHooks = {}, header?: HTMLElement | null): Round & { line: TextLine; cores: TypingCore[] } {
  const { app, fb, hud } = env;
  const line = new TextLine();
  const cores: TypingCore[] = [];
  const limit = env.spec.timeLimitMs ?? null;
  let startAt = 0;
  let pausedAt = 0;
  let finished = false;
  const bigSpeed = app.data.progress.open.length >= 16;
  hud.setItems(hooks.hud ?? defaultHud(bigSpeed));

  env.area.append(...[header, h('div', { class: 'line-wrap' }, line.el)].filter(Boolean) as HTMLElement[]);

  const newCore = (t: string) => {
    const c = new TypingCore(t, app.data.settings.errorMode, app.data.stats);
    cores.push(c);
    line.setText(t);
    fb.next(c.current, t[1]);
    hooks.onLine?.(c, line);
    return c;
  };
  let core = newCore(text);

  const updateHud = (now: number) => {
    const r = mergeResults(cores, now);
    hud.set('acc', fmtPct(r.accuracy));
    hud.set('reg', r.chars >= 6 ? fmtPct(r.regularity) : '–');
    hud.set('wpm', r.chars >= 6 ? fmtNum(r.wpm) : '–');
    hud.set('combo', String(fb.combo));
    hooks.hudUpdate?.(r);
  };
  updateHud(0);

  const end = (now: number, aborted = false) => {
    if (finished) return;
    finished = true;
    const result = mergeResults(cores, now);
    env.finish({
      result,
      success: hooks.success ? hooks.success(result) : result.accuracy >= 0.9,
      extra: { bestCombo: fb.bestCombo, ...(hooks.extra?.() ?? {}) },
      roundAcc: mergeRoundAcc(cores),
      aborted,
    });
  };

  const round: Round & { line: TextLine; cores: TypingCore[] } = {
    line,
    cores,
    onChar(ch, raw, now) {
      if (finished || ch === null) return;
      if (!startAt) startAt = now;
      const res = core.input(ch, raw.code, now);
      line.update(core.pos, core.errorAt, core.wrongTyped);
      if (res.kind === 'error' && core.errorMode === 'stop') line.markError(res.index);
      fb.key(res, raw.code, now);
      if (res.wordDone && app.data.settings.sound) fb.wordBurst(line.spanAt(res.index));
      hooks.onKey?.(res, core, line, now);
      fb.next(core.current || null, core.text[core.pos + 1]);
      updateHud(now);
      if (hooks.shouldEnd?.(now)) return end(now);
      if (core.done) {
        const more = hooks.more?.();
        if (more && !(limit && now - startAt >= limit)) core = newCore(more);
        else end(now);
      }
    },
    onBackspace() {
      if (core.backspace()) {
        line.update(core.pos, core.errorAt, core.wrongTyped);
        fb.next(core.current, core.text[core.pos + 1]);
      }
    },
    frame(now) {
      hooks.frame?.(now, core, line);
    },
    tick(now) {
      if (!finished && limit && startAt && now - startAt >= limit) end(now);
      if (!finished && hooks.shouldEnd?.(now)) end(now);
    },
    remainingMs(now) {
      if (!limit) return null;
      return startAt ? Math.max(0, limit - (now - startAt)) : limit;
    },
    pause(now) {
      pausedAt = now;
    },
    resume(now) {
      if (startAt && pausedAt) startAt += now - pausedAt;
      pausedAt = 0;
      fb.next(core.current, core.text[core.pos + 1]);
    },
    abort(now) {
      end(now, true);
    },
    acceptsSpecial: true,
    destroy() {
      line.destroy();
    },
  };
  return round;
}
