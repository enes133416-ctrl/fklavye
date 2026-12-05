/** Türkçe büyük/küçük harf dönüşümleri (i↔İ, ı↔I). */
export function trUpper(s: string): string {
  return s.toLocaleUpperCase('tr-TR');
}

export function trLower(s: string): string {
  return s.toLocaleLowerCase('tr-TR');
}

export const TR_VOWELS = new Set(['a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü']);
export const TR_BACK_VOWELS = new Set(['a', 'ı', 'o', 'u']);
export const TR_FRONT_VOWELS = new Set(['e', 'i', 'ö', 'ü']);

export function isVowel(c: string): boolean {
  return TR_VOWELS.has(c);
}

export function isLetter(c: string): boolean {
  return c.length === 1 && trLower(c) !== trUpper(c);
}

export function isUpperLetter(c: string): boolean {
  return isLetter(c) && c === trUpper(c);
}
