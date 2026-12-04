// タイトル画面（必須）。ここでのクリック・キー入力が、音を有効にするきっかけにもなる。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { load } from '../core/storage.js';
import { showPanel, el } from '../core/ui.js';
import { showSettings } from '../core/panels.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed, isTouchDevice } from '../core/input.js';
import { sfx, playBgm } from '../core/audio.js';
import { creatorLink } from '../core/social.js';
import { drawImageOr } from '../core/assets.js';

function start() {
  sfx('start');
  changeScene('play');
}

function render() {
  const best = load('best', 0);
  const panel = showPanel({
    transparent: true,
    title: t('title'),
    lines: [
      t('tagline'),
      CONFIG.devices === 'pc' && isTouchDevice() ? { text: t('pcOnly'), class: 'notice' } : '',
      best > 0 ? { text: t('best', { score: best }), class: 'muted' } : '',
    ],
    buttons: [
      { label: t('start'), onClick: start, primary: true },
      { label: t('howto'), onClick: () => changeScene('howto') },
      { label: t('settings'), onClick: () => showSettings(render) },
    ],
  });
  // 一枚絵の上に、題字（上）とボタン（下）を分けて置く
  panel.classList.add('title-screen');
  const top = el('div', { class: 'title-top' }, [...panel.querySelectorAll(':scope > h1, :scope > p')]);
  const bottom = el('div', { class: 'title-bottom' }, [panel.querySelector('.buttons')]);
  // 製作者の案内（必須）。ボタンの下に置く
  const credit = creatorLink();
  if (credit) bottom.append(credit);
  panel.replaceChildren(top, bottom);
  bottom.querySelector('button')?.focus({ preventScroll: true });
}

export const title = {
  enter() {
    playBgm('title'); // タイトルでの最初の操作のあとに流れ始める
    render();
  },
  update() {
    // ボタンにフォーカスがないときのスペース／Enter でも開始できる
    if (wasPressed('action')) start();
  },
  draw(ctx) {
    // タイトルの一枚絵（読めなければ背景の色のまま）
    drawImageOr(ctx, 'title', 0, 0, CONFIG.view.width, CONFIG.view.height);
  },
};
