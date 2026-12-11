/**
 * Mikro seans: Isınma (1 dk) → Ana blok (3–4 dk) → Oyun (2–3 dk) → Kapanış (1 dk).
 * Kapanış her zaman kolay ve başarılı bir turla biter.
 */
import type { App } from '../app';
import { charSet, nextLockedKey, UNITS } from '../engine/progression';
import { NO_STATS } from '../layout/special';
import { LESSON_ROUND_MS, lessonById } from './lessons';
import { generateText } from '../engine/textgen';
import { storyLines } from '../engine/textgen';
import { isVowel } from '../layout/turkish';
import { type GameId } from '../stats/profile';
import { dueKeys, keyMastery, keyWeakness, topGhostKeys } from './hints';
import { pendingIntro } from './outcome';
import type { Phase, RoundOutcome, RoundSpec } from './types';

export interface PhaseInfo {
  id: Phase;
  label: string;
  durMs: number;
  usedMs: number;
}

export interface Controller {
  readonly kind: 'session' | 'free';
  phases: PhaseInfo[];
  phaseIndex: number;
  outcomes: RoundOutcome[];
  startMastery: Record<string, number>;
  startedAt: number;
  record(o: RoundOutcome, wallMs: number): void;
  next(): RoundSpec | null;
}

export const GAME_DEFAULT_MS: Partial<Record<GameId, number>> = {
  rain: 90_000,
  rhythm: 75_000,
  zen: 120_000,
  hunt: 75_000,
  boss: 120_000,
};

function snapshotMastery(app: App): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of app.data.progress.open) if (!NO_STATS.has(k)) out[k] = keyMastery(app, k);
  return out;
}

/** Boss: tüm tuşları açık ama henüz yenilmemiş ilk ünite */
export function availableBoss(app: App): number | null {
  const p = app.data.progress;
  for (const u of UNITS) {
    if (u.keys.every((k) => p.open.includes(k)) && !p.bossWins[u.id]) return u.id;
  }
  return null;
}

export function lastOpenUnit(app: App): number {
  const p = app.data.progress;
  let id = 0;
  for (const u of UNITS) if (u.keys.every((k) => p.open.includes(k))) id = u.id;
  return id;
}

export function gameSpec(app: App, mode: GameId, phase: Phase, remainingMs: number | null): RoundSpec {
  const d = app.data;
  const cap = (ms: number) => (remainingMs !== null ? Math.max(30_000, Math.min(ms, remainingMs)) : ms);
  const base: RoundSpec = { mode, phase, title: '', level: d.progress.difficulty.level };
  switch (mode) {
    case 'zen':
      return { ...base, title: 'Akış', subtitle: 'Süre yok, skor yok. Sadece akış.', timeLimitMs: phase === 'free' ? null : cap(GAME_DEFAULT_MS.zen!), level: Math.max(0, base.level! - 0.15) };
    case 'rain':
      return { ...base, title: 'Kelime Yağmuru', subtitle: 'Kelimeler yere değmeden yaz!', timeLimitMs: cap(GAME_DEFAULT_MS.rain!) };
    case 'hunt': {
      const focus = topGhostKeys(app, 4);
      return { ...base, title: 'Hayalet Avı', subtitle: focus.length ? `Q alışkanlığını söndür: ${focus.map((k) => k.toLocaleUpperCase('tr-TR')).join(' ')}` : 'Q alışkanlığını söndür', focus, focusShare: 0.55, timeLimitMs: cap(GAME_DEFAULT_MS.hunt!) };
    }
    case 'rhythm':
      return { ...base, title: 'Ritim', subtitle: `Metronom: ${d.progress.rhythmBpm} vuruş/dk`, timeLimitMs: cap(GAME_DEFAULT_MS.rhythm!) };
    case 'race':
      return { ...base, title: 'Hayalet Yarışı', subtitle: 'Kendi en iyi turunun hayaletine karşı', words: 16 };
    case 'boss': {
      const unitId = availableBoss(app) ?? lastOpenUnit(app);
      return { ...base, title: `Boss: ${UNITS[unitId].name}`, subtitle: 'Doğru vuruşlar boss’un canını azaltır', unitId, timeLimitMs: GAME_DEFAULT_MS.boss! };
    }
    case 'story':
      return { ...base, title: 'Hikâye / Cümle', subtitle: 'Atasözleri ve kısa cümleler', timeLimitMs: phase === 'free' ? null : cap(120_000) };
    default:
      return { ...base, mode: 'practice', title: 'Ders', subtitle: 'Gerçek kelimelerle pratik', words: 14 };
  }
}

