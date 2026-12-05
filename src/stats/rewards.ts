/** XP, seviye, günlük seri, rozetler ve günlük görevler */
import type { App } from '../app';
import { hashString, mulberry32, shuffle } from '../engine/rng';
import { LETTERS } from '../layout/fLayout';
import { keyMastery, keyWeakness, topGhostKeys } from '../games/hints';
import type { RoundOutcome } from '../games/types';
import { dayKey, type QuestState, type SaveData } from './profile';
import { keyLabel } from '../ui/dom';

export function levelFromXp(xp: number): number {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return l;
}

/** Seviyeye ulaşmak için gereken toplam XP: 0, 100, 300, 600, 1000… */
export function xpForLevel(l: number): number {
  return 50 * l * (l - 1);
}

export interface Badge {
  id: string;
  icon: string;
  name: string;
  desc: string;
}

export const BADGES: Badge[] = [
  { id: 'first', icon: '🌱', name: 'İlk Adım', desc: 'İlk turunu tamamla' },
  { id: 'session1', icon: '🏁', name: 'İlk Seans', desc: 'Bir mikro seansı bitir' },
  { id: 'words100', icon: '📝', name: 'İlk 100 kelime', desc: 'Toplam 100 kelime yaz' },
  { id: 'words1000', icon: '📚', name: '1000 kelime', desc: 'Toplam 1000 kelime yaz' },
  { id: 'perfect', icon: '💎', name: 'Kusursuz Tur', desc: 'En az 50 karakterlik turu hatasız bitir' },
  { id: 'noghost', icon: '🕊️', name: 'Hayaletsiz Gün', desc: 'Bir günde 300+ vuruş, hiç Q hayaleti yok' },
  { id: 'hunter', icon: '👻', name: 'Hayalet Avcısı', desc: 'Hayalet Avı’nı 5 kez bitir' },
  { id: 'streak3', icon: '🔥', name: '3 Günlük Seri', desc: '3 gün üst üste çalış' },
  { id: 'streak7', icon: '🔥', name: 'Haftalık Seri', desc: '7 gün üst üste çalış' },
  { id: 'streak30', icon: '🌋', name: 'Aylık Seri', desc: '30 gün üst üste çalış' },
  { id: 'boss1', icon: '⚔️', name: 'Boss Avcısı', desc: 'Bir Boss Savaşı kazan' },
  { id: 'rain30', icon: '🌧️', name: 'Yağmur Durdurucu', desc: 'Kelime Yağmuru’nda 30 kelime yakala' },
  { id: 'rhythm95', icon: '🥁', name: 'Ritim Ustası', desc: 'Ritim modunda %95 isabet' },
  { id: 'racewin', icon: '🏆', name: 'Kendini Geçtin', desc: 'Hayalet Yarışı’nda rekor kır' },
  { id: 'zen10', icon: '🧘', name: 'Akışta', desc: 'Toplam 10 dakika Akış Modu' },
  { id: 'sh', icon: '🏅', name: 'Ş Ustası', desc: 'Ş tuşunda yüksek ustalık' },
  { id: 'gg', icon: '🎯', name: 'Ğ Ustası', desc: 'Ğ tuşunda yüksek ustalık' },
  { id: 'allLetters', icon: '🔓', name: 'Tüm Harfler', desc: 'Bütün Türkçe harfleri aç' },
  { id: 'wpm25', icon: '🚲', name: '25 DBK', desc: '%93+ doğrulukla 25 DBK' },
  { id: 'wpm40', icon: '🚀', name: '40 DBK', desc: '%93+ doğrulukla 40 DBK' },
];

export interface RewardResult {
  xp: number;
  levelUp: number | null;
  badges: Badge[];
  quests: QuestState[];
  streakUp: boolean;
}

// ---------------------------------------------------------------------------
// Günlük görevler
// ---------------------------------------------------------------------------

