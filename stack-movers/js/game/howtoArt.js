// 遊び方の画面の絵：ゲームと同じ画像（荷物・トラック・背景）で、場面を1枚ずつ描く。
// 物理は動かさず、荷物を決めた位置に置いて描くだけ。座標はゲームと同じ論理座標。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { hasPhysics, makeItem } from './world.js';
import * as D from './draw.js';

const T = CONFIG.truck;
const C = CONFIG.colors;
const WORLD = { bedLeft: T.bedLeft, bedRight: T.bedLeft + 300 };

// 絵として切り取る範囲（ゲーム画面の一部）。幅 450 × 高さ 420
export const ART = { x: 0, y: 290, w: 450, h: 420 };

/** 荷物を置く：下の端が bottom に来るように */
function place(kind, x, bottom, angle = 0) {
  const b = makeItem(kind, x, 0, angle);
  const { Body } = globalThis.Matter;
  Body.setPosition(b, { x, y: b.position.y + (bottom - b.bounds.max.y) });
  return b;
}

/** 下から順に積む。items は [種類, x, 角度] の配列。描く体の配列を返す */
export function stack(items, bottom = T.bedTop) {
  const out = [];
  let top = bottom;
  for (const [kind, x, angle = 0] of items) {
    const b = place(kind, x, top, angle);
    top = b.bounds.min.y;
    out.push(b);
  }
  return out;
}

function arrow(ctx, x1, y1, x2, y2, color = C.target) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(a) * 12, y2 - Math.sin(a) * 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.5) * 22, y2 - Math.sin(a - 0.5) * 22);
  ctx.lineTo(x2 - Math.cos(a + 0.5) * 22, y2 - Math.sin(a + 0.5) * 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 回す向きの曲がった矢印
function turnArrow(ctx, cx, cy, r, from, to, color = C.target) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, from, to);
  ctx.stroke();
  ctx.restore();
  const ex = cx + Math.cos(to) * r, ey = cy + Math.sin(to) * r;
  const tx = -Math.sin(to), ty = Math.cos(to); // 進む向き
  arrow(ctx, ex - tx * 4, ey - ty * 4, ex + tx * 10, ey + ty * 10, color);
}

// 指の目印（タッチの場所）
function finger(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 吹き出し風の短い文字（白いふち付き）
function label(ctx, str, x, y, color = C.text) {
  D.text(ctx, str, x, y, { size: 24, color, outline: true });
}

const PAGES = [
  // 1. 位置を決めて落とす
  (ctx) => {
    const bodies = stack([['bigBox', 170], ['box', 165]]);
    const hang = makeItem('tansu', 250, 380, 0);
    D.drawTruck(ctx, WORLD, 0);
    for (const b of bodies) D.drawItem(ctx, b);
    D.drawGuide(ctx, 250, hang.bounds.max.y + 4);
    D.drawItem(ctx, hang);
    arrow(ctx, 205, 380, 140, 380);
    arrow(ctx, 295, 380, 360, 380);
    finger(ctx, 250, 450);
    label(ctx, t('howtoArtMove'), 250, 316);
  },
  // 2. 回す
  (ctx) => {
    const bodies = stack([['futon', 190], ['tv', 185]]);
    const before = makeItem('chair', 225, 400, 0);
    const hang = makeItem('chair', 225, 400, Math.PI / 4);
    D.drawTruck(ctx, WORLD, 0);
    for (const b of bodies) D.drawItem(ctx, b);
    D.drawItem(ctx, before, { alpha: 0.3 }); // 回す前の向き（うすく）
    D.drawItem(ctx, hang);
    turnArrow(ctx, 225, 400, 70, -Math.PI * 0.85, -Math.PI * 0.25);
    label(ctx, t('howtoArtRotate'), 225, 312);
  },
  // 3. 出発ラインまで積むと出発
  (ctx) => {
    const target = 190;
    const bodies = stack([['desk', 150], ['bigBox', 150], ['sofa', 150], ['plush', 140]]);
    D.drawTruck(ctx, WORLD, 0);
    D.drawTargetLine(ctx, T.bedTop - target, true, t('targetLabel', { m: (target / CONFIG.pxPerMeter).toFixed(1) }));
    for (const b of bodies) D.drawItem(ctx, b);
    arrow(ctx, 330, 560, 420, 560, C.targetOk);
    label(ctx, t('depart'), 370, 520, C.targetOk);
  },
  // 4. 3つ落とすと失敗
  (ctx) => {
    const bodies = stack([['tansu', 110], ['futon', 150, 0.12]]);
    const falling = makeItem('ball', 30, 560, 0);
    D.drawTruck(ctx, WORLD, 0);
    for (const b of bodies) D.drawItem(ctx, b);
    D.drawItem(ctx, falling);
    arrow(ctx, 30, 595, 30, 700, C.dropMark);
    D.drawDrops(ctx, 1, CONFIG.rules.maxDrops, 14, 330, t('drops'));
    label(ctx, t('fell'), 70, 470, C.dropMark);
  },
];

export const pageCount = PAGES.length;

/** ページ i の絵を ctx に描く（ctx は ART の範囲を 0,0 から描く大きさに合わせてある） */
export function drawHowtoPage(ctx, i) {
  ctx.save();
  ctx.translate(-ART.x, -ART.y);
  D.drawBackground(ctx, 0);
  if (hasPhysics()) PAGES[i](ctx);
  else D.drawTruck(ctx, WORLD, 0);
  ctx.restore();
}
