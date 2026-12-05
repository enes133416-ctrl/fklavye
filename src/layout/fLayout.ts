/**
 * Türkçe F klavye düzeni ve fiziksel tuş (event.code) eşlemesi.
 * Ayrıca Türkçe Q düzeni: "Q hayaleti" tespiti için hedef harfin Q'daki yeri.
 */
import { trUpper } from './turkish';

export type Finger = 'LP' | 'LR' | 'LM' | 'LI' | 'RI' | 'RM' | 'RR' | 'RP' | 'TH';
export const FINGERS: Finger[] = ['LP', 'LR', 'LM', 'LI', 'RI', 'RM', 'RR', 'RP'];

export const FINGER_NAMES: Record<Finger, string> = {
  LP: 'sol serçe',
  LR: 'sol yüzük',
  LM: 'sol orta',
  LI: 'sol işaret',
  RI: 'sağ işaret',
  RM: 'sağ orta',
  RR: 'sağ yüzük',
  RP: 'sağ serçe',
  TH: 'başparmak',
};

export interface KeyDef {
  code: string;
  /** F düzenindeki küçük karakter */
  base: string;
  /** Shift ile üretilen karakter */
  shift: string;
  finger: Finger;
  row: 0 | 1 | 2 | 3 | 4;
  homing?: boolean;
}

const NUMBER_CODES = ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
const NUMBER_BASE = ['+', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '/', '-'];
const NUMBER_SHIFT = ['*', '!', '"', '^', '$', '%', '&', "'", '(', ')', '=', '?', '_'];
const NUMBER_FINGERS: Finger[] = ['LP', 'LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'];

const TOP_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'];
const TOP_BASE = ['f', 'g', 'ğ', 'ı', 'o', 'd', 'r', 'n', 'h', 'p', 'q', 'w'];
const TOP_FINGERS: Finger[] = ['LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'];

const HOME_CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'];
const HOME_BASE = ['u', 'i', 'e', 'a', 'ü', 't', 'k', 'm', 'l', 'y', 'ş', 'x'];
const HOME_FINGERS: Finger[] = ['LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP', 'RP', 'RP'];

const BOTTOM_CODES = ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];
const BOTTOM_BASE = ['<', 'j', 'ö', 'v', 'c', 'ç', 'z', 's', 'b', '.', ','];
const BOTTOM_SHIFT_SPECIAL: Record<string, string> = { '<': '>', '.': ':', ',': ';' };
const BOTTOM_FINGERS: Finger[] = ['LP', 'LP', 'LR', 'LM', 'LI', 'LI', 'RI', 'RI', 'RM', 'RR', 'RP'];

function letterShift(c: string): string {
  return BOTTOM_SHIFT_SPECIAL[c] ?? trUpper(c);
}

function build(): KeyDef[] {
  const keys: KeyDef[] = [];
  NUMBER_CODES.forEach((code, i) =>
    keys.push({ code, base: NUMBER_BASE[i], shift: NUMBER_SHIFT[i], finger: NUMBER_FINGERS[i], row: 0 }),
  );
  TOP_CODES.forEach((code, i) =>
    keys.push({ code, base: TOP_BASE[i], shift: letterShift(TOP_BASE[i]), finger: TOP_FINGERS[i], row: 1 }),
  );
  HOME_CODES.forEach((code, i) =>
    keys.push({
      code,
      base: HOME_BASE[i],
      shift: letterShift(HOME_BASE[i]),
      finger: HOME_FINGERS[i],
      row: 2,
      homing: code === 'KeyF' || code === 'KeyJ',
    }),
  );
  BOTTOM_CODES.forEach((code, i) =>
    keys.push({ code, base: BOTTOM_BASE[i], shift: letterShift(BOTTOM_BASE[i]), finger: BOTTOM_FINGERS[i], row: 3 }),
  );
  keys.push({ code: 'Space', base: ' ', shift: ' ', finger: 'TH', row: 4 });
  return keys;
}

export const F_KEYS: KeyDef[] = build();
export const KEY_BY_CODE: Map<string, KeyDef> = new Map(F_KEYS.map((k) => [k.code, k]));