export function ensureQuests(app: App): QuestState[] {
  const p = app.data.progress;
  const today = dayKey();
  if (p.quests.day === today && p.quests.items.length) return p.quests.items;
  const rng = mulberry32(hashString(today));
  const open = p.open.filter((k) => LETTERS.includes(k));
  const weak = keyWeakness(app);
  const weakest = [...open].sort((a, b) => weak(b) - weak(a))[0] ?? 'a';
  const ghosts = topGhostKeys(app, 1);
  const pool: QuestState[] = [
    q('hunt', 'Hayalet Avı’nı 1 kez bitir', 'hunt', 1, 40),
    q('zen', '5 dk Akış Modu', 'zenMs', 300_000, 40),
    q('rain', 'Kelime Yağmuru’nda 20 kelime yakala', 'rainWords', 20, 40),
    q('rhythm', 'Ritim modunda %90 isabetle bir tur', 'rhythm90', 1, 40),
    q('race', 'Hayalet Yarışı’nı bir kez koş', 'race', 1, 30),
    q('words', 'Bugün 150 kelime yaz', 'words', 150, 50),
    q('story', '3 atasözü / cümle yaz', 'storyLines', 3, 30),
    q('session', 'Bir mikro seansı tamamla', 'session', 1, 60),
  ];
  const picks = shuffle(rng, pool.filter((x) => (ghosts.length ? true : x.id !== 'hunt')));
  const items: QuestState[] = [
    q('keyacc', `${keyLabel(weakest)} tuşunda %95 doğruluk (25 basış)`, 'keyAcc', 25, 50, weakest),
    ...picks.slice(0, 2),
  ];
  p.quests = { day: today, items };
  p.counters.questKeyN = 0;
  p.counters.questKeyOk = 0;
  return items;
}

function q(id: string, title: string, kind: string, target: number, xp: number, param?: string): QuestState {
  return { id, title, kind, target, progress: 0, done: false, xp, param };
}

function advanceQuests(app: App, kind: string, amount: number, setTo?: number): QuestState[] {
  const done: QuestState[] = [];
  for (const it of ensureQuests(app)) {
    if (it.done || it.kind !== kind) continue;
    it.progress = setTo !== undefined ? Math.max(it.progress, setTo) : it.progress + amount;
    if (it.progress >= it.target) {
      it.progress = it.target;
      it.done = true;
      done.push(it);
    }
  }
  return done;
}

// ---------------------------------------------------------------------------

function updateStreak(d: SaveData): boolean {
  const s = d.progress.streak;
  const today = dayKey();
  if (s.lastDay === today) return false;
  const y = dayKey(Date.now() - 86_400_000);
  s.count = s.lastDay === y ? s.count + 1 : 1;
  s.lastDay = today;
  s.best = Math.max(s.best, s.count);
  return true;
}

export function grantBadge(app: App, id: string, out: Badge[]): void {
  const p = app.data.progress;
  if (p.badges[id]) return;
  const b = BADGES.find((x) => x.id === id);
  if (!b) return;
  p.badges[id] = Date.now();
  p.xp += 50;
  out.push(b);
}

