// 荷物の図鑑の画面：運んだ荷物の絵と名前と回数。まだ運んでいない荷物は影と「？？？」で出す。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { el, button, setHud, clearUI } from '../core/ui.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed } from '../core/input.js';
import { playBgm } from '../core/audio.js';
import { getCounts, foundCount } from '../game/zukan.js';
import { hasPhysics, makeItem } from '../game/world.js';
import { drawItem, drawBackground, text } from '../game/draw.js';

const W = CONFIG.view.width;
const COLS = 3, TOP = 76, CELL_W = 142, CELL_H = 140, LEFT = (W - COLS * CELL_W) / 2;
let counts = {};
let bodies = {};

function back() { changeScene('title'); }

export const zukan = {
  enter() {
    playBgm('title'); // 結果の画面から来たときも、タイトルの曲にもどす
    counts = getCounts();
    bodies = {};
    if (hasPhysics()) for (const k of CONFIG.zukanOrder) bodies[k] = makeItem(k, 0, 0, 0);
    clearUI();
    setHud(el('div', { class: 'hud' }, [
      el('span', { text: t('zukanTitle', { n: foundCount(counts), of: CONFIG.zukanOrder.length }) }),
      button(t('back'), back),
    ]));
  },
  exit() { clearUI(); },
  update() {
    if (wasPressed('pause') || wasPressed('action')) back();
  },
  draw(ctx) {
    drawBackground(ctx, 0);
    ctx.fillStyle = CONFIG.colors.panel;
    ctx.fillRect(0, TOP - 8, W, CELL_H * 5 + 16);
    CONFIG.zukanOrder.forEach((k, i) => {
      const cx = LEFT + (i % COLS) * CELL_W + CELL_W / 2;
      const y = TOP + Math.floor(i / COLS) * CELL_H;
      const n = counts[k] ?? 0;
      const b = bodies[k];
      if (b) {
        // 絵の枠（幅 120、高さ 82）に収まるように縮める
        const bw = b.bounds.max.x - b.bounds.min.x, bh = b.bounds.max.y - b.bounds.min.y;
        const sc = Math.min(1, 120 / bw, 82 / bh);
        ctx.save();
        ctx.translate(cx, y + 46);
        ctx.scale(sc, sc);
        ctx.translate(-(b.bounds.min.x + b.bounds.max.x) / 2, -(b.bounds.min.y + b.bounds.max.y) / 2);
        drawItem(ctx, b, { silhouette: n === 0 });
        ctx.restore();
      }
      text(ctx, n > 0 ? t('itemNames')[k] : t('zukanUnknown'), cx, y + 102, { size: 16 });
      if (n > 0) text(ctx, t('zukanCount', { n }), cx, y + 124, { size: 16, color: '#4a5468', bold: false });
    });
  },
};