/** Güçlü tuşlardan kolay metin (kapanış için) */
function easyText(app: App, words: number): string {
  const open = [...charSet(app.data.progress.open)].filter((k) => k.length === 1 && k !== '.' && k !== ',');
  const ranked = open.sort((a, b) => keyMastery(app, b) - keyMastery(app, a));
  const n = Math.max(6, Math.ceil(ranked.length * 0.6));
  const strong = new Set(ranked.slice(0, n));
  if (![...strong].some(isVowel)) for (const v of open.filter(isVowel).slice(0, 2)) strong.add(v);
  return generateText({ open: strong, level: 0, count: words, rng: Math.random, weakShare: 0, punctuation: false });
}

export class SessionController implements Controller {
  readonly kind = 'session' as const;
  phases: PhaseInfo[];
  phaseIndex = 0;
  outcomes: RoundOutcome[] = [];
  startMastery: Record<string, number>;
  startedAt = Date.now();
  private closingRounds = 0;
  private mainRounds = 0;
  private lastGame: GameId | null = null;

  constructor(private app: App) {
    const s = app.data.settings.session;
    const all: PhaseInfo[] = [
      { id: 'warmup', label: 'Isınma', durMs: s.warmup * 1000, usedMs: 0 },
      { id: 'main', label: 'Ana blok', durMs: s.main * 1000, usedMs: 0 },
      { id: 'game', label: 'Oyun', durMs: s.game * 1000, usedMs: 0 },
      { id: 'closing', label: 'Kapanış', durMs: s.closing * 1000, usedMs: 0 },
    ];
    this.phases = all.filter((p) => p.durMs > 0 || p.id === 'closing');
    this.startMastery = snapshotMastery(app);
  }

  get phase(): PhaseInfo | undefined {
    return this.phases[this.phaseIndex];
  }

  record(o: RoundOutcome, wallMs: number): void {
    this.outcomes.push(o);
    const ph = this.phase;
    if (!ph) return;
    ph.usedMs += wallMs;
    if (ph.id === 'closing') {
      this.closingRounds++;
      // Başarılıysa bitir; değilse daha kolay bir tur daha (en fazla 2)
      if (o.success || this.closingRounds >= 3) this.phaseIndex = this.phases.length;
      return;
    }
    if (ph.usedMs >= ph.durMs) this.phaseIndex++;
  }

