/**
 * Metin üretici:
 *  1. Sadece açık tuşlardan oluşan gerçek kelimeleri filtrele.
 *  2. Zayıf tuş/bigram ağırlığıyla örnekle (metnin ≥%60'ı rahat kelimeler).
 *  3. Yeterli kelime yoksa telaffuz edilebilir sözde kelimeler üret.
 * Asla "üüa eua" gibi tekdüze diziler üretmez; ardışık kelime tekrarı yoktur.
 */
import { WORDS_TR } from '../data/words-tr';
import { PROVERBS, SENTENCES } from '../data/phrases-tr';
import { KEY_BY_CHAR } from '../layout/fLayout';
import { isVowel, TR_BACK_VOWELS, TR_FRONT_VOWELS, trLower, trUpper, isLetter } from '../layout/turkish';
import { paramsFor } from './difficulty';
import { pick, weightedPick, type Rng } from './rng';

export interface GenOptions {
  open: Set<string>;
  shift?: boolean;
  /** 0..1 tuş zayıflığı */
  keyWeakness?: (k: string) => number;
  /** 0..1 bigram zayıflığı (bilinmiyorsa undefined) */
  bigramWeakness?: (bg: string) => number | undefined;
  /** Özellikle çalışılacak tuşlar (yeni tuş, Q hayaletleri, tekrar zamanı gelenler) */
  focus?: string[];
  /** Odak tuşu içeren kelimelerin oranı (varsayılan 0) */
  focusShare?: number;
  /** Zayıf kelime oranını geçersiz kıl (kapanış turu için 0 gibi) */
  weakShare?: number;
  level: number;
  count: number;
  rng: Rng;
  words?: string[];
  /** Nokta/virgül açıksa cümle yapısı ekle */
  punctuation?: boolean;
  /** En fazla uzunluk (oyunlar için) */
  maxLen?: number;
}

const poolCache = new Map<string, string[]>();

function openKey(open: Set<string>, src: string[]): string {
  return [...open].sort().join('') + '|' + src.length;
}

/** Açık harflerden yazılabilen gerçek kelimeler (sıklık sırası korunur) */
export function wordPool(open: Set<string>, src: string[] = WORDS_TR): string[] {
  const key = openKey(open, src);
  const cached = poolCache.get(key);
  if (cached && src === WORDS_TR) return cached;
  const pool = src.filter((w) => {
    for (const c of w) if (!open.has(c)) return false;
    return true;
  });
  if (src === WORDS_TR) poolCache.set(key, pool);
  return pool;
}

export function lettersOf(open: Set<string>): { vowels: string[]; consonants: string[] } {
  const letters = [...open].filter((c) => isLetter(c) && c === trLower(c));
  return { vowels: letters.filter(isVowel), consonants: letters.filter((c) => !isVowel(c)) };
}

/**
 * Telaffuz edilebilir sözde kelime: ünsüz-ünlü düzeni ve ünlü uyumu.
 * Örn. açık tuşlar a,k,e,m → "kema", "makek", "ekam".
 */
export function pseudoWord(rng: Rng, open: Set<string>, minLen = 3, maxLen = 6, must?: string): string {
  let w = '';
  for (let i = 0; i < 6; i++) {
    w = pseudoOnce(rng, open, minLen, maxLen, must);
    // "kekeke" gibi hece tekrarlarını ele
    if (!/(..)\1\1/.test(w) && !/(.)\1\1/.test(w)) break;
  }
  return w;
}

