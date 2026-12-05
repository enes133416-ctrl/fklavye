import { codeToChar, KEY_BY_CODE } from './fLayout';

export type InputMode = 'virtual' | 'real';

export interface RawKey {
  code: string;
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  capsLock: boolean;
}

export function rawFromEvent(e: KeyboardEvent): RawKey {
  return {
    code: e.code,
    key: e.key,
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    capsLock: typeof e.getModifierState === 'function' ? e.getModifierState('CapsLock') : false,
  };
}

/** Basılan tuştan üretilen karakter (yazı karakteri değilse null) */
export function resolveChar(raw: RawKey, mode: InputMode): string | null {
  if (raw.ctrlKey || raw.metaKey) return null;
  // AltGr Windows'ta Ctrl+Alt olarak gelir; yukarıda elendi. Tek Alt'a da dokunmuyoruz.
  if (raw.altKey) return null;
  if (mode === 'real') {
    if (raw.key.length === 1) return raw.key;
    return null;
  }
  return codeToChar(raw.code, raw.shiftKey, raw.capsLock);
}

/** Oyun alanında tarayıcının varsayılan davranışını engellemeli miyiz? */
export function shouldPreventDefault(raw: RawKey): boolean {
  if (raw.ctrlKey || raw.altKey || raw.metaKey) return false;
  if (raw.code === 'Backspace' || raw.code === 'Tab' || raw.code === 'Space') return true;
  if (raw.key === "'" || raw.key === '/') return true; // Firefox hızlı bulma
  return KEY_BY_CODE.has(raw.code);
}
