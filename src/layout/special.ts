/**
 * Harf dışı "özel" tuşlar: Enter, Caps Lock ve Ctrl kısayolları.
 * Metin içinde Enter '\n', her Ctrl kısayolu tek bir özel kullanım (PUA) karakteriyle
 * temsil edilir; böylece yazma çekirdeği bunlara sıradan karakter gibi davranır.
 */
import { KEY_BY_CHAR, KEY_BY_CODE } from './fLayout';
import { trLower, trUpper } from './turkish';

/** Açılma sırasındaki sahte tuşlar */
export const SHIFT_KEY = '⇧';
export const ENTER_KEY = '↵';
export const CAPS_KEY = '⇪';
export const CTRL_KEY = '⌃';
export const PSEUDO_KEYS = new Set([SHIFT_KEY, ENTER_KEY, CAPS_KEY, CTRL_KEY]);

export const NEWLINE = '\n';

export interface Shortcut {
  letter: string;
  meaning: string;
  ch: string;
  /**
   * Sanal F'de (Windows Q/US açıkken) tarayıcı bu harfi engellenemeyen bir kısayol
   * olarak görür (F'deki Z = Q'daki N → Ctrl+N yeni pencere). Yalnız Gerçek F'de çalışılır.
   */
  realOnly?: boolean;
}

/**
 * Tarayıcının engelleyemediği Ctrl+W/T/N'ye denk gelen harfler (g, o, z, w, t, n)
 * bilerek dışarıda; Z yalnız Gerçek F'de.
 */
const RAW: Array<[string, string, boolean?]> = [
  ['c', 'Kopyala'],
  ['v', 'Yapıştır'],
  ['x', 'Kes'],
  ['a', 'Tümünü seç'],
  ['z', 'Geri al', true],
  ['y', 'Yinele'],
  ['s', 'Kaydet'],
  ['f', 'Bul'],
  ['b', 'Kalın'],
  ['i', 'İtalik'],
  ['u', 'Altı çizili'],
  ['p', 'Yazdır'],
];

export const SHORTCUTS: Shortcut[] = RAW.map(([letter, meaning, realOnly], i) => ({ letter, meaning, realOnly, ch: String.fromCharCode(0xe000 + i) }));
const BY_CH = new Map(SHORTCUTS.map((s) => [s.ch, s]));
const BY_LETTER = new Map(SHORTCUTS.map((s) => [s.letter, s]));

export function shortcutByChar(ch: string): Shortcut | undefined {
  return BY_CH.get(ch);
}

export function isShortcutChar(ch: string): boolean {
  return BY_CH.has(ch);
}

/** Bu giriş modunda çalışılabilecek kısayol karakterleri */
export function shortcutChars(mode: 'virtual' | 'real'): string[] {
  return SHORTCUTS.filter((s) => mode === 'real' || !s.realOnly).map((s) => s.ch);
}

export function shortcutLabel(ch: string): string {
  const s = BY_CH.get(ch);
  return s ? `Ctrl+${trUpper(s.letter)}` : ch;
}

/** Ctrl + harf basışını kısayol karakterine çevir */
export function shortcutFrom(code: string, key: string, mode: 'virtual' | 'real'): string | null {
  const letter = mode === 'real' ? (key.length === 1 ? trLower(key) : null) : (KEY_BY_CODE.get(code)?.base ?? null);
  return letter ? (BY_LETTER.get(letter)?.ch ?? null) : null;
}

/** Kısayolu yazmak için Ctrl, harfin karşı elindeki Ctrl'dir */
export function ctrlSideFor(ch: string): 'ControlLeft' | 'ControlRight' {
  const s = BY_CH.get(ch);
  const f = s ? KEY_BY_CHAR.get(s.letter)?.key.finger : undefined;
  return f && f.startsWith('L') ? 'ControlRight' : 'ControlLeft';
}

/** Metin satırında gösterim */
export function displayChar(ch: string): string {
  if (ch === NEWLINE) return '↵';
  if (BY_CH.has(ch)) return shortcutLabel(ch);
  return ch;
}

export function isSeparator(ch: string | undefined): boolean {
  return ch === ' ' || ch === NEWLINE;
}

/** Rakamlar ve harf dışı semboller (F düzeninde AltGr gerektirmeyenler) */
export const DIGITS = '1234567890'.split('');
export const SYMBOLS = ['?', '!', "'", '-', '"', ':', ';', '(', ')', '+', '=', '/', '*', '%', '&', '_', '$', '^'];
export function isDigit(c: string): boolean {
  return c >= '0' && c <= '9' && c.length === 1;
}

/** İstatistiği tutulmayan sahte tuşlar (ustalık ortalamalarına girmez) */
export const NO_STATS = new Set([SHIFT_KEY, CAPS_KEY]);

/** Sahte tuşun istatistikteki karşılıkları */
export function statKeysOf(k: string): string[] {
  if (k === ENTER_KEY) return [NEWLINE];
  if (k === CTRL_KEY) return SHORTCUTS.map((s) => s.ch);
  if (NO_STATS.has(k)) return [];
  return [k];
}

export const PSEUDO_NAMES: Record<string, string> = {
  [SHIFT_KEY]: 'Büyük harf (Shift)',
  [ENTER_KEY]: 'Enter (satır sonu)',
  [CAPS_KEY]: 'Caps Lock (hepsi büyük)',
  [CTRL_KEY]: 'Ctrl kısayolları',
};
