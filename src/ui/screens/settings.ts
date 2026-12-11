/** Ayarlar: her şey klavyeyle (ok tuşları + Enter) değiştirilebilir */
import type { App, Screen } from '../../app';
import { h } from '../dom';
import { GAME_NAMES, dayKey, type Settings } from '../../stats/profile';
import { ACCENTS, ACCENT_NAMES } from '../../games/boss';
import { allLettersOpen, customLines } from '../../games/story';

type Opt<T> = { v: T; label: string };

export function settingsScreen(app: App): Screen {
  const host = h('div', { class: 'page' });
  let resetArmed = false;

  const save = (focusKey?: string) => {
    app.applySettings();
    app.store.saveNow();
    render(focusKey);
  };

  function seg<T>(key: string, opts: Opt<T>[], get: () => T, set: (v: T) => void): HTMLElement {
    return h(
      'div',
      { class: 'seg' },
      ...opts.map((o, i) =>
        h(
          'button',
          {
            class: get() === o.v ? 'on' : '',
            'data-nav': '',
            'data-key': `${key}:${i}`,
            onclick: () => {
              set(o.v);
              save(`${key}:${i}`);
            },
          },
          o.label,
        ),
      ),
    );
  }

  function stepper(key: string, get: () => number, set: (v: number) => void, step: number, min: number, max: number, fmt: (v: number) => string): HTMLElement {
    const btn = (d: number, lbl: string) =>
      h('button', { class: 'btn small', 'data-nav': '', 'data-key': `${key}:${lbl}`, onclick: () => { set(Math.max(min, Math.min(max, Math.round((get() + d) * 100) / 100))); save(`${key}:${lbl}`); } }, lbl);
    return h('div', { class: 'row', style: 'gap:6px' }, btn(-step, '−'), h('span', { class: 'mono', style: 'min-width:64px;text-align:center' }, fmt(get())), btn(step, '+'));
  }

  const onOff = (key: string, get: () => boolean, set: (v: boolean) => void) =>
    seg(key, [{ v: true, label: 'Açık' }, { v: false, label: 'Kapalı' }], get, set);

  const field = (label: string, hint: string | null, control: HTMLElement) => h('div', { class: 'field' }, h('label', null, label, hint ? h('span', { class: 'hint' }, hint) : null), control);

  function render(focusKey?: string): void {
    const s = app.data.settings;
    const p = app.data.progress;
    host.textContent = '';
    const S = <K extends keyof Settings>(k: K) => ({ get: () => s[k], set: (v: Settings[K]) => (s[k] = v) });

    const wins = Object.keys(p.bossWins).length;
    const accents: Opt<string>[] = [{ v: 'default', label: ACCENT_NAMES.default }, ...ACCENTS.slice(0, wins).map((a) => ({ v: a, label: ACCENT_NAMES[a] }))];

    const look = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Görünüm'),
      field('Tema', 'Koyu tema göz yormaz; açık tema aydınlık ortam için.', seg('theme', [{ v: 'dark', label: 'Koyu' }, { v: 'light', label: 'Açık' }], S('theme').get, S('theme').set)),
      field('Parmak renk paleti', 'Renk körü dostu palet (Okabe–Ito) ayırt edilmesi kolay renkler kullanır.', seg('palette', [{ v: 'normal', label: 'Standart' }, { v: 'colorblind', label: 'Renk körü dostu' }], S('palette').get, S('palette').set)),
      field('Vurgu rengi', wins < ACCENTS.length ? 'Boss yendikçe yeni renkler açılır.' : null, seg('accent', accents, () => p.accent, (v) => (p.accent = v))),
      field('Yazı boyutu', null, stepper('font', S('fontScale').get, S('fontScale').set, 0.1, 0.7, 1.5, (v) => `%${Math.round(v * 100)}`)),
    );

    const sound = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Ses'),
      field('Sesler', 'Doğru kelimede hafif tık, metronom vb.', onOff('sound', S('sound').get, S('sound').set)),
      field('Her tuşta tık sesi', null, onOff('keysnd', S('keySounds').get, S('keySounds').set)),
      field('Ses seviyesi', null, stepper('vol', S('volume').get, S('volume').set, 0.1, 0, 1, (v) => `%${Math.round(v * 100)}`)),
    );

    const typing = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Yazma'),
      field(
        'Giriş modu',
        `Önerilen: Otomatik. Sanal F, Windows düzeni ne olursa olsun fiziksel tuşları F’ye çevirir. Gerçek F yalnız Windows’ta “Türkçe F” algılanınca devreye girer; Q açıksa kendiliğinden Sanal F kullanılır. Şu an: ${app.inputModeLabel()}`,
        seg('input', [{ v: 'auto', label: 'Otomatik' }, { v: 'virtual', label: 'Sanal F' }, { v: 'real', label: 'Gerçek F' }], S('inputMode').get, S('inputMode').set),
      ),
      field('Hata modu', 'Başlangıçta “hatada dur” önerilir: yanlış tuşta ilerleme olmaz.', seg('err', [{ v: 'stop', label: 'Hatada dur' }, { v: 'fluent', label: 'Akıcı' }], S('errorMode').get, S('errorMode').set)),
      field('Ekran klavyesi ipuçları', 'Otomatik: ustalık arttıkça önce renkler solar, sonra harfler gizlenir, sonunda klavye saklanır.', seg('hint', [{ v: 'auto', label: 'Otomatik' }, { v: 'full', label: 'Hep tam' }, { v: 'minimal', label: 'Az' }], S('hintMode').get, S('hintMode').set)),
      field('Hedef hız', 'Ustalık puanı ve tuş açılması bu hıza göre hesaplanır (hedefin %70’i yeterli).', stepper('wpm', S('targetWpm').get, S('targetWpm').set, 5, 10, 80, (v) => `${v} DBK`)),
      field('Tuşları otomatik aç', 'Kapalıysa yeni tuşları yol haritasından elle açarsın.', onOff('auto', S('autoUnlock').get, S('autoUnlock').set)),
      field('Ergonomi ipuçları', null, onOff('ergo', S('ergoTips').get, S('ergoTips').set)),
    );

    const sess = s.session;
    const sesStep = (key: keyof typeof sess, label: string, min: number, max: number) =>
      field(label, null, stepper('ses-' + key, () => sess[key] / 60, (v) => (sess[key] = Math.round(v * 60)), 0.5, min, max, (v) => `${v} dk`));
    const session = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Seans'),
      h('p', { class: 'muted', style: 'font-size:13.5px' }, 'Önerilen toplam 8–12 dakika. Günde 2–3 kısa seans, tek uzun seanstan iyidir: öğrenme dinlenirken pekişir ve yorgunluk hatayı artırmaz.'),
      sesStep('warmup', 'Isınma', 0, 3),
      sesStep('main', 'Ana blok', 1, 8),
      sesStep('game', 'Oyun', 0, 6),
      sesStep('closing', 'Kapanış', 0.5, 2),
      h('h3', { style: 'margin-top:12px' }, 'Seansta dönüşümlü oyunlar'),
      ...(Object.keys(s.games) as Array<keyof Settings['games']>).map((g) => field(GAME_NAMES[g], null, onOff('game-' + g, () => s.games[g], (v) => (s.games[g] = v)))),
    );

    const textarea = h('textarea', { class: 'custom', placeholder: 'Şarkı sözü, makale, şiir… buraya yapıştır.' }) as HTMLTextAreaElement;
    textarea.value = s.customText;
    textarea.addEventListener('input', () => {
      s.customText = textarea.value;
      app.store.dirty();
    });
    const custom = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Kendi metnin'),
      h('p', { class: 'muted', style: 'font-size:13.5px' }, allLettersOpen(p.open) ? 'Tüm harfler açık! Buraya yapıştırdığın metin Hikâye/Cümle modunda kullanılır.' : 'Tüm harfler açılınca Hikâye/Cümle modunda kendi metnini (şarkı sözü, makale…) yazabilirsin. Şimdiden yapıştırabilirsin.'),
      textarea,
      h('p', { class: 'faint', style: 'font-size:12.5px' }, s.customText ? `${customLines(s.customText).length} satır hazır.` : ''),
    );

    const fileIn = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none' }) as HTMLInputElement;
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files?.[0];
      if (!f) return;
      try {
        app.store.importJson(await f.text());
        app.applySettings();
        app.toast('✅ Veriler içe aktarıldı.', 'good');
        render();
      } catch (e) {
        app.toast('İçe aktarılamadı: ' + (e as Error).message);
      }
    });
    const exportData = () => {
      const blob = new Blob([app.store.exportJson()], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `fklavye-yedek-${dayKey()}.json` });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      app.toast('💾 Yedek indirildi.', 'good');
    };
    const data = h(
      'div',
      { class: 'panel' },
      h('h2', null, 'Klavye ve veriler'),
      field('Fiziksel klavye', 'ANSI klavyelerde “<” tuşu yoktur.', seg('kbtype', [{ v: 'iso', label: 'ISO (Türkçe)' }, { v: 'ansi', label: 'ANSI' }], S('keyboardType').get, S('keyboardType').set)),
      field('Kalibrasyon', null, h('button', { class: 'btn small', 'data-nav': '', onclick: () => app.go('calibrate') }, 'Yeniden kalibre et')),
      field('Yedekle', 'Tüm ilerleme, istatistik ve ayarlar tek bir JSON dosyasında.', h('div', { class: 'row', style: 'gap:6px' }, h('button', { class: 'btn small', 'data-nav': '', onclick: exportData }, 'Dışa aktar'), h('button', { class: 'btn small', 'data-nav': '', onclick: () => fileIn.click() }, 'İçe aktar'), fileIn)),
      field(
        'İlerlemeyi sıfırla',
        'Ayarlar korunur; istatistik ve ilerleme silinir.',
        h(
          'button',
          {
            class: 'btn small danger',
            'data-nav': '',
            'data-key': 'reset',
            onclick: () => {
              if (!resetArmed) {
                resetArmed = true;
                render('reset');
                return;
              }
              app.store.reset();
              resetArmed = false;
              app.applySettings();
              app.toast('İlerleme sıfırlandı.');
              render();
            },
          },
          resetArmed ? 'Emin misin? Tekrar bas' : 'Sıfırla',
        ),
      ),
    );

    host.append(
      h('div', { class: 'topbar' }, h('button', { class: 'btn', 'data-nav': '', 'data-key': 'back', onclick: () => app.go('home') }, '← Geri (Esc)'), h('h1', { style: 'margin:0' }, 'Ayarlar'), h('div', { class: 'grow' }), h('button', { class: 'btn', 'data-nav': '', onclick: () => app.go('guide') }, '🪟 Windows’a F klavye ekleme rehberi')),
      h('div', { class: 'settings' }, h('div', { class: 'grid' }, look, typing, data), h('div', { class: 'grid' }, sound, session, custom)),
    );
    const f = host.querySelector<HTMLElement>(`[data-key="${focusKey ?? 'back'}"]`);
    f?.focus({ preventScroll: Boolean(focusKey) });
  }

  render();
  return { el: host, menu: true, back: () => app.go('home') };
}
