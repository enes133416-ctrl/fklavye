/**
 * Kademeli tuş açılması. Sıra Türkçe harf sıklığına göre; F klavye zaten bu
 * mantıkla tasarlandığından sık harfler ana sıraya yakındır. Her yeni harf
 * hemen gerçek kelimelerde kullanılabilsin diye sesli/sessiz dengesi gözetildi.
 */
import type { StatsData } from './stats';
import { accuracyScore, speedScore } from './mastery';

import { CAPS_KEY, CTRL_KEY, ENTER_KEY, NEWLINE, PSEUDO_KEYS, SHIFT_KEY } from '../layout/special';

export { SHIFT_KEY, ENTER_KEY, CAPS_KEY, CTRL_KEY };

export interface Unit {
  id: number;
  name: string;
  keys: string[];
}

/**
 * Üniteler. Harfler bitince sırasıyla rakamlar, Enter ve Caps Lock,
 * noktalama/semboller ve Ctrl kısayolları gelir.
 */
const UNIT_DEFS: Array<[string, string[]]> = [
  ['Ana sıra: ilk adım', ['a', 'k', 'e', 'm']],
  ['Ana sıra: tamamı', ['i', 'l', 'u', 'y']],
  ['Uzanmalar: T Ü I N', ['t', 'ü', 'ı', 'n']],
  ['Üst sıra: R D O ve S', ['r', 'd', 'o', 's']],
  ['Z B Ş H', ['z', 'b', 'ş', 'h']],
  ['Orta sıklık: G Ç C V', ['g', 'ç', 'c', 'v']],
  ['Nadir harfler', ['ö', 'p', 'f', 'ğ']],
  ['Noktalama ve büyük harf', ['j', '.', ',', SHIFT_KEY]],
  ['Yabancı harfler', ['q', 'w', 'x']],
  ['Rakamlar: 1–5', ['1', '2', '3', '4', '5']],
  ['Rakamlar: 6–0', ['6', '7', '8', '9', '0']],
  ['Enter ve Caps Lock', [ENTER_KEY, CAPS_KEY]],
  ['Soru, ünlem, kesme', ['?', '!', "'", '-']],
  ['Tırnak, parantez, iki nokta', ['"', '(', ')', ':', ';']],
  ['Matematik ve semboller', ['+', '=', '/', '*', '%', '&', '_', '$', '^']],
  ['Ctrl kısayolları', [CTRL_KEY]],
];

export const UNITS: Unit[] = UNIT_DEFS.map(([name, keys], id) => ({ id, name, keys }));

export const UNLOCK_ORDER: string[] = UNITS.flatMap((u) => u.keys);

export const INITIAL_KEYS = UNLOCK_ORDER.slice(0, 4);

export function unitOfKey(k: string): Unit | undefined {
  return UNITS.find((u) => u.keys.includes(k));
}

export function nextLockedKey(open: readonly string[]): string | null {
  for (const k of UNLOCK_ORDER) if (!open.includes(k)) return k;
  return null;
}

export interface UnlockCheck {
  ready: boolean;
  avgAccuracy: number;
  avgSpeed: number;
  /** 0..1, açılmaya ne kadar yakın */
  progress: number;
  minSamples: number;
}

export const UNLOCK_ACC = 0.92;
export const UNLOCK_SPEED = 0.7;
const MIN_SAMPLES = 15;
const MIN_KEY_ACC = 0.82;

/** Açık tuşların ortalama ustalığı eşiği geçti mi? (%92 doğruluk ve hedef hızın %70'i) */
export function checkUnlock(stats: StatsData, open: readonly string[], targetMs: number): UnlockCheck {
  const keys = open.filter((k) => !PSEUDO_KEYS.has(k) || k === ENTER_KEY).map((k) => (k === ENTER_KEY ? NEWLINE : k));
  if (!keys.length) return { ready: false, avgAccuracy: 0, avgSpeed: 0, progress: 0, minSamples: 0 };
  let acc = 0;
  let spd = 0;
  let minN = Infinity;
  let minAcc = 1;
  for (const k of keys) {
    const it = stats.keys[k];
    acc += it ? it.acc : 0;
    spd += speedScore(it, targetMs);
    minN = Math.min(minN, it?.n ?? 0);
    minAcc = Math.min(minAcc, it?.acc ?? 0);
  }
  const avgAccuracy = acc / keys.length;
  const avgSpeed = spd / keys.length;
  const ready = avgAccuracy >= UNLOCK_ACC && avgSpeed >= UNLOCK_SPEED && minN >= MIN_SAMPLES && minAcc >= MIN_KEY_ACC;
  const pAcc = Math.min(1, accuracyScoreFromAcc(avgAccuracy) / accuracyScoreFromAcc(UNLOCK_ACC));
  const pSpd = Math.min(1, avgSpeed / UNLOCK_SPEED);
  const pN = Math.min(1, minN / MIN_SAMPLES);
  return { ready, avgAccuracy, avgSpeed, progress: Math.min(pAcc, pSpd, pN) * (ready ? 1 : 0.99), minSamples: minN === Infinity ? 0 : minN };
}

function accuracyScoreFromAcc(a: number): number {
  return accuracyScore({ n: 1, ok: 1, acc: a, rts: [], last: 0, ghosts: 0 }) + 0.0001;
}

/** Açık tuş kümesinin yazılabilir karakter kümesi */
export function charSet(open: readonly string[]): Set<string> {
  return new Set(open.filter((k) => !PSEUDO_KEYS.has(k)));
}

/** Harf dışı yetenekler: Enter, Caps Lock, Ctrl kısayolları */
export function extrasOpen(open: readonly string[]): { enter: boolean; caps: boolean; ctrl: boolean } {
  return { enter: open.includes(ENTER_KEY), caps: open.includes(CAPS_KEY), ctrl: open.includes(CTRL_KEY) };
}

export function shiftOpen(open: readonly string[]): boolean {
  return open.includes(SHIFT_KEY);
}
