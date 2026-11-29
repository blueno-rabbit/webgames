// 起動処理。シーンを増やしたらここで registerScene する。
import { CONFIG } from './config.js';
import { initScreen, beginFrame, screen } from './core/screen.js';
import { initInput, endInputStep } from './core/input.js';
import { initUI } from './core/ui.js';
import { unlockAudio } from './core/audio.js';
import { startLoop } from './core/loop.js';
import { loadImages } from './core/assets.js';
import { registerScene, changeScene, updateScene, drawScene, notifyHidden } from './core/scenes.js';
import { title } from './scenes/title.js';
import { howto } from './scenes/howto.js';
import { play } from './scenes/play.js';
import { gameover } from './scenes/gameover.js';
import { zukan } from './scenes/zukan.js';

const canvas = document.getElementById('game');
initScreen(canvas);
initInput(canvas);
initUI();

registerScene('title', title);
registerScene('howto', howto);
registerScene('play', play);
registerScene('gameover', gameover);
registerScene('zukan', zukan);

// 音は最初のユーザー操作で有効にする（ブラウザの制限）
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

// タブが隠れた・フォーカスが外れたら自動で一時停止
document.addEventListener('visibilitychange', () => { if (document.hidden) notifyHidden(); });
window.addEventListener('blur', notifyHidden);

startLoop({
  step: CONFIG.timestep,
  update(dt) {
    updateScene(dt);
    endInputStep();
  },
  draw() {
    beginFrame();
    const ctx = screen.ctx;
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
    drawScene(ctx);
  },
});

// 画像を読み込んでからタイトル画面を出す（読めない画像があっても進む）
loadImages(CONFIG.images).then(() => changeScene('title'));
