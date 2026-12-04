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
import { drawImageOr } from '../core/assets.js';

let lock = 0;
let bgmWait = 0; // ジングルのあと、結果の BGM を流すまでの秒

function retry() {
  if (lock > 0) return;
  sfx('start');
  changeScene('play');
}

export const gameover = {
  enter({ score = 0, cleared = false, wave = 1, veg = 0, worst = null } = {}) {
    lock = CONFIG.feel.retryLock;
    bgmWait = CONFIG.sound.resultBgmDelay;
    const prevBest = load('best', 0);
    const isRecord = score > prevBest;
    if (isRecord) save('best', score);
    const best = Math.max(prevBest, score);

    const panel = showPanel({
      title: cleared ? t('clear') : t('gameOver'),
      lines: [
        cleared ? t('clearLine', { veg, total: CONFIG.waves.length }) : t('reached', { wave }),
        !cleared && worst ? { text: t('worstPest', { name: t(`pest_${worst[0]}`), n: worst[1] }), class: 'notice' } : '',
        { text: t('score', { score }), class: 'big' },
        isRecord && score > 0 ? { text: t('newRecord'), class: 'notice' } : '',
        { text: t('best', { score: best }), class: 'muted' },
        storageAvailable ? '' : { text: t('noStorage'), class: 'muted' },
        isTouchDevice() ? '' : { text: t('retryHint'), class: 'muted' },
      ],
      buttons: [
        { label: t('retry'), onClick: retry, primary: true },
        { label: t('toTitle'), onClick: () => changeScene('title') },
      ],
    });
    // Xで共有と製作者の案内（必須）。「もう一度」を最初に押せるよう、ボタンの下に置く
    panel.append(el('div', { class: 'share-row' }, [shareLink(t('shareText', { score })), creatorLink()]));
  },
  update(dt) {
    if (bgmWait > 0 && (bgmWait -= dt) <= 0) playBgm('result');
    if (lock > 0) lock -= dt;
    else if (wasPressed('action')) retry();
  },
  draw(ctx) {
    drawImageOr(ctx, 'title', 0, 0, CONFIG.view.width, CONFIG.view.height);
  },
};
