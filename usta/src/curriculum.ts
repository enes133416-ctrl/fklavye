/**
 * Müfredat: her ders 3–6 yeni tuş ve 2 yeni kelime ekler.
 * Ders ancak doğruluk, hız ve yeni tuşların her biri hedefe ulaşınca geçilir.
 */
import { NEWLINE, shortcutChars, SHIFT_KEY } from '../../src/layout/special';

/** Metin içinde özel tuşları temsil eden karakterler */
export const TAB = '\t';
export const BACKSPACE = '\b';
/** Caps Lock'a bas (aç/kapat) */
export const CAPS = '\u000e';
/** Derslerdeki "Ctrl" tuşu; metinde kısayol karakterleri olarak geçer */
export const CTRL = '⌃';
export const SHIFT = SHIFT_KEY;
export const ENTER = NEWLINE;
export const CTRL_CHARS = shortcutChars('virtual');

export interface Lesson {
  id: string;
  name: string;
  /** Bu derste eklenen tuşlar */
  keys: string[];
  /** Bu derste eklenen yeni kelimeler */
  words: string[];
  /** Bu dersten sonra kelime havuzuna giren ek kelimeler (tuş adları, yabancı kelimeler) */
  extra?: string[];
  /** Geçmek için gereken hız (DBK) ve doğruluk */
  wpm: number;
  acc: number;
  tip: string;
}

export const LESSONS: Lesson[] = [
  { id: 'd1', name: 'Ana sıra', keys: ['a', 'e', 'k', 'i', 'l', 'm'], words: ['kalem', 'kelime'], wpm: 10, acc: 0.92, tip: 'İşaret parmakların çıkıntılı tuşlarda (A ve K) dursun. Her basıştan sonra oraya dön.' },
  { id: 'd2', name: 'Ana sıra tamam + Backspace', keys: ['u', 'ü', 't', 'y', 'n', BACKSPACE], words: ['mutlu', 'ülke'], wpm: 11, acc: 0.92, tip: 'Bundan sonra yanlış harfi Backspace ile sil. Sağ serçe parmağınla uzan, ana sıraya dön.' },
  { id: 'd3', name: 'Üst sıra + Shift', keys: ['ı', 'r', 'd', 'o', 's', SHIFT], words: ['Türkiye', 'dost'], extra: ['enter', 'silme'], wpm: 12, acc: 0.93, tip: 'Büyük harfte Shift’e harfin karşısındaki elin serçe parmağıyla bas.' },
  { id: 'd4', name: 'Ğ, Ş, Z, B, H + Tab', keys: ['b', 'ş', 'z', 'h', 'ğ', TAB], words: ['yağmur', 'başarı'], extra: ['tab', 'dağ', 'ağaç', 'bağ', 'doğa', 'soğan', 'ığdır'], wpm: 13, acc: 0.93, tip: 'Tab sol serçe parmakla basılır; ⇥ işaretini görünce bas.' },
  { id: 'd5', name: 'G, C, Ç, V, P + Caps Lock', keys: ['g', 'c', 'ç', 'v', 'p', CAPS], words: ['çocuk', 'kitap'], extra: ['ctrl', 'backspace', 'caps', 'lock'], wpm: 14, acc: 0.94, tip: 'Tamamı büyük kelimede ⇪ görünce Caps Lock’a bas, kelime bitince yine basıp kapat.' },
  { id: 'd6', name: 'Son harfler + Enter', keys: ['ö', 'f', 'j', '.', ',', ENTER], words: ['öğretmen', 'proje'], extra: ['shift', 'ofis', 'jilet'], wpm: 15, acc: 0.94, tip: 'Satır sonunda ↵ görünce sağ serçe parmağınla Enter’a bas.' },
  { id: 'd7', name: 'X, Q, W + Ctrl', keys: ['x', 'q', 'w', CTRL], words: ['xbox', 'web'], extra: ['fax', 'max', 'taxi', 'wifi', 'show', 'quiz', 'faq', 'box', 'extra', 'word', 'windows', 'qwerty', 'lüx', 'mix'], wpm: 15, acc: 0.94, tip: 'Ctrl’yi serçe parmağınla basılı tut, harfe diğer elinle bas.' },
  { id: 'd8', name: 'Rakamlar 1–5', keys: ['1', '2', '3', '4', '5'], words: ['yüzde', 'numara'], wpm: 15, acc: 0.94, tip: 'Rakama uzanırken öteki parmakların ana sırada kalsın.' },
  { id: 'd9', name: 'Rakamlar 6–0', keys: ['6', '7', '8', '9', '0'], words: ['tarih', 'toplam'], wpm: 16, acc: 0.94, tip: 'Rakam tuşlarına bakmadan uzanmayı dene.' },
  { id: 'd10', name: 'Noktalama', keys: ['?', '!', "'", '-', ':'], words: ['nasıl', 'merhaba'], wpm: 17, acc: 0.95, tip: 'Bu işaretlerin çoğu Shift ister; yine karşı elin Shift’ini kullan.' },
  { id: 'h1', name: 'Hız 1', keys: [], words: ['gökyüzü', 'arkadaş'], wpm: 20, acc: 0.95, tip: 'Tüm tuşları biliyorsun. Şimdi ritmi bozmadan hızlan.' },
  { id: 'h2', name: 'Hız 2', keys: [], words: ['teşekkür', 'özgürlük'], wpm: 25, acc: 0.95, tip: 'Harf harf değil, kelime kelime düşün.' },
  { id: 'h3', name: 'Hız 3', keys: [], words: ['bilgisayar', 'heyecan'], wpm: 30, acc: 0.96, tip: 'Bir sonraki kelimeyi şimdiden okumaya başla.' },
  { id: 'h4', name: 'Hız 4', keys: [], words: ['çalışkan', 'güvenilir'], wpm: 40, acc: 0.96, tip: 'Hata yaparsan yavaşla; hız doğruluğun arkasından gelir.' },
  { id: 'h5', name: 'Usta', keys: [], words: ['mükemmel', 'kusursuz'], wpm: 50, acc: 0.97, tip: 'Omuzların gevşek, bileklerin düz olsun.' },
];

