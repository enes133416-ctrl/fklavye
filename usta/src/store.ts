/** Kayıt: her kelimede yazılır; site kapansa da aynı ders, adım ve harften devam edilir. */
import { LESSONS, type Pace } from './curriculum';
import type { Snapshot } from './core';

export type Step = 'intro' | 'words' | 'exam' | 'repair';
const STEPS: Step[] = ['intro', 'words', 'exam', 'repair'];

export interface KeyStat {
  n: number;
  acc: number;
  ms: number;
}

export interface Save {
  v: 1;
  /** Sıradaki dersin dizini ve adımı */
  lesson: number;
  step: Step;
  /** Onarım turunda çalışılacak tuşlar */
  repair: string[];
  tries: number;
  passed: Record<string, { acc: number; wpm: number; tries: number; at: number }>;
  keys: Record<string, KeyStat>;
  /** Yarım kalan tur */
  resume: Snapshot | null;
  best: number;
  totalMs: number;
  settings: { sound: boolean; light: boolean; ansi: boolean; pace: Pace };
}

/** Eski siteden ayrı anahtar: iki sitenin ilerlemesi karışmaz */
export const KEY = 'fklavye-usta:v1';

export function newSave(): Save {
  return { v: 1, lesson: 0, step: 'intro', repair: [], tries: 0, passed: {}, keys: {}, resume: null, best: 0, totalMs: 0, settings: { sound: true, light: false, ansi: false, pace: 'normal' } };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);

/** Dışarıdan gelen kaydı doğrulayarak oku; tanınmıyorsa hata verir */
export function parseSave(json: string): Save {
  const o: unknown = JSON.parse(json);
  if (!isObj(o) || o.v !== 1 || typeof o.lesson !== 'number') throw new Error('Bu dosya F Klavye Usta kaydı değil.');
  const s = newSave();
  s.lesson = Math.max(0, Math.min(LESSONS.length - 1, Math.floor(num(o.lesson))));
  if (STEPS.includes(o.step as Step)) s.step = o.step as Step;
  if (Array.isArray(o.repair)) s.repair = o.repair.filter((k): k is string => typeof k === 'string');
  s.tries = num(o.tries);
  s.best = num(o.best);
  s.totalMs = num(o.totalMs);
  if (isObj(o.passed)) for (const [k, p] of Object.entries(o.passed)) if (isObj(p)) s.passed[k] = { acc: num(p.acc), wpm: num(p.wpm), tries: num(p.tries, 1), at: num(p.at) };
  if (isObj(o.keys)) for (const [k, p] of Object.entries(o.keys)) if (isObj(p)) s.keys[k] = { n: num(p.n), acc: num(p.acc), ms: num(p.ms) };
  const r = o.resume;
  if (isObj(r) && typeof r.text === 'string' && Array.isArray(r.recs) && r.recs.length < r.text.length) {
    s.resume = { text: r.text, recs: r.recs.map((x) => (isObj(x) ? { ms: num(x.ms), ok: x.ok === true } : { ms: 0, ok: false })) };
  }
  if (isObj(o.settings)) {
    const t = o.settings;
    s.settings = { sound: t.sound !== false, light: t.light === true, ansi: t.ansi === true, pace: t.pace === 'rahat' || t.pace === 'iddiali' ? t.pace : 'normal' };
  }
  return s;
}

export function load(storage: Pick<Storage, 'getItem' | 'setItem'> | null): Save {
  const raw = storage?.getItem(KEY);
  if (!raw) return newSave();
  try {
    return parseSave(raw);
  } catch {
    // Bozuk kaydı silmeden kenara koy
    storage?.setItem(KEY + ':bozuk', raw);
    return newSave();
  }
}
