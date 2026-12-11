/**
 * Bölümler: ilerlemeden bağımsız, serbestçe seçilen dersler.
 * Satır satır (orta/üst/alt), el el ve harf dışı tuşlar (rakam, Shift, Caps Lock,
 * Enter, noktalama, Ctrl kısayolları). Kilitli tuşlar da burada çalışılabilir.
 */
import { CAPS_KEY, CTRL_KEY, DIGITS, ENTER_KEY, SHIFT_KEY } from '../layout/special';

export interface Lesson {
  id: string;
  group: string;
  name: string;
  desc: string;
  /** Kullanılan tuşlar (harfler, semboller ve sahte tuşlar) */
  keys: string[];
  /** Ağırlık verilecek tuşlar */
  focus?: string[];
  /** Rakam/sembol/özel tuş yoğunluğu */
  boost?: number;
  /** Ekranda vurgulanacak tuş özeti */
  show: string;
}

const HOME = ['u', 'i', 'e', 'a', 'ü', 't', 'k', 'm', 'l', 'y', 'ş'];
const TOP = ['f', 'g', 'ğ', 'ı', 'o', 'd', 'r', 'n', 'h', 'p'];
const BOTTOM = ['j', 'ö', 'v', 'c', 'ç', 'z', 's', 'b'];
const LETTERS = [...HOME, ...TOP, ...BOTTOM];
const LEFT = ['f', 'g', 'ğ', 'ı', 'o', 'u', 'i', 'e', 'a', 'ü', 'j', 'ö', 'v', 'c', 'ç'];
const RIGHT = ['d', 'r', 'n', 'h', 'p', 't', 'k', 'm', 'l', 'y', 'ş', 'z', 's', 'b'];
const PUNCT = ['?', '!', "'", '-', '"', ':', ';', '(', ')'];
const MATH = ['+', '-', '=', '*', '/', '%', '(', ')'];

export const LESSONS: Lesson[] = [
  { id: 'orta', group: 'Satırlar', name: 'Orta sıra (ana sıra)', desc: 'Parmakların durduğu sıra. Her şey buradan başlar.', keys: HOME, show: 'U İ E A Ü T K M L Y Ş' },
  { id: 'ust', group: 'Satırlar', name: 'Üst sıra', desc: 'Parmaklar yukarı uzanır, sonra ana sıraya döner.', keys: TOP, show: 'F G Ğ I O D R N H P' },
  { id: 'alt', group: 'Satırlar', name: 'Alt sıra', desc: 'Parmaklar aşağı kıvrılır. Nokta ve virgül de burada.', keys: [...BOTTOM, '.', ','], show: 'J Ö V C Ç Z S B . ,' },
  { id: 'orta-ust', group: 'Satırlar', name: 'Orta + üst sıra', desc: 'İki sırayı birlikte, gerçek kelimelerle.', keys: [...HOME, ...TOP], show: 'Orta ve üst sıra harfleri' },
  { id: 'orta-alt', group: 'Satırlar', name: 'Orta + alt sıra', desc: 'İki sırayı birlikte, gerçek kelimelerle.', keys: [...HOME, ...BOTTOM, '.', ','], show: 'Orta ve alt sıra harfleri' },
  { id: 'harfler', group: 'Satırlar', name: 'Tüm harfler', desc: 'Bütün Türkçe harfler, nokta ve virgül.', keys: [...LETTERS, '.', ','], show: 'A–Z, Ç Ğ I İ Ö Ş Ü' },

  { id: 'sol', group: 'Eller', name: 'Sol el', desc: 'Yalnız sol elin tuşları.', keys: LEFT, show: 'F G Ğ I O · U İ E A Ü · J Ö V C Ç' },
  {
    id: 'sag',
    group: 'Eller',
    name: 'Sağ el',
    desc: 'F klavyede tüm sesliler sol eldedir; sağ elin sessizleri A, E, İ ile çalışılır.',
    keys: [...RIGHT, 'a', 'e', 'i', '.', ','],
    focus: RIGHT,
    show: 'D R N H P · T K M L Y Ş · Z S B',
  },

  { id: 'rakam', group: 'Harf dışı tuşlar', name: 'Rakamlar', desc: 'Üst satırdaki rakamlar; kelimelerin arasında sayılar.', keys: [...LETTERS, ...DIGITS], focus: DIGITS, boost: 3, show: '1 2 3 4 5 6 7 8 9 0' },
  { id: 'shift', group: 'Harf dışı tuşlar', name: 'Büyük harf (Shift)', desc: 'Büyük harf için karşı eldeki Shift’e serçe parmakla bas.', keys: [...LETTERS, '.', ',', SHIFT_KEY], focus: [SHIFT_KEY], boost: 2, show: '⇧ Shift' },
  { id: 'caps', group: 'Harf dışı tuşlar', name: 'Caps Lock', desc: 'Tamamı büyük kelimelerde Caps Lock’u aç, kelime bitince kapat.', keys: [...LETTERS, '.', ',', SHIFT_KEY, CAPS_KEY], focus: [CAPS_KEY], boost: 2.5, show: '⇪ Caps Lock' },
  { id: 'enter', group: 'Harf dışı tuşlar', name: 'Enter', desc: 'Satır sonunda sağ serçe parmakla Enter.', keys: [...LETTERS, '.', ',', SHIFT_KEY, ENTER_KEY], focus: [ENTER_KEY], boost: 1.6, show: '↵ Enter' },
  { id: 'noktalama', group: 'Harf dışı tuşlar', name: 'Noktalama', desc: 'Soru, ünlem, kesme, tırnak, parantez, iki nokta.', keys: [...LETTERS, '.', ',', SHIFT_KEY, ...PUNCT], focus: PUNCT, boost: 3, show: '? ! \' - " : ; ( )' },
  { id: 'matematik', group: 'Harf dışı tuşlar', name: 'Sayılar ve işlemler', desc: 'Rakamlar ve + - = * / % sembolleri.', keys: [...LETTERS, ...DIGITS, SHIFT_KEY, ...MATH], focus: [...MATH, ...DIGITS], boost: 3, show: '+ - = * / % ( )' },
  { id: 'ctrl', group: 'Harf dışı tuşlar', name: 'Ctrl kısayolları', desc: 'Kopyala, yapıştır, kes, tümünü seç, kaydet…', keys: [...LETTERS, CTRL_KEY], focus: [CTRL_KEY], boost: 2.5, show: 'Ctrl + C V X A S…' },
  {
    id: 'hepsi',
    group: 'Harf dışı tuşlar',
    name: 'Hepsi bir arada',
    desc: 'Harfler, rakamlar, semboller, Enter, Caps Lock ve Ctrl karışık.',
    keys: [...LETTERS, 'q', 'w', 'x', '.', ',', ...DIGITS, ...new Set([...PUNCT, ...MATH]), SHIFT_KEY, ENTER_KEY, CAPS_KEY, CTRL_KEY],
    boost: 1.5,
    show: 'Tüm klavye',
  },
];

const BY_ID = new Map(LESSONS.map((l) => [l.id, l]));

export function lessonById(id: string | undefined): Lesson | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export const LESSON_ROUND_MS = 120_000;
