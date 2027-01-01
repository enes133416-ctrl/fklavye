import '../../src/styles.css';
import './usta.css';
import { codeToChar } from '../../src/layout/fLayout';
import { rawFromEvent, shouldPreventDefault } from '../../src/layout/input';
import { isShortcutChar, shortcutFrom, shortcutLabel } from '../../src/layout/special';
import { clear, fmtNum, fmtPct, h } from '../../src/ui/dom';
import { Sound } from '../../src/ui/sound';
import { BACKSPACE, CAPS, CTRL_CHARS, ENTER, keyName, LESSONS, openKeys, PACE, TAB, targetWpm, type Pace } from './curriculum';
import { Core, type Result } from './core';
import { advance, grade, learn, mustErase, strength, textFor, weakest, type Advance } from './engine';
import { KEY, load, newSave, parseSave, type Save, type Step } from './store';
import { buildText, newWords } from './textgen';
import { Hints, Line } from './view';

const STEP_NAMES: Record<Step, string> = { intro: 'Tanışma', words: 'Kelimeler', exam: 'Sınav', repair: 'Onarım' };
const IS_MAC = /Mac/.test(navigator.platform);

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
let save: Save = load(storage);
const sound = new Sound();
const root = document.getElementById('app')!;
let storageOk = true;

