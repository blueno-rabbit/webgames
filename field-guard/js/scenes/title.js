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
import { createField } from '../game/field.js';
import { drawField } from '../game/draw.js';

// 背景に出す畑の見本（飾り。ルールは進めない）
let demo = null;
const DEMO_VIEW = { cursor: null, selType: null, sel: null, drag: null, hoverSlot: null, press: null, shots: [], aoes: [], floats: [], showCursor: false, banner: null };

function makeDemo() {
  const f = createField(() => 0.5);
  const L = CONFIG.layout;
  for (const [type, c, r, lv] of CONFIG.titleDemo.defenders) f.slots[c][r] = { type, lv, spent: 0, cd: 1 };
  for (const [type, lane, y] of CONFIG.titleDemo.pests) {
    f.pests.push({ id: 0, type, lane, x: L.laneX[lane], y, hp: 1, maxHp: 1, slowT: 0, slowMul: 1, age: Math.random() * 3, hitT: 0 });
  }
  return f;
}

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
  // 製作者の案内（必須）。ボタンの下に置く
  const credit = creatorLink();
  if (credit) panel.append(credit);
}

export const title = {
  enter() {
    demo = makeDemo();
    playBgm('title'); // タイトルでの最初の操作のあとに流れ始める
    render();
  },
  update(dt) {
    for (const p of demo.pests) p.age += dt;
    // ボタンにフォーカスがないときのスペース／Enter でも開始できる
    if (wasPressed('action')) start();
  },
  draw(ctx) {
    if (demo) drawField(ctx, demo, DEMO_VIEW);
  },
};
