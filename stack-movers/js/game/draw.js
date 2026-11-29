// 描画：トラック、荷物、出発ライン、次の荷物の枠。状態は変えない。
import { CONFIG } from '../config.js';
import { bodyPolys } from './world.js';
import { getImage } from '../core/assets.js';

const C = CONFIG.colors;
const T = CONFIG.truck;
const W = CONFIG.view.width;

export function text(ctx, str, x, y, { size = 20, color = C.text, align = 'center', base = 'middle', bold = true, outline = false } = {}) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (outline) {
    // 荷物や背景の上でも読めるよう、白いふちを付ける
    ctx.strokeStyle = C.textLight;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawBackground(ctx, roadShift) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, CONFIG.view.height);
  const bg = getImage('bg');
  if (bg) {
    // 空と町の絵：道路の上までを覆うように、下をそろえて描く
    const h = T.groundY + 8;
    const sc = Math.max(W / bg.width, h / bg.height);
    const dw = bg.width * sc, dh = bg.height * sc;
    ctx.drawImage(bg, (W - dw) / 2, h - dh, dw, dh);
  }
  ctx.fillStyle = C.road;
  ctx.fillRect(0, T.groundY, W, CONFIG.view.height - T.groundY);
  ctx.fillStyle = C.roadLine;
  const off = ((roadShift % 80) + 80) % 80;
  for (let x = -80 + off; x < W + 80; x += 80) ctx.fillRect(x, T.groundY + 22, 40, 6);
}