export type Pace = 'rahat' | 'normal' | 'iddiali';
export const PACE: Record<Pace, { label: string; mul: number }> = {
  rahat: { label: 'Rahat', mul: 0.8 },
  normal: { label: 'Normal', mul: 1 },
  iddiali: { label: 'İddialı', mul: 1.3 },
};

export function targetWpm(lesson: Lesson, pace: Pace): number {
  return Math.round(lesson.wpm * PACE[pace].mul);
}

/** Bu dersin sonuna kadar öğrenilen tüm tuşlar */
export function openKeys(index: number): Set<string> {
  return new Set(LESSONS.slice(0, index + 1).flatMap((l) => l.keys));
}

/** Metindeki bir karakterin hangi tuşları çalıştırdığı (istatistik için) */
const tracked = new Map<string, string[]>();
export function trackedKeys(ch: string): string[] {
  let keys = tracked.get(ch);
  if (!keys) {
    const low = ch.toLocaleLowerCase('tr-TR');
    keys = CTRL_CHARS.includes(ch) ? [CTRL] : low !== ch ? [low, SHIFT] : [ch];
    tracked.set(ch, keys);
  }
  return keys;
}

const NAMES: Record<string, string> = { [TAB]: 'Tab', [BACKSPACE]: 'Backspace', [CAPS]: 'Caps Lock', [CTRL]: 'Ctrl', [SHIFT]: 'Shift', [ENTER]: 'Enter', ' ': 'Boşluk' };
export function keyName(k: string): string {
  return NAMES[k] ?? k.toLocaleUpperCase('tr-TR');
}
