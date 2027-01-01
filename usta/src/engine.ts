/**
 * Öğrenme akışı: Tanışma → Kelimeler → Sınav. Sınav geçilemezse eksik tuşlara
 * özel Onarım turu gelir ve sınav yinelenir; hedefe ulaşılmadan ders geçilmez.
 */
import { median } from '../../src/engine/stats';
import { BACKSPACE, CTRL, LESSONS, openKeys, targetWpm } from './curriculum';
import type { KeyResult, Result } from './core';
import type { Save, Step } from './store';
import { buildText, introText } from './textgen';

/** Yeni tuşta aranan en düşük doğruluk ve ortalamaya göre en fazla yavaşlık */
export const KEY_ACC = 0.85;
export const KEY_SLOW = 2;

export interface KeyCheck {
  key: string;
  acc: number;
  accOk: boolean;
  speedOk: boolean;
}

export interface Grade {
  passed: boolean;
  accOk: boolean;
  wpmOk: boolean;
  /** Henüz oturmamış yeni tuşlar */
  weak: KeyCheck[];
}

export function grade(r: Result, newKeys: readonly string[], minAcc: number, minWpm: number): Grade {
  const perChar = 60000 / (minWpm * 5);
  const weak: KeyCheck[] = [];
  for (const key of newKeys) {
    const s: KeyResult = r.keys[key] ?? { n: 0, ok: 0, ms: [] };
    const acc = s.n ? s.ok / s.n : 0;
    // Ctrl iki tuşluk bir harekettir
    const limit = perChar * KEY_SLOW * (key === CTRL ? 2 : 1);
    const accOk = s.n >= 3 && (acc >= KEY_ACC || (s.n < 7 && s.n - s.ok <= 1));
    const speedOk = s.ms.length > 0 && median(s.ms) <= limit;
    if (!accOk || !speedOk) weak.push({ key, acc, accOk, speedOk });
  }
  const accOk = r.acc >= minAcc;
  const wpmOk = r.wpm >= minWpm;
  return { passed: accOk && wpmOk && !weak.length, accOk, wpmOk, weak };
}

/** Kalıcı tuş istatistiğine turu işle */
export function learn(save: Save, r: Result): void {
  for (const [k, s] of Object.entries(r.keys)) {
    const a = s.ok / s.n;
    const ms = s.ms.length ? median(s.ms) : 0;
    const old = save.keys[k];
    if (!old) save.keys[k] = { n: s.n, acc: a, ms };
    else {
      const w = Math.min(0.6, s.n / 20);
      old.n += s.n;
      old.acc += (a - old.acc) * w;
      if (ms) old.ms = old.ms ? old.ms + (ms - old.ms) * w : ms;
    }
  }
}

/** 0..1: tuşun ne kadar oturduğu (doğruluk ve hız) */
export function strength(save: Save, key: string, wpm: number): number {
  const s = save.keys[key];
  if (!s || !s.n) return 0;
  const acc = Math.max(0, Math.min(1, (s.acc - 0.7) / 0.27));
  const speed = s.ms ? Math.min(1, (60000 / (wpm * 5) * (key === CTRL ? 2 : 1)) / s.ms) : 0;
  return (0.6 * acc + 0.4 * speed) * Math.min(1, s.n / 8);
}

/** En zayıf tuşlar */
export function weakest(save: Save, keys: Iterable<string>, count: number): string[] {
  const wpm = targetWpm(LESSONS[save.lesson], save.settings.pace);
  return [...keys]
    .map((k) => ({ k, s: strength(save, k, wpm) }))
    .filter((x) => x.s < 0.95)
    .sort((a, b) => a.s - b.s)
    .slice(0, count)
    .map((x) => x.k);
}

export function textFor(save: Save, step: Step): string {
  const index = save.lesson;
  const lesson = LESSONS[index];
  const old = index > 0 ? openKeys(index - 1) : new Set<string>();
  const review = weakest(save, old, 4);
  const focus = lesson.keys.length ? lesson.keys : weakest(save, old, 6);
  switch (step) {
    case 'intro':
      return introText(index);
    case 'words':
      return buildText({ index, focus, review, chars: 110, featured: 2, maxLen: 6 });
    case 'repair':
      return buildText({ index, focus: save.repair.length ? save.repair : focus, review, chars: 90, featured: 1, maxLen: 6, share: save.repair.length ? 0.85 : 0.4 });
    case 'exam':
      // Her yeni tuş ölçülebilecek kadar sorulur
      return buildText({ index, focus, review, chars: 150, featured: 1, share: lesson.keys.length ? 0.6 : 0.35, atLeast: lesson.keys.length ? 4 : 0 });
  }
}

export interface Advance {
  grade: Grade;
  /** Ders bu turla tamamlandı */
  lessonDone: boolean;
  next: Step;
}

/** Tur sonucunu işle, kaydı ilerlet */
export function advance(save: Save, r: Result, now = Date.now()): Advance {
  const lesson = LESSONS[save.lesson];
  const wpm = targetWpm(lesson, save.settings.pace);
  const g = grade(r, lesson.keys, lesson.acc, wpm);
  const step = save.step;
  learn(save, r);
  save.totalMs += r.ms;
  save.resume = null;
  save.best = Math.max(save.best, r.acc >= 0.9 && r.chars >= 80 ? r.wpm : 0);

  // Hızlı öğrenen beklemesin: kelime/onarım turu sınav ölçütünü tutturursa ders geçilir
  const counts = step !== 'intro' && r.chars >= 80;
  if (counts && g.passed) {
    save.passed[lesson.id] = { acc: r.acc, wpm: r.wpm, tries: save.tries + 1, at: now };
    save.repair = [];
    save.tries = 0;
    if (save.lesson < LESSONS.length - 1) save.lesson++;
    save.step = LESSONS[save.lesson].keys.length ? 'intro' : 'exam';
    return { grade: g, lessonDone: true, next: save.step };
  }

  if (step === 'intro') save.step = r.acc >= 0.8 ? 'words' : 'intro';
  else if (step === 'words') save.step = r.acc >= 0.85 ? 'exam' : 'words';
  else if (step === 'exam') {
    save.tries++;
    save.repair = g.weak.map((w) => w.key);
    if (!save.repair.length && !g.accOk) {
      // Genel doğruluk düşükse bu sınavda en çok şaşılan tuşlar
      save.repair = Object.entries(r.keys)
        .filter(([k, s]) => k !== ' ' && s.ok < s.n)
        .sort((a, b) => b[1].n - b[1].ok - (a[1].n - a[1].ok))
        .slice(0, 4)
        .map(([k]) => k);
    }
    save.step = 'repair';
  } else {
    // Onarım: çalışılan tuşlar düzelene kadar yinele
    const bad = save.repair.filter((k) => {
      const s = r.keys[k];
      return s && s.ok / s.n < 0.8;
    });
    save.repair = bad;
    save.step = bad.length ? 'repair' : 'exam';
  }
  return { grade: g, lessonDone: false, next: save.step };
}

/** Backspace öğrenildikten sonra yanlışlar silinerek düzeltilir */
export function mustErase(save: Save): boolean {
  const i = LESSONS.findIndex((l) => l.keys.includes(BACKSPACE));
  return save.lesson > i || (save.lesson === i && save.step !== 'intro');
}
