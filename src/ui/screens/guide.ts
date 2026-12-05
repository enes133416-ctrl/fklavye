import type { App, Screen } from '../../app';
import { h } from '../dom';
import { KeyboardView } from '../keyboard';

export function guideScreen(app: App): Screen {
  const kb = new KeyboardView(app.data.settings.keyboardType, { compact: true });
  kb.setHint(0);
  const chip = h('span', { class: 'chip live' }, app.inputModeLabel());
  const off = app.onModeChange(() => (chip.textContent = app.inputModeLabel()));
  const el = h(
    'div',
    { class: 'page page-narrow guide' },
    h('div', { class: 'topbar' }, h('button', { class: 'btn', 'data-nav': '', 'data-autofocus': '', onclick: () => app.go('home') }, '← Geri (Esc)'), h('h1', { style: 'margin:0' }, 'Windows’a Türkçe F klavye ekleme')),
    h(
      'div',
      { class: 'panel' },
      h('p', null, h('b', null, 'Bunu yapmak zorunda değilsin. '), 'Uygulama varsayılan olarak “Sanal F” modunda çalışır: Windows’ta hangi düzen açık olursa olsun, tuşların fiziksel yerini F klavyeye çevirir. Ama öğrendiklerini her yerde kullanmak için Windows’a da F düzenini eklemelisin.'),
      h('p', null, 'Şu anki durum: ', chip),
    ),
    h(
      'div',
      { class: 'panel', style: 'margin-top:14px' },
      h('h2', null, 'Windows 11'),
      h(
        'ol',
        null,
        h('li', null, h('kbd', null, 'Win'), ' + ', h('kbd', null, 'I'), ' ile ', h('b', null, 'Ayarlar'), '’ı aç → ', h('b', null, 'Zaman ve dil'), ' → ', h('b', null, 'Dil ve bölge'), '.'),
        h('li', null, h('b', null, 'Türkçe'), ' dilinin yanındaki ', h('b', null, '…'), ' düğmesi → ', h('b', null, 'Dil seçenekleri'), '.'),
        h('li', null, h('b', null, 'Klavyeler'), ' bölümünde ', h('b', null, 'Klavye ekle'), ' → listeden ', h('b', null, 'Türkçe F'), '’yi seç.'),
        h('li', null, 'Düzenler arasında geçiş: ', h('kbd', null, 'Win'), ' + ', h('kbd', null, 'Boşluk'), ' (veya ', h('kbd', null, 'Alt'), ' + ', h('kbd', null, 'Shift'), '). Görev çubuğundaki “TUR” simgesinden de seçebilirsin.'),
      ),
      h('h2', null, 'Windows 10'),
      h(
        'ol',
        null,
        h('li', null, h('b', null, 'Ayarlar'), ' → ', h('b', null, 'Zaman ve Dil'), ' → ', h('b', null, 'Dil'), '.'),
        h('li', null, h('b', null, 'Türkçe'), '’ye tıkla → ', h('b', null, 'Seçenekler'), ' → ', h('b', null, 'Klavye ekle'), ' → ', h('b', null, 'Türkçe F'), '.'),
        h('li', null, h('kbd', null, 'Win'), ' + ', h('kbd', null, 'Boşluk'), ' ile geçiş yap.'),
      ),
    ),
    h(
      'div',
      { class: 'panel', style: 'margin-top:14px' },
      h('h2', null, 'Geçtikten sonra'),
      h('p', null, 'Windows’ta Türkçe F açıkken birkaç harf yazdığında uygulama bunu otomatik algılar ve “Gerçek F” moduna geçer (sağ üstteki göstergeden görebilirsin). Tekrar Q’ya dönersen yine otomatik olarak “Sanal F”ye döner.'),
      h('p', null, 'Klavyenin üzerinde Q harfleri yazmaya devam edecek — bu iyi bir şey: hedef zaten klavyeye bakmadan yazmak. Bakma isteği gelirse ekran klavyesine bak; parmak renkleri sana yol gösterir.'),
      h('div', { class: 'row', style: 'justify-content:center;margin-top:10px' }, kb.el),
      h('p', { class: 'muted', style: 'font-size:13px;margin-top:10px' }, 'Türkçe F düzeni: üst sıra F G Ğ I O D R N H P Q W · ana sıra U İ E A Ü T K M L Y Ş X · alt sıra < J Ö V C Ç Z S B . ,'),
    ),
  );
  return { el, menu: true, back: () => app.go('home'), destroy: off };
}
