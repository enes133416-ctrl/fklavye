/** Derse göre metin üretimi: yeni tuşlar, zayıf tuşlar ve yeni kelimeler ağırlıklı. */
import { WORDS_TR } from '../../src/data/words-tr';
import { PROVERBS } from '../../src/data/phrases-tr';
import { isLetter, isVowel, trUpper } from '../../src/layout/turkish';
import { BACKSPACE, CAPS, CTRL, CTRL_CHARS, ENTER, LESSONS, SHIFT, TAB, openKeys, trackedKeys } from './curriculum';

export type Rng = () => number;

const pick = <T>(rng: Rng, a: readonly T[]): T => a[Math.floor(rng() * a.length) % a.length];

function shuffle<T>(rng: Rng, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const typable = (w: string, open: Set<string>) => [...w].every((c) => c === ' ' || open.has(c.toLocaleLowerCase('tr-TR')) && (c === c.toLocaleLowerCase('tr-TR') || open.has(SHIFT)));

const pools = new Map<number, string[]>();

/** Ders sonuna kadar yazılabilen kelimeler */
export function wordPool(index: number): string[] {
  const cached = pools.get(index);
  if (cached) return cached;
  const open = openKeys(index);
  const extra = LESSONS.slice(0, index + 1).flatMap((l) => l.extra ?? []);
  const pool = [...new Set([...extra, ...WORDS_TR])].filter((w) => w.length <= 10 && typable(w, open));
  pools.set(index, pool);
  return pool;
}

/** Bu dersin yeni kelimeleri, harfleri açıksa (özel ad büyük harfle başlar) */
export function newWords(index: number): string[] {
  const open = openKeys(index);
  return LESSONS[index].words.filter((w) => typable(w, open));
}

// Ek ve tire kuralları uydurulmasın diye hazır örnekler
const APOSTROPHE = ["Ankara'da", "İzmir'den", "Ali'nin", "Ayşe'ye", "Türkiye'de", "İstanbul'a", "Atatürk'ün", "Mehmet'i"];
const HYPHEN = ['e-posta', 'Türk-Alman', 'Ankara-İzmir', 'alt-üst', '2-3', '10-15', 'aç-kapa', 'Wi-Fi'];

/** Özel tuş ve rakam/noktalamayı kelimeye uygula */
function decorate(rng: Rng, key: string, word: string): string {
  switch (key) {
    case SHIFT:
      return trUpper(word[0]) + word.slice(1);
    case CAPS:
      return CAPS + trUpper(word) + CAPS;
    case BACKSPACE: {
      // Bilerek fazladan yazılan harf: yaz, sonra Backspace ile sil
      return word + pick(rng, [...word]) + BACKSPACE;
    }
    case CTRL:
      return pick(rng, CTRL_CHARS);
    case '.':
    case ',':
    case '?':
    case '!':
    case ':':
      return word + key;
    case "'":
      return pick(rng, APOSTROPHE);
    case '-':
      return pick(rng, HYPHEN);
    default:
      return word; // Tab ve Enter kelime arasına konur
  }
}

export interface TextOptions {
  index: number;
  /** Öne çıkarılacak tuşlar (yeni veya zayıf) */
  focus: string[];
  /** Önceki derslerden tekrar edilecek zayıf tuşlar */
  review?: string[];
  /** Yaklaşık uzunluk */
  chars: number;
  /** Yeni kelimelerin kaç kez geçeceği */
  featured?: number;
  /** Odak tuşların kelimelerdeki payı */
  share?: number;
  maxLen?: number;
  /** Her odak tuşu en az bu kadar kez sorulsun */
  atLeast?: number;
  rng?: Rng;
}

/**
 * Metin üret. Her odak tuşu dengeli sırayla seçilir; böylece sınavda
 * her yeni tuştan ölçmeye yetecek kadar örnek bulunur.
 */
export function buildText(o: TextOptions): string {
  const rng = o.rng ?? Math.random;
  const open = openKeys(o.index);
  const all = wordPool(o.index);
  const maxLen = o.maxLen ?? 9;
  const pool = all.filter((w) => w.length <= maxLen);
  const containing = (k: string) => {
    const short = pool.filter((w) => w.includes(k));
    return short.length >= 3 ? short : all.filter((w) => w.includes(k));
  };
  const known = [...Array(o.index).keys()].flatMap((i) => LESSONS[i].words);
  const digits = [...open].filter((k) => /^\d$/.test(k));
  const number = (k?: string) => {
    const a = Array.from({ length: 1 + Math.floor(rng() * 3) }, () => pick(rng, digits));
    if (k) a[Math.floor(rng() * a.length)] = k;
    return a.join('');
  };

  // Odak sırası: her turda tüm odak tuşlar bir kez
  let queue: string[] = [];
  const nextFocus = () => {
    if (!queue.length) queue = shuffle(rng, [...o.focus]);
    return queue.pop()!;
  };
  const review = (o.review ?? []).filter((k) => !o.focus.includes(k));
  const share = o.share ?? 0.7;

  const tokens: Array<{ text: string; sep: string }> = [];
  let len = 0;
  let lastWord = '';
  const word = (src: readonly string[]) => {
    let w = pick(rng, src);
    for (let i = 0; i < 8 && w === lastWord; i++) w = pick(rng, src);
    lastWord = w;
    return w;
  };
  const push = (text: string, sep = ' ') => {
    tokens.push({ text, sep });
    len += text.length + 1;
  };
  const forKey = (k: string) => {
    if (isLetter(k)) push(word(containing(k)));
    else if (/^\d$/.test(k)) push(number(k));
    else if (k === TAB || k === ENTER) push(word(pool), k);
    else if (k === CTRL) push(decorate(rng, k, ''));
    else push(decorate(rng, k, word(pool.filter((w) => w.length >= 3 && w.length <= 6))));
  };

  // Yeni tuşu olmayan hız derslerinde gerçek cümleler de gelir
  const sentences = LESSONS[o.index].keys.length ? [] : PROVERBS.filter((p) => p.length <= 45 && typable(p, open));
  const fresh = newWords(o.index);
  const budget = o.chars - fresh.join('').length * (o.featured ?? 0);
  const seen = (k: string) => tokens.reduce((n, t) => n + [...(t.text + t.sep)].filter((c) => trackedKeys(c).includes(k)).length, 0);
  const missing = () => (o.atLeast ? o.focus.find((k) => seen(k) < o.atLeast!) : undefined);
  for (let need = missing(); len < budget || need; need = missing()) {
    // Uzunluğun yarısı rastgele dolar, sonra eksik kalan tuşlar tamamlanır
    if (need && len > budget / 2) {
      forKey(need);
      continue;
    }
    if (sentences.length && rng() < 0.15) push(word(sentences));
    else if (o.focus.length && rng() < share) forKey(nextFocus());
    else if (review.length && rng() < 0.6) forKey(pick(rng, review));
    else if (known.length && rng() < 0.25) push(word(known));
    else push(word(pool));
  }
  for (let i = 0; i < (o.featured ?? 0); i++) for (const w of fresh) {
    const p = Math.floor(rng() * (tokens.length + 1));
    tokens.splice(p, 0, { text: w, sep: ' ' });
  }
  // Eksikler sona yığılmasın
  shuffle(rng, tokens);
  const last = tokens[tokens.length - 1];
  if (last.sep === ' ') last.sep = '';
  return tokens.map((t) => t.text + t.sep).join('');
}

/** Tanışma: yeni tuşların kısa, sesli-sessiz dengeli heceleri */
export function introText(index: number, rng: Rng = Math.random): string {
  const open = [...openKeys(index)].filter(isLetter);
  const vowels = open.filter(isVowel);
  const cons = open.filter((c) => !isVowel(c));
  const short = wordPool(index).filter((w) => w.length <= 4);
  const out: string[] = [];
  const keys = LESSONS[index].keys;
  for (let round = 0; round < 2; round++) {
    for (const k of shuffle(rng, [...keys])) {
      if (isLetter(k)) {
        const other = () => pick(rng, isVowel(k) ? cons : vowels);
        out.push(round === 0 ? k + other() + k : other() + k + other());
      } else if (/^\d$/.test(k)) out.push(round === 0 ? k + k : k + pick(rng, keys) + k);
      else if (k === TAB || k === ENTER) out.push(pick(rng, short) + k);
      else if (k === CTRL) out.push(CTRL_CHARS[round], CTRL_CHARS[round + 2]);
      else out.push(decorate(rng, k, pick(rng, short)));
    }
  }
  return out.join(' ').replace(/([\t\n]) /g, '$1').replace(/\s+$/, (s) => s.replace(/ /g, ''));
}
