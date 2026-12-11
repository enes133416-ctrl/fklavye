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
import { CAPS_KEY, CTRL_KEY, DIGITS, ENTER_KEY, NEWLINE, SHIFT_KEY, SYMBOLS } from '../layout/special';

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
  /** Enter açık: cümle/satır sonlarında satır atla */
  enter?: boolean;
  /** Caps Lock açık: ara sıra tamamı büyük kelimeler */
  caps?: boolean;
  /** Çalışılabilecek Ctrl kısayolu karakterleri */
  shortcuts?: string[];
  /** Rakam/sembol/özel tuş yoğunluğu çarpanı (bölümlerde yükseltilir) */
  extraBoost?: number;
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
  const focus = (o.focus ?? []).filter((f) => o.open.has(f) && isLetter(f));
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

/** Cümle yapısı: nokta/virgül, (Shift açıksa) cümle başı büyük harf, (Enter açıksa) satır sonları */
export function decorate(words: string[], o: Pick<GenOptions, 'open' | 'shift' | 'rng' | 'enter' | 'focus' | 'extraBoost'>): string {
  const hasDot = o.open.has('.');
  const hasComma = o.open.has(',');
  const enter = !!o.enter;
  if (!hasDot && !hasComma && !o.shift && !enter) return words.join(' ');
  const rng = o.rng;
  const enterP = Math.min(0.9, (o.focus?.includes(ENTER_KEY) ? 0.8 : 0.45) * (o.extraBoost ?? 1));
  const out: string[] = [];
  let sentenceLen = 0;
  let target = 5 + Math.floor(rng() * 5);
  // Enter çalışılıyorsa kısa satırlar
  if (enter && o.focus?.includes(ENTER_KEY)) target = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    if (sentenceLen === 0 && o.shift) w = trUpper(w[0]) + w.slice(1);
    sentenceLen++;
    const last = i === words.length - 1;
    let sep = ' ';
    if ((hasDot || enter) && (sentenceLen >= target || last)) {
      if (hasDot && !/[.?!:]$/.test(w)) w += '.';
      sentenceLen = 0;
      target = 5 + Math.floor(rng() * 5);
      if (enter && o.focus?.includes(ENTER_KEY)) target = 3 + Math.floor(rng() * 3);
      if (enter && rng() < enterP) sep = NEWLINE;
    } else if (hasComma && sentenceLen >= 3 && rng() < 0.12 && !/[^\p{L}]$/u.test(w)) {
      w += ',';
    }
    out.push(w);
    if (!last) out.push(sep);
  }
  return out.join('');
}

function numberToken(rng: Rng, digits: string[], focus: string[]): string {
  const len = 1 + Math.floor(rng() * (rng() < 0.3 ? 4 : 3));
  let t = '';
  for (let i = 0; i < len; i++) {
    const pool = focus.length && rng() < 0.6 ? focus : digits;
    let d = pick(rng, pool);
    if (i === 0 && d === '0' && len > 1) d = pick(rng, digits.filter((x) => x !== '0').length ? digits.filter((x) => x !== '0') : digits);
    t += d;
  }
  // Üç aynı rakam yan yana olmasın
  return t.replace(/(.)\1\1/g, (m) => m.slice(0, 2));
}

/**
 * Rakam, sembol, Caps Lock ve Ctrl kısayollarını kelime dizisine serpiştir.
 * Odaktaki (yeni/zayıf) harf dışı tuşlar daha sık gelir.
 */