function persist(): void {
  try {
    if (!storage) throw new Error('localStorage yok');
    storage.setItem(KEY, JSON.stringify(save));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

interface Screen {
  el: HTMLElement;
  key?(e: KeyboardEvent): void;
  capsUp?(): void;
  destroy?(): void;
}
let screen: Screen | null = null;

function show(next: Screen): void {
  screen?.destroy?.();
  screen = next;
  clear(root);
  root.append(next.el);
  next.el.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  window.scrollTo(0, 0);
}

function applySettings(): void {
  document.documentElement.dataset.theme = save.settings.light ? 'light' : 'dark';
  sound.enabled = save.settings.sound;
}

window.addEventListener('keydown', (e) => screen?.key?.(e), { capture: true });
// macOS, Caps Lock kapatılırken yalnız keyup gönderir
window.addEventListener('keyup', (e) => IS_MAC && e.code === 'CapsLock' && screen?.capsUp?.(), { capture: true });

// --------------------------------------------------------------------- Ana ekran

const keycap = (k: string, cls = '') => h('span', { class: 'cap ' + cls }, keyName(k));
const finished = () => LESSONS.every((l) => save.passed[l.id]);

function home(): Screen {
  const i = save.lesson;
  const lesson = LESSONS[i];
  const wpm = targetWpm(lesson, save.settings.pace);
  const started = i > 0 || save.step !== 'intro' || !!save.resume;
  const canSkip = save.step === 'intro' || save.step === 'words';

  const hero = h(
    'section',
    { class: 'u-hero' },
    h('div', { class: 'muted' }, finished() ? 'Tüm dersler tamam. Son hedefle çalışmaya devam edebilirsin.' : started ? 'Kaldığın yer' : 'İlk ders'),
    h('h1', null, `${i + 1}. ${lesson.name}`),
    h('p', { class: 'muted' }, `Adım: ${STEP_NAMES[save.step]}${save.resume ? ` (${save.resume.recs.length}/${save.resume.text.length} tuş yazıldı)` : ''}. Geçmek için: en az ${wpm} DBK (dakikada kelime) hız ve ${fmtPct(lesson.acc)} doğruluk.`),
    lesson.keys.length ? h('div', { class: 'caps' }, 'Yeni tuşlar ', lesson.keys.map((k) => keycap(k))) : null,
    h('div', { class: 'caps' }, 'Yeni kelimeler ', newWords(i).map((w) => h('b', { class: 'new-word' }, w))),
    h(
      'div',
      { class: 'row wrap', style: 'margin-top:18px' },
      h('button', { class: 'btn primary big', 'data-autofocus': '', onclick: () => show(play()) }, started ? 'Devam et' : 'Başla'),
      canSkip
        ? h('button', { class: 'btn', onclick: () => { save.step = 'exam'; save.resume = null; persist(); show(play()); } }, 'Biliyorum, sınava gir')
        : null,
    ),
  );

  const list = h(
    'ol',
    { class: 'u-lessons' },
    LESSONS.map((l, n) => {
      const p = save.passed[l.id];
      const open = !!p;
      const current = n === i && !finished();
      const meta = p ? `${fmtNum(p.wpm)} DBK · ${fmtPct(p.acc)}` : `hedef ${targetWpm(l, save.settings.pace)} DBK · ${fmtPct(l.acc)}`;
      const body = [
        h('span', { class: 'num' }, p ? '✓' : current ? String(n + 1) : '🔒'),
        h('span', { class: 'nm' }, l.name, l.keys.length ? h('small', null, l.keys.map(keyName).join(' ')) : null),
        h('span', { class: 'meta' }, meta),
      ];
      const cls = 'lesson' + (p ? ' ok' : current ? ' now' : ' locked');
      return h('li', null, open ? h('button', { class: cls, title: 'Tekrar çalış', onclick: () => show(play(n)) }, body) : h('div', { class: cls, 'aria-disabled': current ? undefined : 'true' }, body));
    }),
  );

  const known = [...openKeys(i)].filter((k) => save.keys[k]);
  const weak = weakest(save, known, 5);
  const avg = known.length ? known.reduce((a, k) => a + strength(save, k, wpm), 0) / known.length : 0;
  const stats = h(
    'section',
    { class: 'panel' },
    h('h3', null, 'Durumun'),
    h('dl', { class: 'facts' }, fact('Geçilen ders', `${Object.keys(save.passed).length}/${LESSONS.length}`), fact('En iyi hız', save.best ? `${fmtNum(save.best)} DBK` : '–'), fact('Tuş hâkimiyeti', known.length ? fmtPct(avg) : '–'), fact('Yazma süresi', `${Math.round(save.totalMs / 60000)} dk`)),
    weak.length ? h('div', { class: 'caps' }, 'Zayıf tuşlar ', weak.map((k) => keycap(k, 'weak'))) : null,
  );

  const toggle = (label: string, on: boolean, set: (v: boolean) => void) =>
    h('label', { class: 'opt' }, h('input', { type: 'checkbox', checked: on, onchange: (e: Event) => { set((e.target as HTMLInputElement).checked); applySettings(); persist(); } }), label);
  const pace = h(
    'select',
    { onchange: (e: Event) => { save.settings.pace = (e.target as HTMLSelectElement).value as Pace; persist(); show(home()); } },
    (Object.keys(PACE) as Pace[]).map((p) => h('option', { value: p, selected: p === save.settings.pace }, PACE[p].label)),
  );
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => void importFile(file) });
  const settings = h(
    'section',
    { class: 'panel' },
    h('h3', null, 'Ayarlar'),
    h('label', { class: 'opt' }, 'Hız hedefi ', pace),
    toggle('Sesler', save.settings.sound, (v) => (save.settings.sound = v)),
    toggle('Açık tema', save.settings.light, (v) => (save.settings.light = v)),
    toggle('ANSI klavye (sol Shift’in yanında < tuşu yok)', save.settings.ansi, (v) => (save.settings.ansi = v)),
    h(
      'div',
      { class: 'row wrap', style: 'margin-top:10px' },
      h('button', { class: 'btn small', onclick: exportFile }, 'Kaydı indir'),
      h('button', { class: 'btn small', onclick: () => file.click() }, 'Kayıt yükle'),
      h('button', { class: 'btn small danger', onclick: resetAll }, 'Sıfırla'),
      file,
    ),
  );

  return {
    el: h(
      'main',
      { class: 'page' },
      h('header', { class: 'topbar' }, h('div', { class: 'brand' }, h('b', null, 'F'), ' klavye usta'), h('span', { class: 'muted' }, 'Windows’ta Q düzeni açık olsa da çalışır')),
      storageOk ? null : h('p', { class: 'warnbar' }, 'Tarayıcı kaydetmeye izin vermiyor (gizli pencere olabilir). Çıkmadan önce “Kaydı indir”e bas.'),
      h('div', { class: 'home' }, h('div', null, hero, list), h('div', { class: 'side' }, stats, settings)),
    ),
  };
}

