/**
 * Kalıcı veri modeli: ayarlar, ilerleme, istatistikler, geçmiş.
 * Tamamı localStorage'da tek bir JSON olarak saklanır; dışa/içe aktarılabilir.
 */
import { emptyStats, type StatsData } from '../engine/stats';
import { newDifficulty, type DifficultyState } from '../engine/difficulty';
import { INITIAL_KEYS } from '../engine/progression';

export type GameId = 'practice' | 'zen' | 'rain' | 'race' | 'hunt' | 'rhythm' | 'boss' | 'story';

export const GAME_NAMES: Record<GameId, string> = {
  practice: 'Ders',
  zen: 'Akış (Zen)',
  rain: 'Kelime Yağmuru',
  race: 'Hayalet Yarışı',
  hunt: 'Hayalet Avı',
  rhythm: 'Ritim',
  boss: 'Boss Savaşı',
  story: 'Hikâye / Cümle',
};

export interface Settings {
  theme: 'dark' | 'light';
  sound: boolean;
  keySounds: boolean;
  volume: number;
  inputMode: 'auto' | 'virtual' | 'real';
  errorMode: 'stop' | 'fluent';
  hintMode: 'auto' | 'full' | 'minimal';
  palette: 'normal' | 'colorblind';
  targetWpm: number;
  fontScale: number;
  ergoTips: boolean;
  autoUnlock: boolean;
  session: { warmup: number; main: number; game: number; closing: number };
  games: Record<Exclude<GameId, 'practice'>, boolean>;
  keyboardType: 'iso' | 'ansi';
  calibrated: boolean;
  postureSeen: boolean;
  customText: string;
}

export interface RaceBest {
  /** İlerleme oranı (0..1) her 1/40'lık dilim için geçen ms */
  curve: number[];
  cpm: number;
  at: number;
}

export interface Progress {
  open: string[];
  introduced: string[];
  difficulty: DifficultyState;
  rhythmBpm: number;
  xp: number;
  streak: { count: number; best: number; lastDay: string };
  badges: Record<string, number>;
  bossWins: Record<string, number>;
  raceBest: RaceBest | null;
  quests: { day: string; items: QuestState[] };
  counters: Record<string, number>;
  accent: string;
}

export interface QuestState {
  id: string;
  title: string;
  kind: string;
  param?: string;
  target: number;
  progress: number;
  done: boolean;
  xp: number;
}

export interface RoundRecord {
  t: number;
  mode: GameId;
  wpm: number;
  acc: number;
  chars: number;
  ghosts: number;
  durationMs: number;
}

export interface SessionRecord {
  t: number;
  durationMs: number;
  chars: number;
  acc: number;
  wpm: number;
  ghostRate: number;
  improvedKey?: string;
  improvedBy?: number;
}

export interface History {
  rounds: RoundRecord[];
  sessions: SessionRecord[];
  /** Gün → toplam vuruş / hayalet / dakika */
  days: Record<string, { keys: number; correct: number; ghosts: number; ms: number; zenMs: number }>;
}

export interface SaveData {
  version: 1;
  createdAt: number;
  settings: Settings;
  progress: Progress;
  stats: StatsData;
  history: History;
}

export function defaultSettings(): Settings {
  return {
    theme: 'dark',
    sound: true,
    keySounds: false,
    volume: 0.5,
    inputMode: 'auto',
    errorMode: 'stop',
    hintMode: 'auto',
    palette: 'normal',
    targetWpm: 25,
    fontScale: 1,
    ergoTips: true,
    autoUnlock: true,
    session: { warmup: 60, main: 210, game: 150, closing: 60 },
    games: { zen: true, rain: true, race: true, hunt: true, rhythm: true, boss: true, story: true },
    keyboardType: 'iso',
    calibrated: false,
    postureSeen: false,
    customText: '',
  };
}

export function defaultProgress(): Progress {
  return {
    open: [...INITIAL_KEYS],
    introduced: [...INITIAL_KEYS],
    difficulty: newDifficulty(),
    rhythmBpm: 60,
    xp: 0,
    streak: { count: 0, best: 0, lastDay: '' },
    badges: {},
    bossWins: {},
    raceBest: null,
    quests: { day: '', items: [] },
    counters: {},
    accent: 'default',
  };
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    createdAt: Date.now(),
    settings: defaultSettings(),
    progress: defaultProgress(),
    stats: emptyStats(),
    history: { rounds: [], sessions: [], days: {} },
  };
}

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Eksik alanları varsayılanlarla doldur (eski sürüm/elle düzenlenmiş veri için) */
function mergeDefaults<T>(def: T, val: unknown): T {
  if (!isObj(def) || !isObj(val)) {
    if (val === undefined || val === null) return def;
    if (Array.isArray(def)) return (Array.isArray(val) ? val : def) as T;
    return (typeof val === typeof def ? val : def) as T;
  }
  const out: Record<string, unknown> = { ...val };
  for (const [k, v] of Object.entries(def as Record<string, unknown>)) {
    // Serbest anahtarlı haritalar (stats.keys, badges...) olduğu gibi alınır
    if (isObj(v) && Object.keys(v).length === 0) out[k] = isObj(val[k]) ? val[k] : v;
    else out[k] = mergeDefaults(v, val[k]);
  }
  return out as T;
}

export function parseSave(json: string): SaveData {
  const raw: unknown = JSON.parse(json);
  if (!isObj(raw) || raw.version !== 1) throw new Error('Geçersiz veya desteklenmeyen dosya biçimi.');
  const data = mergeDefaults(defaultSave(), raw);
  if (!Array.isArray(data.progress.open) || data.progress.open.length === 0) data.progress.open = [...INITIAL_KEYS];
  return data;
}

export function dayKey(t: number = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