/** トラック（荷台・運転席・車輪）。ox は出発の演出で右へずらす量 */
export function drawTruck(ctx, w, ox) {
  const bedW = w.bedRight - w.bedLeft;
  const img = getImage('truck');
  if (img) {
    // 1枚の絵を「荷台」と「運転席」で2つに切って描く。荷台の上面を T.bedTop、タイヤの下を地面にそろえ、
    // 荷台の部分だけを件ごとの荷台の長さに合わせて横にのばす
    const A = T.art;
    const sy = (T.groundY - T.bedTop) / (img.height * (1 - A.bedTop));
    const top = T.bedTop - img.height * A.bedTop * sy;
    const h = img.height * sy;
    const cut = img.width * A.cabX;
    ctx.save();
    ctx.translate(ox, 0);
    // タイヤのある範囲は縦と同じ倍率のまま描き、あいだの平らな所だけをのばして長さを合わせる
    const fixedW = A.wheels.reduce((n, [a, b]) => n + (b - a) * img.width, 0);
    const k = Math.max(0, bedW - fixedW * sy) / (cut - fixedW);
    let sx = 0, dx = w.bedLeft;
    const seg = (to, scale) => {
      const sw = to - sx;
      if (sw <= 0) return;
      const dw = sw * scale;
      ctx.drawImage(img, sx, 0, sw, img.height, dx, top, dw + 0.6, h);
      sx = to;
      dx += dw;
    };
    for (const [a, b] of A.wheels) { seg(a * img.width, k); seg(b * img.width, sy); }
    seg(cut, k);
    ctx.drawImage(img, cut, 0, img.width - cut, img.height, w.bedRight - 1, top, (img.width - cut) * sy, h);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(ox, 0);
  // 車体の下まわり
  ctx.fillStyle = C.truckDark;
  ctx.fillRect(w.bedLeft + 10, T.bedTop + T.bedThick, bedW + T.cabWidth - 10, 26);
  // 荷台
  ctx.fillStyle = C.bed;
  ctx.fillRect(w.bedLeft, T.bedTop, bedW, T.bedThick);
  ctx.strokeStyle = C.bedEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(w.bedLeft, T.bedTop, bedW, T.bedThick);
  // 運転席
  const cx = w.bedRight, cy = T.bedTop - T.cabHeight;
  ctx.fillStyle = C.truck;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + T.cabWidth - 14, cy);
  ctx.lineTo(cx + T.cabWidth, cy + 26);
  ctx.lineTo(cx + T.cabWidth, T.bedTop + T.bedThick + 26);
  ctx.lineTo(cx, T.bedTop + T.bedThick + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = C.window;
  ctx.fillRect(cx + 10, cy + 10, T.cabWidth - 26, 22);
  // 車輪
  for (const x of [w.bedLeft + 50, w.bedRight - 30, w.bedRight + T.cabWidth - 22]) {
    ctx.fillStyle = C.wheel;
    ctx.beginPath();
    ctx.arc(x, T.groundY - 18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa0ab';
    ctx.beginPath();
    ctx.arc(x, T.groundY - 18, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 図鑑の「まだ運んでいない荷物」用：画像の形だけを黒くぬった絵（1枚ごとに1回だけ作る）
const silhouettes = new Map();
function silhouetteOf(img) {
  let c = silhouettes.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = C.outline;
    g.fillRect(0, 0, c.width, c.height);
    silhouettes.set(img, c);
  }
  return c;
}

/** 荷物1つ。形（体の頂点）と、名前の文字で区別する */
export function drawItem(ctx, body, { alpha = 1, silhouette = false } = {}) {
  const def = CONFIG.items[body.kind];
  const img = getImage('item_' + body.kind);
  if (img && body.img) {
    // 画像：体の外枠に合わせて、重心のまわりに回して描く
    const m = body.img;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);
    if (silhouette) ctx.globalAlpha = 0.3;
    ctx.drawImage(silhouette ? silhouetteOf(img) : img, m.dx - m.w / 2, m.dy - m.h / 2, m.w, m.h);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = silhouette ? 0.3 : alpha;
  ctx.fillStyle = silhouette ? C.outline : def.color;
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  if (def.shape === 'circle') {
    const { x, y } = body.position;
    ctx.beginPath();
    ctx.arc(x, y, def.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 転がるのが分かるように、回転の線を描く
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(body.angle) * def.r, y + Math.sin(body.angle) * def.r);
    ctx.stroke();
  } else {
    for (const vs of bodyPolys(body)) {
      ctx.beginPath();
      ctx.moveTo(vs[0].x, vs[0].y);
      for (let i = 1; i < vs.length; i++) ctx.lineTo(vs[i].x, vs[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (silhouette) { ctx.restore(); return; }
  // 名前の文字（読みやすいよう、向きは回さない）。形の中心に置く
  const len = [...def.mark].length;
  const room = def.shape === 'circle' ? def.r * 1.6 : (def.w ?? def.r * 1.4);
  const size = Math.max(16, Math.min(20, Math.floor((room * 0.95) / len)));
  const m = markPos(body, def);
  text(ctx, def.mark, m.x, m.y, { size, color: def.markColor ?? C.text });
  ctx.restore();
}

// 文字の位置：いすは座面、つくえは天板のあたり（中心は空いているため）
function markPos(body, def) {
  if (body.parts.length > 1) {
    const p = def.shape === 'desk' ? body.parts[1] : body.parts[2];
    const c = body.position;
    return { x: (p.position.x + c.x) / 2, y: (p.position.y + c.y) / 2 };
  }
  return body.position;
}

/** 出発ライン。届いたら色と記号（✓）が変わる */
export function drawTargetLine(ctx, y, reached, label, ox = 0) {
  ctx.save();
  ctx.strokeStyle = reached ? C.targetOk : C.target;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(W, y);
  ctx.stroke();
  ctx.setLineDash([]);
  // 旗の形の札
  const bw = 168, bx = 8 + ox, by = y - 34;
  ctx.fillStyle = reached ? C.targetOk : C.target;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + bw, by);
  ctx.lineTo(bx + bw + 12, by + 15);
  ctx.lineTo(bx + bw, by + 30);
  ctx.lineTo(bx, by + 30);
  ctx.closePath();
  ctx.fill();
  text(ctx, (reached ? '✓ ' : '▲ ') + label, bx + 8, by + 15, { size: 18, color: C.textLight, align: 'left' });
  ctx.restore();
}

/** 落とす位置の目安の線（持っている荷物から荷台まで） */
export function drawGuide(ctx, x, fromY) {
  ctx.save();
  ctx.strokeStyle = C.guide;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(x, fromY);
  ctx.lineTo(x, T.bedTop);
  ctx.stroke();
  ctx.restore();
}

/** 次の荷物の枠（右上）。preview は位置を枠の中心に置いた体 */
export function drawNextBox(ctx, preview, rect, label, name) {
  ctx.save();
  ctx.fillStyle = C.panel;
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + 14, { size: 16 });
  if (preview) {
    const b = preview.bounds;
    const bw = b.max.x - b.min.x, bh = b.max.y - b.min.y;
    const sc = Math.min(1, (rect.w - 16) / bw, (rect.h - 52) / bh);
    const cx = rect.x + rect.w / 2, cy = rect.y + 28 + (rect.h - 52) / 2;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2);
    drawItem(ctx, preview);
  }
  ctx.restore();
  if (name) text(ctx, name, rect.x + rect.w / 2, rect.y + rect.h - 12, { size: 16 });
}

/** 落とした数（×）と、まだ落とせる数（○）を形で出す */
export function drawDrops(ctx, drops, max, x, y, label) {
  text(ctx, label, x, y, { size: 18, align: 'left' });
  for (let i = 0; i < max; i++) {
    const cx = x + 98 + i * 30;
    ctx.save();
    ctx.lineWidth = 3;
    if (i < drops) {
      ctx.strokeStyle = C.dropMark;
      ctx.beginPath();
      ctx.moveTo(cx - 9, y - 9); ctx.lineTo(cx + 9, y + 9);
      ctx.moveTo(cx + 9, y - 9); ctx.lineTo(cx - 9, y + 9);
      ctx.stroke();
    } else {
      ctx.strokeStyle = C.text;
      ctx.beginPath();
      ctx.arc(cx, y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** 画面中央の大きな知らせ（件のはじめ、出発、失敗） */
export function drawBanner(ctx, lines, y = 330) {
  const h = 30 + lines.length * 34;
  ctx.save();
  ctx.fillStyle = C.panel;
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, y - h / 2, W - 80, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  lines.forEach((l, i) => text(ctx, l, W / 2, y - h / 2 + 32 + i * 34, { size: i === 0 ? 26 : 20 }));
}
