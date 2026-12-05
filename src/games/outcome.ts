/**
 * Bir tur bittiğinde: geçmiş, günlük toplam, uyarlanabilir zorluk,
 * aralıklı tekrar ve (gerekirse) yeni tuş açılması.
 */
import type { App } from '../app';
import { updateDifficulty } from '../engine/difficulty';
import { reviewRound } from '../engine/stats';
import { checkUnlock, nextLockedKey } from '../engine/progression';
import { dayKey } from '../stats/profile';
import { targetMs } from './hints';
import type { RoundOutcome } from './types';
import { applyRewards, type RewardResult } from '../stats/rewards';

export interface OutcomeInfo {
  unlocked: string | null;
  difficultyBefore: number;
  difficultyAfter: number;
  rewards: RewardResult;
}

/** Zorluğu etkileyen modlar (oyunların kendi temposu var) */
const ADAPTIVE = new Set(['practice', 'zen', 'story', 'hunt', 'race', 'rain', 'boss']);

export function processOutcome(app: App, o: RoundOutcome): OutcomeInfo {
  const d = app.data;
  const r = o.result;
  const now = Date.now();
  const before = d.progress.difficulty.level;

  if (r.chars > 0) {
    d.history.rounds.push({
      t: now,
      mode: o.spec.mode === 'intro' ? 'practice' : o.spec.mode,
      wpm: Math.round(r.wpm * 10) / 10,
      acc: Math.round(r.accuracy * 1000) / 1000,
      chars: r.chars,
      ghosts: r.ghosts,
      durationMs: Math.round(r.durationMs),
    });
    const day = (d.history.days[dayKey(now)] ??= { keys: 0, correct: 0, ghosts: 0, ms: 0, zenMs: 0 });
    day.keys += r.chars;
    day.correct += r.correctFirst;
    day.ghosts += r.ghosts;
    day.ms += r.durationMs;
    if (o.spec.mode === 'zen') day.zenMs += r.durationMs;
    reviewRound(d.stats, o.roundAcc, now);
  }

  // Uyarlanabilir zorluk (kapanış ve tanışma turları hariç; yeterli veri olmalı)
  if (r.chars >= 20 && !o.spec.easy && ADAPTIVE.has(o.spec.mode)) {
    const c = d.progress.counters;
    const base = c.baselineRt || r.medianRt;
    const slowdown = isFinite(r.medianRt) && base ? r.medianRt / base : 1;
    d.progress.difficulty = updateDifficulty(d.progress.difficulty, r.accuracy, slowdown);
    if (isFinite(r.medianRt)) c.baselineRt = base ? base * 0.8 + r.medianRt * 0.2 : r.medianRt;
  }

  // Yeni tuş açılması
  let unlocked: string | null = null;
  if (d.settings.autoUnlock && o.spec.mode !== 'intro') {
    const chk = checkUnlock(d.stats, d.progress.open, targetMs(app));
    const next = nextLockedKey(d.progress.open);
    if (chk.ready && next) {
      unlockKey(app, next);
      unlocked = next;
    }
  }

  const rewards = applyRewards(app, o);
  app.store.dirty();
  return { unlocked, difficultyBefore: before, difficultyAfter: d.progress.difficulty.level, rewards };
}

export function unlockKey(app: App, key: string): void {
  const p = app.data.progress;
  if (p.open.includes(key)) return;
  p.open.push(key);
  // Yeni tuşa alan açmak için zorluğu biraz düşür
  p.difficulty = { ...p.difficulty, level: Math.max(0, p.difficulty.level - 0.15) };
  app.store.dirty();
}

/** Tanıtılmamış açık tuş (tanışma turu bekleyen) */
export function pendingIntro(app: App): string | null {
  const p = app.data.progress;
  return p.open.find((k) => !p.introduced.includes(k)) ?? null;
}

export function markIntroduced(app: App, key: string): void {
  const p = app.data.progress;
  if (!p.introduced.includes(key)) p.introduced.push(key);
}
