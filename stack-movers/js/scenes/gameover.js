// ゲームオーバー／クリア画面（必須）。スコア、ハイスコア、もう一度、タイトルへ。
// 再挑戦の速さ：表示から retryLock 秒後には、スペース／Enter／ボタン1回で再開できる。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { load, save, storageAvailable } from '../core/storage.js';
import { showPanel, el } from '../core/ui.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed, isTouchDevice } from '../core/input.js';
import { sfx, playBgm } from '../core/audio.js';
import { creatorLink, shareLink } from '../core/social.js';
import { foundCount } from '../game/zukan.js';
import { drawTitleArt } from '../game/titleArt.js';
import { burst, updateFx, drawParticles, resetFx } from '../core/fx.js';

let lock = 0;
let time = 0;
let recordSound = 0; // 新記録の音を鳴らすまでの秒（0なら鳴らさない）
let confetti = 0;    // クリアの紙ふぶきを出す残りの回数
let bgmWait = 0;     // ジングルのあと、結果の BGM を流すまでの秒

function retry() {
  if (lock > 0) return;
  sfx('start');
  changeScene('play');
}

export const gameover = {
  enter({ score = 0, cleared = false, job = 1, jobs = 8, perfect = 0 } = {}) {
    lock = CONFIG.feel.retryLock;
    const prevBest = load('best', 0);
    const isRecord = score > prevBest;
    if (isRecord) save('best', score);
    time = 0;
    bgmWait = CONFIG.sound.resultBgmDelay;
    resetFx();
    recordSound = isRecord && score > 0 ? 0.7 : 0;
    confetti = cleared ? CONFIG.feel.clearConfettiWaves : 0;
    const best = Math.max(prevBest, score);

    const panel = showPanel({
      title: cleared ? t('clear', { n: jobs }) : t('gameOver'),
      lines: [
        cleared ? t('clearLine', { perfect }) : t('reached', { n: job }),
        { text: t('score', { score }), class: 'big' },
        isRecord && score > 0 ? { text: t('newRecord'), class: 'notice' } : '',
        { text: t('best', { score: best }), class: 'muted' },
        { text: t('zukanLine', { n: foundCount(), of: CONFIG.zukanOrder.length }), class: 'muted' },
        storageAvailable ? '' : { text: t('noStorage'), class: 'muted' },
        isTouchDevice() ? '' : { text: t('retryHint'), class: 'muted' },
      ],
      buttons: [
        { label: t('retry'), onClick: retry, primary: true },
        { label: t('zukan'), onClick: () => changeScene('zukan') },
        { label: t('toTitle'), onClick: () => changeScene('title') },
      ],
    });
    // Xで共有と製作者の案内（必須）。「もう一度」を最初に押せるよう、ボタンの下に置く
    panel.append(el('div', { class: 'share-row' }, [shareLink(t('shareText', { score })), creatorLink()]));
    panel.classList.add('paper-panel');
  },
  update(dt) {
    time += dt;
    updateFx(dt);
    if (recordSound > 0 && (recordSound -= dt) <= 0) sfx('record');
    if (bgmWait > 0 && (bgmWait -= dt) <= 0) playBgm('result');
    // クリア：何回かに分けて紙ふぶきを上から降らせる
    if (confetti > 0 && time > (CONFIG.feel.clearConfettiWaves - confetti) * 0.5) {
      confetti--;
      const F = CONFIG.feel;
      for (const c of F.confetti) burst(60 + Math.random() * (CONFIG.view.width - 120), 40, c, 5, 260);
    }
    if (lock > 0) lock -= dt;
    else if (wasPressed('action')) retry();
  },
  draw(ctx) {
    drawTitleArt(ctx, time);
    drawParticles(ctx);
  },
};