export function addExtras(words: string[], o: GenOptions): string[] {
  const rng = o.rng;
  const boost = o.extraBoost ?? 1;
  const focus = o.focus ?? [];
  const digits = DIGITS.filter((d) => o.open.has(d));
  const symbols = SYMBOLS.filter((c) => o.open.has(c));
  const shortcuts = o.shortcuts ?? [];
  const fDigits = focus.filter((f) => digits.includes(f));
  const fSyms = focus.filter((f) => symbols.includes(f));
  const fShort = focus.filter((f) => shortcuts.includes(f));
  const pNum = digits.length ? Math.min(0.85, (fDigits.length ? 0.4 : 0.1) * boost) : 0;
  const pSym = symbols.length ? Math.min(0.85, (fSyms.length ? 0.45 : 0.1) * boost) : 0;
  const pCaps = o.caps ? Math.min(0.7, (focus.includes(CAPS_KEY) ? 0.35 : 0.06) * boost) : 0;
  const pCtrl = shortcuts.length ? Math.min(0.6, (focus.includes(CTRL_KEY) || fShort.length ? 0.35 : 0.06) * boost) : 0;
  // Shift çalışılıyorsa özel isim gibi baş harfi büyük kelimeler
  const pUp = o.shift && focus.includes(SHIFT_KEY) ? Math.min(0.6, 0.3 * boost) : 0;
  if (!pNum && !pSym && !pCaps && !pCtrl && !pUp) return words;
  const num = () => numberToken(rng, digits, fDigits);
  const has = (c: string) => symbols.includes(c);
  const suffix = (w: string) => {
    const lastV = [...w].reverse().find((c) => isVowel(c));
    return lastV && TR_FRONT_VOWELS.has(lastV) ? 'de' : 'da';
  };
  const decorateSym = (w: string, sym: string): string => {
    switch (sym) {
      case '?':
      case '!':
      case ':':
      case ';':
        return w + sym;
      case "'":
        return o.open.has('d') ? w + "'" + suffix(w) : w + "'";
      case '"':
        return '"' + w + '"';
      case '(':
      case ')':
        return has('(') && has(')') ? '(' + w + ')' : w;
      case '-':
        return digits.length && rng() < 0.5 ? `${num()}-${num()}` : w + '-' + pick(rng, words);
      case '_':
        return w + '_' + pick(rng, words);
      case '&':
        return w + ' & ' + pick(rng, words);
      case '%':
        return digits.length ? '%' + num() : w;
      case '$':
        return digits.length ? num() + '$' : w;
      case '^':
        return digits.length ? `${num()}^${pick(rng, digits)}` : w;
      default:
        // + - * / = : küçük ve doğru işlemler
        return digits.length ? mathToken(sym) : w;
    }
  };
  /** Doğru sonuçlu işlem; sonuçtaki rakamlar açık değilse eşitliksiz yazılır */
  const mathToken = (sym: string): string => {
    const ops = ['+', '-', '*', '/'].filter(has);
    const op = sym !== '=' && ops.includes(sym) ? sym : ops.length ? pick(rng, ops) : null;
    const small = () => 1 + Math.floor(rng() * 9);
    let a = small() + (rng() < 0.5 ? 10 * Math.floor(rng() * 9) : 0);
    let b = small();
    let r: number;
    if (op === '+') r = a + b;
    else if (op === '-') {
      if (b > a) [a, b] = [b, a];
      r = a - b;
    } else if (op === '*') {
      a = small();
      r = a * b;
    } else if (op === '/') {
      r = small();
      a = r * b;
    } else return num() + '=' + num();
    const ok = (n: number) => [...String(n)].every((c) => digits.includes(c));
    if (!ok(a) || !ok(b)) return num() + (op ?? '') + num();
    return has('=') && ok(r) ? `${a}${op}${b}=${r}` : `${a}${op}${b}`;
  };
  const out: string[] = [];
  for (const raw of words) {
    let w = raw;
    if (pNum && rng() < pNum) out.push(num());
    if (pCaps && rng() < pCaps && /^\p{L}+$/u.test(w)) w = trUpper(w);
    else if (pUp && rng() < pUp && /^\p{L}/u.test(w)) w = trUpper(w[0]) + w.slice(1);
    if (pSym && rng() < pSym) w = decorateSym(w, fSyms.length && rng() < 0.7 ? pick(rng, fSyms) : pick(rng, symbols));
    out.push(w);
    if (pCtrl && rng() < pCtrl) out.push(fShort.length && rng() < 0.7 ? pick(rng, fShort) : pick(rng, shortcuts));
  }
  return out;
}

export function generateText(o: GenOptions): string {
  const words = generateWords(o);
  if (o.punctuation === false) return words.join(' ');
  return decorate(addExtras(words, o), o);
}

/** Yeni tuş tanışma metni: önce hece ısınması, sonra bol tekrarlı gerçek kelimeler */
export function introText(newKey: string, open: Set<string>, rng: Rng, extra: Partial<GenOptions> = {}): string {
  const { vowels, consonants } = lettersOf(open);
  if (!isLetter(newKey)) {
    // Rakam, sembol ve özel tuşlar: kelimelerin arasına yoğun şekilde serpiştir
    const base: GenOptions = { open, level: 0.1, count: 12, rng, weakShare: 0, ...extra, focus: [newKey], extraBoost: 2.2 };
    if (newKey === '.' || newKey === ',') {
      const syll: string[] = [];
      for (let i = 0; i < 4; i++) syll.push(pseudoWord(rng, open, 2, 4) + newKey);
      return [...syll, ...generateWords({ ...base, extraBoost: 1 })].join(' ');
    }
    return decorate(addExtras(generateWords(base), base), base);
  }
  const syll: string[] = [];
  const partners = isVowel(newKey) ? consonants : vowels;
  const ps = partners.length ? partners : [...open].filter(isLetter);
  for (let i = 0; i < 4; i++) {
    const p = pick(rng, ps);
    const s = isVowel(newKey) ? (i % 2 ? newKey + p : p + newKey) : i % 2 ? p + newKey : newKey + p;
    if (newKey === 'ğ' && s.startsWith('ğ')) syll.push(p + newKey + p);
    else syll.push(s);
  }
  const words = generateWords({ open, level: 0.15, count: 10, rng, focus: [newKey], focusShare: 0.7, weakShare: 0 });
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