  next(): RoundSpec | null {
    const ph = this.phase;
    if (!ph) return null;
    const app = this.app;
    const lvl = app.data.progress.difficulty.level;
    const remaining = Math.max(0, ph.durMs - ph.usedMs);
    switch (ph.id) {
      case 'warmup':
        return { mode: 'practice', phase: 'warmup', title: 'Isınma', subtitle: 'Kolay tekrar — unutulmaya yüz tutan tuşlar', level: Math.max(0, lvl - 0.25), focus: dueKeys(app, 3), focusShare: 0.3, weakShare: 0.15, words: 10 };
      case 'main': {
        const intro = pendingIntro(app);
        if (intro) return { mode: 'intro', phase: 'main', title: 'Tanışma', subtitle: 'Yeni tuşla tanış', introKey: intro };
        this.mainRounds++;
        const ghosts = topGhostKeys(app, 3);
        const weak = Object.keys(app.data.stats.keys).filter((k) => app.data.progress.open.includes(k));
        const kw = keyWeakness(app);
        const weakest = weak.sort((a, b) => kw(b) - kw(a)).slice(0, 2);
        const useGhost = ghosts.length > 0 && this.mainRounds % 3 === 0;
        return {
          mode: 'practice',
          phase: 'main',
          title: 'Ana blok',
          subtitle: useGhost ? 'Q hayaletli harfler biraz daha sık' : nextLockedKey(app.data.progress.open) ? 'Yeni ve zayıf tuşlar' : 'Zayıf tuş ve ikililer',
          level: lvl,
          focus: useGhost ? ghosts : weakest,
          focusShare: 0.2,
          words: undefined,
        };
      }
      case 'game': {
        const mode = this.pickGame();
        this.lastGame = mode;
        return gameSpec(app, mode, 'game', remaining);
      }
      case 'closing': {
        const words = this.closingRounds === 0 ? 8 : 5;
        return { mode: 'practice', phase: 'closing', title: 'Kapanış', subtitle: 'Kolay bir tur — güzel bitirelim', easy: true, level: 0, weakShare: 0, words, text: easyText(app, words) };
      }
      default:
        return null;
    }
  }

  private pickGame(): GameId {
    const app = this.app;
    const en = app.data.settings.games;
    const c = app.data.progress.counters;
    if (en.boss && availableBoss(app) !== null && this.lastGame !== 'boss') return 'boss';
    const ghosts = topGhostKeys(app, 1);
    if (en.hunt && ghosts.length && this.lastGame !== 'hunt') {
      const g = app.data.stats.keys[ghosts[0]];
      if (g && g.ghosts / (g.n + 5) > 0.04) return 'hunt';
    }
    const rot: GameId[] = (['rain', 'rhythm', 'race', 'story', 'zen'] as const).filter((m) => en[m]);
    const usable = rot.filter((m) => m !== 'story' || storyLines(charSet(app.data.progress.open), false).length >= 3);
    if (!usable.length) return 'practice';
    const i = (c.gameRot ?? 0) % usable.length;
    c.gameRot = (c.gameRot ?? 0) + 1;
    return usable[i];
  }
}

/** Tek mod (menüden seçilen) — Esc ile çıkılana kadar tur tur devam eder */
export class FreeController implements Controller {
  readonly kind = 'free' as const;
  phases: PhaseInfo[] = [];
  phaseIndex = 0;
  outcomes: RoundOutcome[] = [];
  startMastery: Record<string, number>;
  startedAt = Date.now();

  constructor(private app: App, private mode: GameId) {
    this.startMastery = snapshotMastery(app);
  }

  record(o: RoundOutcome): void {
    this.outcomes.push(o);
  }

  next(): RoundSpec {
    if (this.mode === 'practice') {
      const intro = pendingIntro(this.app);
      if (intro) return { mode: 'intro', phase: 'free', title: 'Tanışma', subtitle: 'Yeni tuşla tanış', introKey: intro };
    }
    return gameSpec(this.app, this.mode, 'free', null);
  }
}

/** Bölüm: kullanıcının seçtiği dersi 2 dakikalık turlarla, Esc'ye kadar sürdürür */
export class LessonController implements Controller {
  readonly kind = 'free' as const;
  phases: PhaseInfo[] = [];
  phaseIndex = 0;
  outcomes: RoundOutcome[] = [];
  startMastery: Record<string, number>;
  startedAt = Date.now();
  private n = 0;

  constructor(
    app: App,
    private lessonId: string,
  ) {
    this.startMastery = snapshotMastery(app);
  }

  record(o: RoundOutcome): void {
    this.outcomes.push(o);
  }

  next(): RoundSpec {
    const l = lessonById(this.lessonId)!;
    this.n++;
    return {
      mode: 'practice',
      phase: 'free',
      title: `Bölüm: ${l.name}`,
      subtitle: `${this.n}. tur · ${l.show}`,
      lessonId: l.id,
      timeLimitMs: LESSON_ROUND_MS,
      words: 16,
    };
  }
}
