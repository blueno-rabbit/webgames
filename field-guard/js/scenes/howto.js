// 遊び方の画面（必須）。絵を3つ並べて、1つずつ短い説明を添える。
// 対応端末（CONFIG.devices）に合わせて、キーボードの説明を出し分ける。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { showPanel, el } from '../core/ui.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed } from '../core/input.js';
import { creatorLink } from '../core/social.js';
import { drawImageOr } from '../core/assets.js';

// 遊び方の1つの手順（絵と文）。絵が読めなくても文だけで分かるようにする
function stepRow(i) {
  const n = i + 1;
  return el('div', { class: 'howto-step' }, [
    el('img', { src: CONFIG.images[`howto_${n}`], alt: '', 'aria-hidden': 'true', onerror: (e) => e.target.remove() }),
    el('div', {}, [
      el('p', { class: 'howto-head', text: t(`howtoStep${n}Head`) }),
      el('p', { text: t(`howtoStep${n}`) }),
    ]),
  ]);
}

export const howto = {
  enter() {
    const steps = el('div', { class: 'howto-steps' }, [0, 1, 2].map(stepRow));
    const panel = showPanel({
      title: t('howtoTitle'),
      lines: [t('howtoGoal')],
      content: steps,
      buttons: [{ label: t('back'), onClick: () => changeScene('title'), primary: true }],
    });
    panel.classList.add('scroll', 'howto');
    if (CONFIG.devices !== 'mobile') panel.insertBefore(el('p', { class: 'muted small', text: t('howtoKeys') }), panel.querySelector('.buttons'));
    // 製作者の案内（必須）。ボタンの下に置く
    panel.append(el('div', { class: 'share-row' }, [creatorLink()]));
  },
  update() {
    if (wasPressed('pause')) changeScene('title');
  },
  draw(ctx) {
    drawImageOr(ctx, 'title', 0, 0, CONFIG.view.width, CONFIG.view.height);
  },
};
