import type { App } from '../app';
import { mastery, targetMsPerChar, weakness } from '../engine/mastery';
import { NO_STATS, PSEUDO_KEYS, statKeysOf } from '../layout/special';

export function targetMs(app: App): number {
  return targetMsPerChar(app.data.settings.targetWpm);
}

export function keyMastery(app: App, ch: string): number {
  if (PSEUDO_KEYS.has(ch)) {
    const items = statKeysOf(ch).map((k) => app.data.stats.keys[k]).filter((it) => it && it.n > 0);
    return items.length ? items.reduce((a, it) => a + mastery(it, targetMs(app)), 0) / items.length : 0;
  }
  return mastery(app.data.stats.keys[ch.toLocaleLowerCase('tr-TR')], targetMs(app));
}

export function keyWeakness(app: App): (k: string) => number {
  const t = targetMs(app);
  return (k) => weakness(app.data.stats.keys[k], t);
}

export function bigramWeakness(app: App): (bg: string) => number | undefined {
  const t = targetMs(app);
  return (bg) => {
    const it = app.data.stats.bigrams[bg];
    return it && it.n >= 4 ? weakness(it, t) : undefined;
  };
}

export function avgMastery(app: App, among?: readonly string[]): number {
  const keys = (among ?? app.data.progress.open).filter((k) => !NO_STATS.has(k));
  if (!keys.length) return 0;
  return keys.reduce((a, k) => a + keyMastery(app, k), 0) / keys.length;
}

/**
 * Kademeli ipucu soldurma:
 * 0 tam ipucu → 1 renkler solar → 2 harfler gizlenir → 3 klavye saklanır
 */
export function hintLevel(app: App, among?: readonly string[]): number {
  const mode = app.data.settings.hintMode;
  if (mode === 'full') return 0;
  if (mode === 'minimal') return 2;
  const m = avgMastery(app, among);
  if (m < 0.5) return 0;
  if (m < 0.68) return 1;
  if (m < 0.85) return 2;
  return 3;
}

/** Q hayaleti en çok olan açık harfler */
export function topGhostKeys(app: App, n = 4): string[] {
  const open = new Set(app.data.progress.open);
  return Object.entries(app.data.stats.keys)
    .filter(([k, v]) => open.has(k) && v.ghosts > 0)
    .sort((a, b) => b[1].ghosts / (b[1].n + 5) - a[1].ghosts / (a[1].n + 5))
    .slice(0, n)
    .map(([k]) => k);
}

/** Aralıklı tekrar: vakti gelmiş/gecikmiş veya ustalığı düşen tuşlar */
export function dueKeys(app: App, n = 3): string[] {
  const now = Date.now();
  const open = app.data.progress.open.filter((k) => !NO_STATS.has(k));
  const scored = open.map((k) => {
    const it = app.data.stats.keys[statKeysOf(k)[0] ?? k];
    const srs = it?.srs;
    const overdue = srs && now > srs.due ? (now - srs.due) / Math.max(1, srs.intervalH * 3600_000) : 0;
    const daysAway = it?.last ? (now - it.last) / 86_400_000 : 0;
    const m = keyMastery(app, k);
    return { k, s: overdue + daysAway * 0.5 + (1 - m) * 0.8 };
  });
  return scored.sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.k);
}
