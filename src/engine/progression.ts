/**
 * Kademeli tuş açılması. Sıra Türkçe harf sıklığına göre; F klavye zaten bu
 * mantıkla tasarlandığından sık harfler ana sıraya yakındır. Her yeni harf
 * hemen gerçek kelimelerde kullanılabilsin diye sesli/sessiz dengesi gözetildi.
 */
import type { StatsData } from './stats';
import { accuracyScore, speedScore } from './mastery';

/** "⇧" sahte tuşu: büyük harf (Shift) kullanımını açar */
export const SHIFT_KEY = '⇧';

export const UNLOCK_ORDER: string[] = [
  'a', 'k', 'e', 'm',
  'i', 'l', 'u', 'y',
  't', 'ü', 'ı', 'n',
  'r', 'd', 'o', 's',
  'z', 'b', 'ş', 'h',
  'g', 'ç', 'c', 'v',
  'ö', 'p', 'f', 'ğ',
  'j', '.', ',', SHIFT_KEY,
  'q', 'w', 'x',
];

export const INITIAL_KEYS = UNLOCK_ORDER.slice(0, 4);

export interface Unit {
  id: number;
  name: string;
  keys: string[];
}

const UNIT_NAMES = [
  'Ana sıra: ilk adım',
  'Ana sıra: tamamı',
  'İşaret parmakları',
  'Üst sıra: sık harfler',
  'Alt sıra başlangıcı',
  'Üst ve alt karışık',
  'Nadir harfler',
  'Noktalama ve büyük harf',
  'Yabancı harfler',
];

export const UNITS: Unit[] = (() => {
  const out: Unit[] = [];
  for (let i = 0; i < UNLOCK_ORDER.length; i += 4) {
    out.push({ id: out.length, name: UNIT_NAMES[out.length] ?? `Ünite ${out.length + 1}`, keys: UNLOCK_ORDER.slice(i, i + 4) });
  }
  return out;
})();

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
  const keys = open.filter((k) => k !== SHIFT_KEY);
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
  return new Set(open.filter((k) => k !== SHIFT_KEY));
}

export function shiftOpen(open: readonly string[]): boolean {
  return open.includes(SHIFT_KEY);
}