/** Karakter (küçük veya büyük) → onu üreten fiziksel tuş ve shift gereksinimi */
export const KEY_BY_CHAR: Map<string, { key: KeyDef; shift: boolean }> = (() => {
  const m = new Map<string, { key: KeyDef; shift: boolean }>();
  for (const k of F_KEYS) {
    if (!m.has(k.base)) m.set(k.base, { key: k, shift: false });
    if (!m.has(k.shift)) m.set(k.shift, { key: k, shift: true });
  }
  return m;
})();

/** Sanal F: fiziksel tuş + Shift (+ CapsLock) → F karakteri */
export function codeToChar(code: string, shift: boolean, capsLock = false): string | null {
  const k = KEY_BY_CODE.get(code);
  if (!k) return null;
  const isLetterKey = k.shift === trUpper(k.base) && k.base !== k.shift;
  const upper = isLetterKey ? shift !== capsLock : shift;
  return upper ? k.shift : k.base;
}

export function fingerForChar(ch: string): Finger | null {
  return KEY_BY_CHAR.get(ch)?.key.finger ?? null;
}

export function codeForChar(ch: string): string | null {
  return KEY_BY_CHAR.get(ch)?.key.code ?? null;
}

/** Bir karakter yazmak için hangi Shift tuşu: karşı eldeki Shift */
export function shiftSideFor(ch: string): 'ShiftLeft' | 'ShiftRight' | null {
  const e = KEY_BY_CHAR.get(ch);
  if (!e || !e.shift) return null;
  return e.key.finger.startsWith('L') ? 'ShiftRight' : 'ShiftLeft';
}

// ---------------------------------------------------------------------------
// Türkçe Q düzeni (kullanıcının eski alışkanlığı) — sadece küçük harf/temel karakterler
// ---------------------------------------------------------------------------
export const Q_TR_BY_CODE: Record<string, string> = {
  Backquote: '"', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5', Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0', Minus: '*', Equal: '-',
  KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't', KeyY: 'y', KeyU: 'u', KeyI: 'ı', KeyO: 'o', KeyP: 'p', BracketLeft: 'ğ', BracketRight: 'ü',
  KeyA: 'a', KeyS: 's', KeyD: 'd', KeyF: 'f', KeyG: 'g', KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l', Semicolon: 'ş', Quote: 'i', Backslash: ',',
  IntlBackslash: '<', KeyZ: 'z', KeyX: 'x', KeyC: 'c', KeyV: 'v', KeyB: 'b', KeyN: 'n', KeyM: 'm', Comma: 'ö', Period: 'ç', Slash: '.',
};

export const Q_TR_CODE_BY_CHAR: Map<string, string> = new Map(
  Object.entries(Q_TR_BY_CODE).map(([code, ch]) => [ch, code]),
);

/** ABD (US) düzeni — sadece otomatik algılama için */
export const US_BY_CODE: Record<string, string> = {
  KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't', KeyY: 'y', KeyU: 'u', KeyI: 'i', KeyO: 'o', KeyP: 'p', BracketLeft: '[', BracketRight: ']',
  KeyA: 'a', KeyS: 's', KeyD: 'd', KeyF: 'f', KeyG: 'g', KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l', Semicolon: ';', Quote: "'",
  KeyZ: 'z', KeyX: 'x', KeyC: 'c', KeyV: 'v', KeyB: 'b', KeyN: 'n', KeyM: 'm', Comma: ',', Period: '.', Slash: '/',
};

/** Hedef harfin Türkçe Q'daki fiziksel yeri (F'deki yerinden farklıysa) */
export function qGhostCodeFor(ch: string): string | null {
  const lower = ch.toLocaleLowerCase('tr-TR');
  const qCode = Q_TR_CODE_BY_CHAR.get(lower);
  const fCode = codeForChar(lower);
  if (!qCode || !fCode || qCode === fCode) return null;
  return qCode;
}

/** Yanlış basış bir Q hayaleti mi? (basılan fiziksel tuş = hedef harfin Q'daki yeri) */
export function isQGhost(target: string, pressedCode: string): boolean {
  return qGhostCodeFor(target) === pressedCode;
}

/** Ekran klavyesi için satırlar (ISO düzeni) */
export const KEYBOARD_ROWS: string[][] = [
  NUMBER_CODES,
  TOP_CODES,
  HOME_CODES,
  BOTTOM_CODES,
];

export const LETTERS = 'abcçdefgğhıijklmnoöprsştuüvyzqwx'.split('');