function pseudoOnce(rng: Rng, open: Set<string>, minLen: number, maxLen: number, must?: string): string {
  const { vowels, consonants } = lettersOf(open);
  if (!vowels.length) return consonants.length ? pick(rng, consonants) : '';
  const lo = Math.max(2, Math.min(minLen, 5));
  const hi = Math.max(lo, Math.min(maxLen, 7));
  const len = lo + Math.floor(rng() * (hi - lo + 1));
  const back = vowels.filter((v) => TR_BACK_VOWELS.has(v));
  const front = vowels.filter((v) => TR_FRONT_VOWELS.has(v));
  let harmony: string[] | null = null;
  const pickVowel = () => {
    if (!harmony) {
      const v = pick(rng, vowels);
      harmony = TR_BACK_VOWELS.has(v) ? (back.length ? back : vowels) : front.length ? front : vowels;
      return v;
    }
    return pick(rng, harmony);
  };
  const startCons = consonants.filter((c) => c !== 'ğ');
  const pickCons = (initial: boolean) => pick(rng, initial && startCons.length ? startCons : consonants);
  const out: string[] = [];
  let nextVowel = !consonants.length || rng() < 0.35;
  while (out.length < len) {
    if (nextVowel) {
      out.push(pickVowel());
      nextVowel = false;
    } else {
      out.push(pickCons(out.length === 0));
      // Ara sıra iki ünsüz (kalma, ekmek gibi) ama kelime başında değil
      const prevIsVowel = out.length >= 2 && isVowel(out[out.length - 2]);
      nextVowel = !(prevIsVowel && out.length < len - 1 && rng() < 0.2 && consonants.length > 1);
    }
    if (!consonants.length) nextVowel = true;
  }
  // ğ kelime başında olmaz, ünsüzden sonra gelmez
  for (let i = 0; i < out.length; i++) {
    if (out[i] === 'ğ' && (i === 0 || !isVowel(out[i - 1]))) out[i] = pick(rng, startCons.length ? startCons : vowels);
  }
  // Aynı harfin üç kez yan yana gelmesini engelle
  for (let i = 2; i < out.length; i++) {
    if (out[i] === out[i - 1] && out[i] === out[i - 2]) out[i] = isVowel(out[i]) ? pickVowel() : pickCons(false);
  }
  if (must && !out.includes(must) && open.has(must)) {
    const wantVowel = isVowel(must);
    const slots = out.map((c, i) => (isVowel(c) === wantVowel ? i : -1)).filter((i) => i >= 0 && !(must === 'ğ' && i === 0));
    if (slots.length) out[pick(rng, slots)] = must;
    else out.push(must);
  }
  return out.join('');
}

function freqWeight(rank: number): number {
  return 1 / Math.sqrt(rank + 8);
}

function wordWeakness(w: string, o: GenOptions): number {
  const kw = o.keyWeakness ?? (() => 0.5);
  const seen = new Set<string>();
  let sum = 0;
  let mx = 0;
  for (const c of w) {
    if (seen.has(c)) continue;
    seen.add(c);
    const v = kw(c);
    sum += v;
    mx = Math.max(mx, v);
  }
  let bg = 0;
  if (o.bigramWeakness) {
    for (let i = 1; i < w.length; i++) {
      const v = o.bigramWeakness(w[i - 1] + w[i]);
      if (v !== undefined) bg = Math.max(bg, v);
    }
  }
  return 0.5 * (sum / seen.size) + 0.3 * mx + 0.2 * bg;
}

/** Kelime listesi üret */
export function generateWords(o: GenOptions): string[] {
  const rng = o.rng;
  const p = paramsFor(o.level);
  const maxLen = Math.min(o.maxLen ?? 99, p.maxLen);
  const minLen = Math.min(p.minLen, maxLen);
  const all = wordPool(o.open, o.words ?? WORDS_TR);
  const rank = new Map(all.map((w, i) => [w, i]));
  let pool = all.filter((w) => w.length >= minLen && w.length <= maxLen);
  if (pool.length < 12) pool = all.filter((w) => w.length <= Math.max(maxLen, 6));
  if (pool.length < 12) pool = all;

  // Zayıflığa göre sırala → en zayıf %40 "zayıf", kalanlar "rahat"
  const scored = pool.map((w) => ({ w, s: wordWeakness(w, o) })).sort((a, b) => b.s - a.s);
  const cut = Math.ceil(scored.length * 0.4);
  const weakPool = scored.slice(0, cut);
  const comfy = scored.slice(cut).map((x) => x.w);
  const comfyPool = comfy.length ? comfy : pool;
  const focus = (o.focus ?? []).filter((f) => o.open.has(f));
  const focusPool = focus.length ? pool.filter((w) => focus.some((f) => w.includes(f))) : [];
  const focusShare = focus.length ? Math.min(0.75, o.focusShare ?? 0) : 0;
  const weakShare = Math.min(0.4, o.weakShare ?? p.weakShare);
  // Az gerçek kelime varsa sözde kelime karıştır
  const pseudoShare = pool.length === 0 ? 1 : pool.length >= 40 ? 0 : Math.max(0.15, Math.min(0.65, 1 - pool.length / 40));

  const out: string[] = [];
  const recentN = Math.max(1, Math.min(8, Math.floor((pool.length + 6) / 2)));
  for (let i = 0; i < o.count; i++) {
    let w = '';
    for (let attempt = 0; attempt < 12; attempt++) {
      const r = rng();
      const wantFocus = r < focusShare;
      if (rng() < pseudoShare || (wantFocus && focusPool.length < 3 && rng() < 0.6)) {
        const must = wantFocus && focus.length ? pick(rng, focus) : undefined;
        w = pseudoWord(rng, o.open, Math.max(2, minLen), Math.min(6, Math.max(3, maxLen)), must);
      } else if (wantFocus && focusPool.length) {
        w = weightedPick(rng, focusPool, focusPool.map((x) => freqWeight(rank.get(x) ?? 999) * (1 + countAny(x, focus))));
      } else if (r < focusShare + weakShare && weakPool.length) {
        w = weightedPick(rng, weakPool.map((x) => x.w), weakPool.map((x) => x.s * x.s + 0.01));
      } else {
        w = weightedPick(rng, comfyPool, comfyPool.map((x) => freqWeight(rank.get(x) ?? 999)));
      }
      const recent = out.slice(-recentN);
      if (w && !recent.includes(w)) break;
    }
    if (!w || w === out[out.length - 1]) w = pseudoWord(rng, o.open, 3, 5);
    out.push(w);
  }
  return out;
}

