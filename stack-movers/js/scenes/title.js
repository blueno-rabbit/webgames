// タイトル画面（必須）。ここでのクリック・キー入力が、音を有効にするきっかけにもなる。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { load } from '../core/storage.js';
import { showPanel } from '../core/ui.js';
import { showSettings } from '../core/panels.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed, isTouchDevice } from '../core/input.js';
import { sfx, playBgm } from '../core/audio.js';
import { creatorLink } from '../core/social.js';
import { drawTitleArt } from '../game/titleArt.js';

let time = 0;

function start() {
  sfx('start');
  changeScene('play');
}

function render() {
  const best = load('best', 0);
  const panel = showPanel({
    title: t('title'),
    lines: [
      CONFIG.devices === 'pc' && isTouchDevice() ? { text: t('pcOnly'), class: 'notice' } : '',
      best > 0 ? { text: t('best', { score: best }), class: 'muted' } : '',
    ],
    buttons: [
      { label: t('start'), onClick: start, primary: true },
      { label: t('howto'), onClick: () => changeScene('howto') },
      { label: t('zukan'), onClick: () => changeScene('zukan') },
      { label: t('settings'), onClick: () => showSettings(render) },
    ],
  });
  // 製作者の案内（必須）。ボタンの下に置く
  const credit = creatorLink();
  if (credit) panel.append(credit);
  // 後ろのゲームの絵（トラックと荷物）が見えるパネルにする
  panel.classList.add('scenic', 'title-panel');
}

export const title = {
  enter() {
    time = 0;
    playBgm('title'); // タイトルでの最初の操作のあとに流れ始める
    render();
  },
  update(dt) {
    time += dt;
    // ボタンにフォーカスがないときのスペース／Enter でも開始できる
    if (wasPressed('action')) start();
  },
  draw(ctx) {
    drawTitleArt(ctx, time);
  },
};
