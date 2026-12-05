/** Hikâye/Cümle: açık tuşlara uygun atasözleri ve cümleler; tüm harfler açıkken kullanıcı metni */
import { charSet, nextLockedKey, shiftOpen } from '../engine/progression';
import { normalizeCustomText, storyLines } from '../engine/textgen';
import { shuffle } from '../engine/rng';
import { LETTERS } from '../layout/fLayout';
import { lineRound } from './lineRound';
import type { Round, RoundEnv } from './types';

/** Kullanıcı metnini satırlara böl */
export function customLines(text: string): string[] {
  const norm = normalizeCustomText(text);
  if (!norm) return [];
  const out: string[] = [];
  let cur = '';
  for (const w of norm.split(' ')) {
    if ((cur + ' ' + w).trim().length > 60 && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

export function allLettersOpen(open: string[]): boolean {
  return LETTERS.filter((l) => !'qwx'.includes(l)).every((l) => open.includes(l));
}

export function storyRound(env: RoundEnv): Round {
  const { app } = env;
  const p = app.data.progress;
  const custom = app.data.settings.customText.trim();
  let lines: string[];
  let source = 'Atasözleri ve cümleler';
  if (custom && allLettersOpen(p.open)) {
    lines = customLines(custom);
    source = 'Kendi metnin';
  } else {
    lines = shuffle(Math.random, storyLines(charSet(p.open), shiftOpen(p.open)));
  }
  if (!lines.length) lines = ['kalem masada kaldı'];
  env.setSub(source + (nextLockedKey(p.open) ? ' — açık harflere uygun olanlar' : ''));
  let i = 0;
  let done = 0;
  const maxLines = source === 'Kendi metnin' ? lines.length : 6;
  return lineRound(env, lines[i++], {
    more() {
      done++;
      if (done >= maxLines || i >= lines.length) return null;
      return lines[i++];
    },
    extra: () => ({ lines: done }),
    onLine() {
      // satır sayacı alt başlıkta
      env.setSub(`${source} · ${Math.min(done + 1, maxLines)}/${Math.min(maxLines, lines.length)}`);
    },
  });
}