export function applyRewards(app: App, o: RoundOutcome): RewardResult {
  const d = app.data;
  const p = d.progress;
  const c = p.counters;
  const r = o.result;
  const levelBefore = levelFromXp(p.xp);
  const badges: Badge[] = [];
  const quests: QuestState[] = [];
  let streakUp = false;
  const mode = o.spec.mode;

  let xp = 0;
  if (r.chars > 0 && !o.aborted) {
    xp += Math.round(r.correctFirst * (r.accuracy >= 0.95 ? 1.2 : 1));
    xp += 10 + (o.success ? 10 : 0);
  } else if (r.chars > 0) xp += Math.round(r.correctFirst * 0.5);
  p.xp += xp;

  if (r.chars >= 30) streakUp = updateStreak(d);
  c.rounds = (c.rounds ?? 0) + 1;
  d.stats.totals.words += r.words;

  // Görevler
  quests.push(...advanceQuests(app, 'words', r.words));
  const qk = ensureQuests(app).find((x) => x.kind === 'keyAcc' && !x.done);
  if (qk?.param) {
    const ra = o.roundAcc.get(qk.param);
    if (ra) {
      c.questKeyN = (c.questKeyN ?? 0) + ra.n;
      c.questKeyOk = (c.questKeyOk ?? 0) + ra.ok;
      const acc = c.questKeyOk / c.questKeyN;
      qk.progress = Math.min(qk.target, acc >= 0.95 ? c.questKeyN : Math.min(c.questKeyN, qk.target - 1));
      if (c.questKeyN >= qk.target && acc >= 0.95) {
        qk.progress = qk.target;
        qk.done = true;
        quests.push(qk);
      }
    }
  }
  if (!o.aborted) {
    if (mode === 'hunt') {
      quests.push(...advanceQuests(app, 'hunt', 1));
      c.huntRounds = (c.huntRounds ?? 0) + 1;
    }
    if (mode === 'race') quests.push(...advanceQuests(app, 'race', 1));
    if (mode === 'rhythm' && r.accuracy >= 0.9) quests.push(...advanceQuests(app, 'rhythm90', 1));
  }
  if (mode === 'zen') {
    quests.push(...advanceQuests(app, 'zenMs', r.durationMs));
    c.zenMs = (c.zenMs ?? 0) + r.durationMs;
  }
  if (mode === 'rain') quests.push(...advanceQuests(app, 'rainWords', Number(o.extra.caught ?? 0)));
  if (mode === 'story') quests.push(...advanceQuests(app, 'storyLines', Number(o.extra.lines ?? 0)));
  for (const qq of quests) p.xp += qq.xp;

  // Rozetler
  grantBadge(app, 'first', badges);
  if (d.stats.totals.words >= 100) grantBadge(app, 'words100', badges);
  if (d.stats.totals.words >= 1000) grantBadge(app, 'words1000', badges);
  if (r.chars >= 50 && r.errors === 0 && !o.aborted) grantBadge(app, 'perfect', badges);
  const today = d.history.days[dayKey()];
  if (today && today.keys >= 300 && today.ghosts === 0) grantBadge(app, 'noghost', badges);
  if ((c.huntRounds ?? 0) >= 5) grantBadge(app, 'hunter', badges);
  if (p.streak.count >= 3) grantBadge(app, 'streak3', badges);
  if (p.streak.count >= 7) grantBadge(app, 'streak7', badges);
  if (p.streak.count >= 30) grantBadge(app, 'streak30', badges);
  if (mode === 'boss' && o.success && !o.aborted) grantBadge(app, 'boss1', badges);
  if (mode === 'rain' && Number(o.extra.caught ?? 0) >= 30) grantBadge(app, 'rain30', badges);
  if (mode === 'rhythm' && r.accuracy >= 0.95 && r.chars >= 40) grantBadge(app, 'rhythm95', badges);
  if (mode === 'race' && o.extra.beatBest) grantBadge(app, 'racewin', badges);
  if ((c.zenMs ?? 0) >= 600_000) grantBadge(app, 'zen10', badges);
  if (keyMastery(app, 'ş') >= 0.85) grantBadge(app, 'sh', badges);
  if (keyMastery(app, 'ğ') >= 0.85) grantBadge(app, 'gg', badges);
  if (LETTERS.filter((l) => !'qwx'.includes(l)).every((l) => p.open.includes(l))) grantBadge(app, 'allLetters', badges);
  if (r.accuracy >= 0.93 && r.chars >= 60 && r.wpm >= 25) grantBadge(app, 'wpm25', badges);
  if (r.accuracy >= 0.93 && r.chars >= 60 && r.wpm >= 40) grantBadge(app, 'wpm40', badges);

  const levelAfter = levelFromXp(p.xp);
  return { xp, levelUp: levelAfter > levelBefore ? levelAfter : null, badges, quests, streakUp };
}

/** Seans tamamlanınca */
export function applySessionRewards(app: App): RewardResult {
  const p = app.data.progress;
  const before = levelFromXp(p.xp);
  const badges: Badge[] = [];
  p.counters.sessions = (p.counters.sessions ?? 0) + 1;
  grantBadge(app, 'session1', badges);
  const quests = advanceQuests(app, 'session', 1);
  let xp = 30;
  for (const qq of quests) xp += qq.xp;
  p.xp += xp;
  const after = levelFromXp(p.xp);
  return { xp, levelUp: after > before ? after : null, badges, quests, streakUp: false };
}
