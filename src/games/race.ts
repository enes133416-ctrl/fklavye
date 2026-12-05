/** Hayalet Yarışı: kendi en iyi turunun hayaletine karşı (başkasıyla değil, kendinle) */
import { generateText } from '../engine/textgen';
import { h } from '../ui/dom';
import { lineRound } from './lineRound';
import { genOptions } from './practice';
import type { Round, RoundEnv } from './types';
import type { RaceBest } from '../stats/profile';

const SLICES = 40;

/** En iyi tur eğrisinden t anındaki ilerleme oranı (0..1) */
export function ghostProgress(best: RaceBest | null, fallbackCpm: number, t: number): number {
  if (!best || best.curve.length < 2) return Math.min(1, (t / 60000) * fallbackCpm / 80);
  const c = best.curve;
  if (t <= 0) return 0;
  for (let i = 1; i < c.length; i++) {
    if (t <= c[i]) {
      const f = (t - c[i - 1]) / Math.max(1, c[i] - c[i - 1]);
      return (i - 1 + f) / (c.length - 1);
    }
  }
  return 1;
}

/** Karakter zamanlarından eğri */
export function buildCurve(times: number[]): number[] {
  const n = times.length;
  const curve: number[] = [0];
  for (let s = 1; s <= SLICES; s++) {
    const idx = Math.min(n - 1, Math.round((s / SLICES) * n) - 1);
    curve.push(times[Math.max(0, idx)]);
  }
  return curve;
}

export function raceRound(env: RoundEnv): Round {
  const { app } = env;
  const p = app.data.progress;
  const text = generateText(genOptions(app, env.spec, env.spec.words ?? 16));
  const best = p.raceBest;
  const recent = app.data.history.rounds.slice(-10).filter((r) => r.acc >= 0.85);
  const fallbackCpm = recent.length ? (recent.reduce((a, r) => a + r.wpm, 0) / recent.length) * 5 * 0.9 : 80;
  const me = h('span', { class: 'who' }, '🏃');
  const gh = h('span', { class: 'who' }, '👻');
  const header = h(
    'div',
    { class: 'race' },
    h('div', { class: 'lane-r' }, h('span', { class: 'lbl' }, 'Sen'), me, h('span', { class: 'flag' }, '🏁')),
    h('div', { class: 'lane-r' }, h('span', { class: 'lbl' }, best ? `En iyin: ${Math.round(best.cpm / 5)} DBK` : 'Hayalet: ortalaman'), gh, h('span', { class: 'flag' }, '🏁')),
  );
  const times: number[] = [];
  let start = 0;
  let pausedFor = 0;
  let pausedAt = 0;
  let beat = false;
  let finalMsg = '';
  const setPos = (el: HTMLElement, f: number) => (el.style.left = `${4 + f * 88}%`);
  setPos(me, 0);
  setPos(gh, 0);

  const r = lineRound(
    env,
    text,
    {
      onKey(res, core, _line, now) {
        if (!start) start = now;
        if (res.kind === 'correct') times[res.index] = now - start - pausedFor;
        setPos(me, core.pos / core.text.length);
      },
      frame(now, core, line) {
        if (!start || pausedAt) return;
        const f = ghostProgress(best, fallbackCpm, now - start - pausedFor);
        setPos(gh, f);
        line.setGhost(Math.min(core.text.length - 1, Math.floor(f * core.text.length)));
      },
      extra() {
        const res = r.cores[0].result();
        const cpm = res.wpm * 5;
        if (r.cores[0].done && res.accuracy >= 0.9 && times.length) {
          const filled: number[] = [];
          let lastT = 0;
          for (let i = 0; i < text.length; i++) filled.push((lastT = times[i] ?? lastT));
          if (!best || cpm > best.cpm) {
            p.raceBest = { curve: buildCurve(filled), cpm, at: Date.now() };
            beat = Boolean(best);
          }
        }
        const diff = best ? ((cpm - best.cpm) / 5).toFixed(1) : null;
        finalMsg = !best ? 'İlk hayaletin kaydedildi — bir dahaki sefere onunla yarışacaksın!' : beat ? `Hayaletini geçtin! +${diff} DBK 🏆` : `Hayalet bu sefer önde (${diff} DBK). Ritmini koru, yakındasın!`;
        return { beatBest: beat, message: finalMsg };
      },
      success: (res) => res.accuracy >= 0.9,
    },
    header,
  );
  const baseRound = r;
  return {
    ...baseRound,
    pause(now) {
      pausedAt = now;
      baseRound.pause?.(now);
    },
    resume(now) {
      if (pausedAt) pausedFor += now - pausedAt;
      pausedAt = 0;
      baseRound.resume?.(now);
    },
  };
}
