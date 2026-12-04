// 遊び方の画面（必須）。対応端末（CONFIG.devices）に合わせて操作説明を出し分ける。
// 「図鑑」ボタンで、同じ画面の中で守り手と害虫の一覧に切りかえる（画面の数は増やさない）。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { showPanel, el } from '../core/ui.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed } from '../core/input.js';
import { creatorLink } from '../core/social.js';
import { createField } from '../game/field.js';
import { drawDefender, drawPestShape } from '../game/draw.js';
import { statsLine } from '../game/infopanel.js';

let page = 'rules';

// 図鑑の絵（小さな Canvas に描く）
function icon(drawFn) {
  const px = 44;
  const dpr = 2;
  const cv = el('canvas', { width: px * dpr, height: px * dpr, 'aria-hidden': 'true' });
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawFn(ctx, px);
  return cv;
}

function entry(cv, name, ...lines) {
  return el('div', { class: 'entry' }, [cv, el('div', {}, [el('p', { text: name }), ...lines.map((s) => el('p', { text: s, class: 'muted' }))])]);
}

function guideContent() {
  const f = createField(() => 0.5);
  const box = el('div', { class: 'guide' });
  box.append(el('h2', { text: t('guideDefenders') }));
  for (const type of CONFIG.defenderOrder) {
    const cv = icon((ctx, px) => drawDefender(ctx, type, px / 2, px / 2, 0.82));
    box.append(entry(cv, `${t(`def_${type}`)}　${CONFIG.defenders[type].cost}`, t(`defInfo_${type}`), statsLine(f, type)));
  }
  box.append(el('h2', { text: t('guidePests') }));
  for (const type of CONFIG.pestOrder) {
    const b = CONFIG.pests[type];
    const cv = icon((ctx, px) => drawPestShape(ctx, type, px / 2, px / 2, 0, Math.min(1, 15 / b.size)));
    const extra = b.armor ? t('guideArmor', { n: b.armor }) : b.bite > 1 ? t('guideBite', { n: b.bite }) : '';
    box.append(entry(cv, t(`pest_${type}`), t(`pestInfo_${type}`), ...(extra ? [extra] : [])));
  }
  return box;
}

function show() {
  const panel = page === 'rules'
    ? showPanel({
      title: t('howtoTitle'),
      lines: [
        t('howtoGoal'),
        t('howtoWave'),
        CONFIG.devices !== 'pc' ? { text: t('howtoTouch'), class: 'muted' } : '',
        CONFIG.devices !== 'mobile' ? { text: t('howtoKeys'), class: 'muted' } : '',
        // 素材のクレジット表記が必要な場合はここに追加する
      ],
      buttons: [
        { label: t('back'), onClick: () => changeScene('title'), primary: true },
        { label: t('guide'), onClick: () => { page = 'guide'; show(); } },
      ],
    })
    : showPanel({
      title: t('guideTitle'),
      content: guideContent(),
      buttons: [
        { label: t('howtoTitle'), onClick: () => { page = 'rules'; show(); }, primary: true },
        { label: t('back'), onClick: () => changeScene('title') },
      ],
    });
  panel.classList.toggle('scroll', page === 'guide');
  // 製作者の案内（必須）。ボタンの下に置く
  if (page === 'rules') panel.append(el('div', { class: 'share-row' }, [creatorLink()]));
}

export const howto = {
  enter() {
    page = 'rules';
    show();
  },
  update() {
    if (wasPressed('pause')) changeScene('title');
  },
};
