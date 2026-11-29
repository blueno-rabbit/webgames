// 遊び方の画面（必須）。ゲームの画像を使った絵と短い説明を、ページで切り替えて見せる。
// 最後に操作の一覧を出す。製作者の案内は、どのページでもボタンの下に出す（メールアドレスは出さない）。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { showPanel, el, button } from '../core/ui.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed } from '../core/input.js';
import { creatorLink } from '../core/social.js';
import { ART, drawHowtoPage, pageCount } from '../game/howtoArt.js';
import { drawTitleArt } from '../game/titleArt.js';

// ページの説明：絵のページ（pageCount 枚）＋ 操作の一覧のページ
const LAST = pageCount; // 操作の一覧のページの番号
let page = 0;

function go(n) {
  page = Math.max(0, Math.min(LAST, n));
  render();
}

function art(i) {
  const c = el('canvas', { class: 'howto-art', role: 'img', 'aria-label': t('howtoSteps')[i].title });
  const scale = 2; // 高解像度の画面でもぼやけないように
  c.width = ART.w * scale;
  c.height = ART.h * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  drawHowtoPage(ctx, i);
  return c;
}

function render() {
  const total = LAST + 1;
  const isControls = page === LAST;
  const step = isControls ? null : t('howtoSteps')[page];
  const body = isControls
    ? el('div', { class: 'howto-body' }, [
      el('p', { text: t('howtoGoal') }),
      CONFIG.devices !== 'pc' ? el('p', { class: 'muted', text: t('howtoTouch') }) : null,
      CONFIG.devices !== 'mobile' ? el('p', { class: 'muted', text: t('howtoKeys') }) : null,
      el('p', { class: 'muted', text: t('howtoZukan') }),
    ])
    : el('div', { class: 'howto-body' }, [art(page), el('p', { text: step.text })]);
  const nav = el('div', { class: 'howto-nav' }, [
    button(t('prevPage'), () => go(page - 1)),
    el('span', { class: 'muted', text: `${page + 1} / ${total}` }),
    page < LAST ? button(t('nextPage'), () => go(page + 1), { primary: true }) : button(t('back'), () => changeScene('title'), { primary: true }),
  ]);
  nav.firstChild.disabled = page === 0;
  const panel = showPanel({
    title: isControls ? t('howtoControls') : step.title,
    content: el('div', { class: 'howto' }, [body, nav]),
  });
  if (page < LAST) panel.append(el('button', { class: 'btn howto-skip', type: 'button', text: t('back'), onclick: () => changeScene('title') }));
  // 製作者の案内（必須）。ボタンの下に置く
  panel.append(el('div', { class: 'share-row' }, [creatorLink()]));
  // スマホの縦画面でも、製作者の案内までスクロールせずに見えるよう詰めた配置にする
  panel.classList.add('howto-panel', 'paper-panel');
  // キーボードで続けて読めるよう、「次へ」にフォーカスする
  nav.lastChild.focus({ preventScroll: true });
}

export const howto = {
  enter() {
    page = 0;
    render();
  },
  update() {
    if (wasPressed('pause')) changeScene('title');
    else if (wasPressed('left')) go(page - 1);
    else if (wasPressed('right')) go(page + 1);
  },
  // 後ろにタイトルと同じ町とトラックの絵を描く（紙の背景から少し透けて見える）
  draw(ctx) {
    drawTitleArt(ctx, 0);
  },
};