function countAny(w: string, chars: string[]): number {
  let n = 0;
  for (const c of w) if (chars.includes(c)) n++;
  return n;
}

/** Cümle yapısı: nokta/virgül ve (Shift açıksa) cümle başı büyük harf */
export function decorate(words: string[], o: Pick<GenOptions, 'open' | 'shift' | 'rng'>): string {
  const hasDot = o.open.has('.');
  const hasComma = o.open.has(',');
  if (!hasDot && !hasComma && !o.shift) return words.join(' ');
  const rng = o.rng;
  const out: string[] = [];
  let sentenceLen = 0;
  let target = 5 + Math.floor(rng() * 5);
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    if (sentenceLen === 0 && o.shift) w = trUpper(w[0]) + w.slice(1);
    sentenceLen++;
    const last = i === words.length - 1;
    if (hasDot && (sentenceLen >= target || last)) {
      w += '.';
      sentenceLen = 0;
      target = 5 + Math.floor(rng() * 5);
    } else if (hasComma && sentenceLen >= 3 && rng() < 0.12) {
      w += ',';
    }
    out.push(w);
  }
  return out.join(' ');
}

export function generateText(o: GenOptions): string {
  const words = generateWords(o);
  return o.punctuation === false ? words.join(' ') : decorate(words, o);
}

/** Yeni tuş tanışma metni: önce hece ısınması, sonra bol tekrarlı gerçek kelimeler */
export function introText(newKey: string, open: Set<string>, rng: Rng): string {
  const { vowels, consonants } = lettersOf(open);
  const syll: string[] = [];
  if (isLetter(newKey)) {
    const partners = isVowel(newKey) ? consonants : vowels;
    const ps = partners.length ? partners : [...open].filter(isLetter);
    for (let i = 0; i < 4; i++) {
      const p = pick(rng, ps);
      const s = isVowel(newKey) ? (i % 2 ? newKey + p : p + newKey) : i % 2 ? p + newKey : newKey + p;
      if (newKey === 'ğ' && s.startsWith('ğ')) syll.push(p + newKey + p);
      else syll.push(s);
    }
  } else {
    // Noktalama: kelime sonuna
    for (let i = 0; i < 4; i++) syll.push(pseudoWord(rng, open, 2, 4) + newKey);
  }
  const words = isLetter(newKey)
    ? generateWords({ open, level: 0.15, count: 10, rng, focus: [newKey], focusShare: 0.7, weakShare: 0 })
    : [];
  return [...syll, ...words].join(' ');
}

const PUNCT = /[.,;:!?'"()]/g;

/** Hikâye/Cümle modu: açık tuşlarla yazılabilen atasözü ve cümleler */
export function storyLines(open: Set<string>, shift: boolean): string[] {
  const out: string[] = [];
  for (const raw of [...SENTENCES, ...PROVERBS]) {
    let s = raw;
    if (!shift) s = trLower(s);
    // Açık olmayan noktalamayı at
    s = s.replace(PUNCT, (m) => (open.has(m) ? m : '')).replace(/\s+/g, ' ').trim();
    let ok = true;
    for (const c of s) {
      if (c === ' ') continue;
      const base = trLower(c);
      if (!open.has(base) && !open.has(c)) {
        ok = false;
        break;
      }
    }
    if (ok && s.length >= 6) out.push(s);
  }
  return out;
}

/** Kullanıcı metnini F klavyeyle yazılabilir hale getir */
export function normalizeCustomText(s: string): string {
  return s
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’`´]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/â/g, 'a')
    .replace(/Â/g, 'A')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .split('')
    .filter((c) => c === ' ' || c === '\n' || KEY_BY_CHAR.has(c))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