const fact = (k: string, v: string) => h('div', null, h('dt', null, k), h('dd', null, v));

function exportFile(): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }));
  h('a', { href: url, download: 'f-klavye-usta.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importFile(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0];
  if (!f) return;
  try {
    save = parseSave(await f.text());
    applySettings();
    persist();
    show(home());
  } catch {
    alert('Bu dosya okunamadı. “Kaydı indir” ile alınan .json dosyasını seç.');
  }
}

function resetAll(): void {
  if (!confirm('Tüm ilerlemen silinecek ve 1. dersten başlayacaksın. Emin misin?')) return;
  const keep = save.settings;
  save = { ...newSave(), settings: keep };
  persist();
  show(home());
}

// ----------------------------------------------------------------- Yazma ekranı

/** practice: geçilmiş bir dersi ilerlemeyi etkilemeden tekrar çalış */
function play(practice?: number): Screen {
  const index = practice ?? save.lesson;
  const lesson = LESSONS[index];
  const step: Step = practice === undefined ? save.step : 'words';
  const wpm = targetWpm(lesson, save.settings.pace);
  const open = openKeys(index);

  const resumed = practice === undefined ? save.resume : null;
  const text =
    resumed?.text ??
    (practice === undefined
      ? textFor(save, step)
      : buildText({ index, focus: lesson.keys.length ? lesson.keys : weakest(save, open, 6), review: weakest(save, open, 4), chars: 150, featured: 1 }));
  const core = new Core(text, practice === undefined ? mustErase(save) : open.has(BACKSPACE), resumed?.recs);
  const line = new Line(text);
  const hints = new Hints(save.settings.ansi, open, step === 'exam');
  hints.mark(lesson.keys);

  let capsOn = false;
  let overlay: { el: HTMLElement; enter: () => void; esc: () => void; at: number } | null = null;

  const msg = h('div', { class: 'msg', 'aria-live': 'polite' });
  const vAcc = h('b');
  const vWpm = h('b');
  const fill = h('i');
  const meterAcc = h('div', { class: 'meter' }, h('span', null, 'Doğruluk'), vAcc, h('small', null, `hedef ${fmtPct(lesson.acc)}`));
  const meterWpm = h('div', { class: 'meter' }, h('span', null, 'Hız (DBK)'), vWpm, h('small', null, `hedef ${wpm}`));
  const stepsBar = h(
    'ol',
    { class: 'steps' },
    (['intro', 'words', 'exam'] as Step[]).filter((s) => s !== 'intro' || lesson.keys.length).map((s) => h('li', { class: s === step || (step === 'repair' && s === 'exam') ? 'cur' : '' }, s === 'exam' && step === 'repair' ? 'Onarım → Sınav' : STEP_NAMES[s])),
  );
  const info: Record<Step, string> = {
    intro: lesson.tip,
    words: `Yeni kelimeler: ${newWords(index).join(', ')}`,
    exam: 'İpuçları gizli. Duraksarsan tuş görünür.',
    repair: save.repair.length ? `Oturmayan tuşlar: ${save.repair.map(keyName).join(' ')}` : 'Hız turu: kısa kelimeler, rahat tempo.',
  };
  const el = h(
    'main',
    { class: 'u-play' },
    h(
      'header',
      { class: 'play-top' },
      h('div', null, h('div', { class: 'play-title' }, `${index + 1}. ${lesson.name}${practice === undefined ? '' : ' (tekrar)'}`), h('div', { class: 'play-sub' }, practice === undefined ? info[step] : lesson.tip)),
      h('div', { class: 'spacer' }),
      practice === undefined ? stepsBar : null,
      h('button', { class: 'btn small', tabindex: '-1', onclick: () => pause() }, 'Durdur (Esc)'),
    ),
    h('div', { class: 'progress' }, fill),
    step === 'intro' && lesson.keys.length ? h('div', { class: 'caps intro-caps' }, 'Yeni tuşlar ', lesson.keys.map((k) => keycap(k))) : null,
    h('div', { class: 'arena u-arena' }, msg, line.el, hints.caption),
    h('div', { class: 'meters' }, meterAcc, meterWpm),
    hints.el,
  );

  function refresh(): void {
    line.update(core.recs, core.wrong !== null);
    const r = core.result();
    vAcc.textContent = r.chars >= 5 ? fmtPct(r.acc) : '–';
    vWpm.textContent = r.chars >= 5 ? fmtNum(r.wpm) : '–';
    meterAcc.classList.toggle('good', r.chars >= 5 && r.acc >= lesson.acc);
    meterWpm.classList.toggle('good', r.chars >= 5 && r.wpm >= wpm);
    fill.style.width = (core.pos / text.length) * 100 + '%';
    const fixCaps = capsOn !== core.capsWanted && core.target !== CAPS && /\p{L}/u.test(core.target) && core.wrong === null;
    hints.next(core.wrong !== null ? BACKSPACE : fixCaps ? CAPS : core.target, capsOn);
    if (core.wrong !== null) msg.textContent = `“${isShortcutChar(core.wrong) ? shortcutLabel(core.wrong) : keyName(core.wrong)}” yazdın. Backspace ile sil.`;
    else if (fixCaps) msg.textContent = capsOn ? 'Caps Lock açık. Kapat ve devam et.' : 'Caps Lock kapalı. Aç ve devam et.';
    else msg.textContent = '';
  }

  function saveRound(): void {
    if (practice !== undefined || core.done) return;
    save.resume = core.pos ? core.snapshot() : save.resume;
    persist();
  }

  function press(ch: string, now: number): void {
    const before = core.pos;
    const res = core.input(ch, now, capsOn);
    if (res === 'error') {
      sound.error();
      line.shake(before);
    } else if (res === 'ok' && text[before] === ' ') {
      sound.word();
      saveRound();
    }
    refresh();
    if (core.done) finish();
  }

  function finish(): void {
    const r = core.result();
    if (practice !== undefined) {
      learn(save, r);
      save.totalMs += r.ms;
      const g = grade(r, [], lesson.acc, wpm);
      const p = save.passed[lesson.id];
      const better = g.passed && p && r.wpm > p.wpm;
      if (better) Object.assign(p, { wpm: r.wpm, acc: r.acc });
      persist();
      openOverlay(better ? 'Yeni rekor!' : 'Tekrar bitti', resultList(r, null, lesson.acc, wpm), 'Bir tur daha', () => show(play(practice)));
      return;
    }
    const wasDone = finished();
    const a = advance(save, r);
    persist();
    if (a.lessonDone) sound.win();
    else sound.soft();
    const title = a.lessonDone ? (wasDone ? 'Hedefi yine tutturdun' : finished() ? 'Tüm dersleri bitirdin! 🏆' : `${index + 1}. ders geçildi 🎉`) : nextTitle(step, a);
    openOverlay(title, resultList(r, a, lesson.acc, wpm), a.lessonDone && !finished() ? `Sıradaki: ${LESSONS[save.lesson].name}` : `Devam: ${STEP_NAMES[a.next]}`, () => show(play()));
  }

  function openOverlay(title: string, body: HTMLElement, button: string, go: () => void): void {
    const leave = () => show(home());
    const box = h('div', { class: 'overlay', role: 'dialog', 'aria-label': title }, h('div', { class: 'box' }, h('h2', null, title), body, h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn primary', onclick: go }, button, ' (Enter)'), h('button', { class: 'btn', onclick: leave }, 'Ana ekran (Esc)'))));
    hints.destroy();
    overlay = { el: box, enter: go, esc: leave, at: performance.now() };
    el.append(box);
  }

  function pause(): void {
    if (overlay) return;
    core.pause();
    saveRound();
    openOverlay('Duraklatıldı', h('p', { class: 'muted' }, practice === undefined ? 'Yerin kaydedildi. İstediğin zaman buradan devam edersin.' : 'Tekrar turu ilerlemeni değiştirmez.'), 'Devam et', () => {
      overlay?.el.remove();
      overlay = null;
      refresh();
    });
  }

  const onHide = () => {
    core.pause();
    saveRound();
  };
  const onVisibility = () => document.hidden && onHide();
  const onResize = () => line.update(core.recs, core.wrong !== null);
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize);
  requestAnimationFrame(refresh);

  return {
    el,
    key(e) {
      const now = e.timeStamp || performance.now();
      if (overlay) {
        if (e.key === 'Escape') overlay.esc();
        // Son harfleri yazarken yanlışlıkla geçmesin
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          if (!e.repeat && performance.now() - overlay.at > 400) overlay.enter();
        }
        return;
      }
      const raw = rawFromEvent(e);
      if (raw.code === 'Escape') return pause();
      if (raw.code === 'CapsLock') {
        if (!e.repeat) capsPress(now);
        return;
      }
      capsOn = raw.capsLock;
      if (raw.ctrlKey && !raw.altKey && !raw.metaKey) {
        // Yalnız kısayol istendiğinde araya gir; diğer zamanlarda tarayıcıya bırak
        if (!CTRL_CHARS.includes(core.target) || core.wrong !== null) return;
        const sc = shortcutFrom(raw.code, raw.key, 'virtual');
        if (!sc) return;
        e.preventDefault();
        if (!e.repeat) press(sc, now);
        return;
      }
      const special = raw.code === 'Tab' ? TAB : raw.code === 'Backspace' ? BACKSPACE : raw.code === 'Enter' || raw.code === 'NumpadEnter' ? ENTER : null;
      if (special || shouldPreventDefault(raw)) e.preventDefault();
      if (e.repeat || raw.altKey || raw.metaKey) return;
      if (special && special !== BACKSPACE && !open.has(special)) return;
      const ch = special ?? codeToChar(raw.code, raw.shiftKey, raw.capsLock);
      if (ch) press(ch, now);
    },
    capsUp() {
      if (!overlay) capsPress(performance.now());
    },
    destroy() {
      hints.destroy();
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    },
  };

  function capsPress(now: number): void {
    // Tuş basılırken bildirilen durum işletim sistemine göre değişir; bir sonraki harfte kesinleşir
    capsOn = core.target === CAPS ? !core.capsWanted : !capsOn;
    press(CAPS, now);
  }
}

function nextTitle(step: Step, a: Advance): string {
  if (a.next === 'exam') return 'Sınava hazırsın';
  if (step === 'exam') return 'Az kaldı, önce eksikleri kapatalım';
  if (a.next === step) return 'Bir tur daha yapalım';
  return 'Güzel, devam';
}

function resultList(r: Result, a: Advance | null, minAcc: number, minWpm: number): HTMLElement {
  const row = (ok: boolean, label: string, val: string, target: string) => h('li', { class: ok ? 'ok' : 'no' }, h('span', null, ok ? '✓' : '✗'), h('span', null, label), h('b', null, val), h('small', null, target));
  const rows = [row(r.acc >= minAcc, 'Doğruluk', fmtPct(r.acc, 1), `hedef ${fmtPct(minAcc)}`), row(r.wpm >= minWpm, 'Hız', `${fmtNum(r.wpm, 1)} DBK`, `hedef ${minWpm}`)];
  const weak = a?.grade.weak ?? [];
  const names = (f: (w: (typeof weak)[number]) => boolean) => weak.filter(f).map((w) => keyName(w.key)).join(' ');
  if (a) rows.push(row(!weak.length, 'Yeni tuşlar', weak.length ? `${weak.length} tuş oturmadı` : 'Hepsi tamam', ''));
  const miss = names((w) => !w.accOk);
  const slow = names((w) => w.accOk && !w.speedOk);
  return h('div', null, h('ul', { class: 'checks' }, rows), miss ? h('p', { class: 'muted' }, `Daha çok çalışılacak: ${miss}`) : null, slow ? h('p', { class: 'muted' }, `Yavaş kalan: ${slow}`) : null);
}

applySettings();
persist();
show(home());
