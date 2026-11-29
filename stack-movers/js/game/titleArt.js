// タイトル画面と結果の画面の後ろに描く絵：背景、トラック、荷台に積んだ荷物。
// 物理は動かさず、決めた位置に置いて描くだけ（遊び方の絵と同じ作り方）。
import { CONFIG } from '../config.js';
import { settings } from '../core/settings.js';
import { hasPhysics } from './world.js';
import { stack } from './howtoArt.js';
import * as D from './draw.js';

const T = CONFIG.truck;
const WORLD = { bedLeft: T.bedLeft, bedRight: T.bedLeft + CONFIG.feel.titleBedWidth };
let piles = null;

// 積んだ荷物（下から）。荷台の左と右に1山ずつ、運転席の屋根にも1つ
function build() {
  const cabTop = T.bedTop - T.cabHeight;
  piles = [
    ...stack([['futon', 115], ['box', 110], ['plush', 112]]),
    ...stack([['bigBox', 255], ['tv', 250]]),
    ...stack([['clock', WORLD.bedRight + 44]], cabTop),
  ];
}

/** time は秒。roadShift は道路の線をずらす量。揺れを弱める設定では、荷物をゆらさない */
export function drawTitleArt(ctx, time = 0, roadShift = 0) {
  D.drawBackground(ctx, roadShift);
  D.drawTruck(ctx, WORLD, 0);
  if (!hasPhysics()) return;
  if (!piles) build();
  for (const b of piles) {
    // てっぺんの荷物だけ、ほんの少し左右にゆらす（積み上げのどきどき感）
    const top = b === piles[2] || b === piles[4];
    if (!top || settings.reduceEffects) { D.drawItem(ctx, b); continue; }
    const a = Math.sin(time * 2 + b.position.x) * 0.04;
    const px = b.position.x, py = b.bounds.max.y;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a);
    ctx.translate(-px, -py);
    D.drawItem(ctx, b);
    ctx.restore();
  }
}
