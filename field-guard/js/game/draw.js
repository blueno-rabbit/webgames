// はたけ守りの描画（状態は変えない）。画像（CONFIG.images）があれば画像で、なければ図形で描く。
// 色だけでなく形でも区別する。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { getImage } from '../core/assets.js';
import { settings } from '../core/settings.js';
import { COLS, ROWS, slotCenter, stats, placeCost, upgradeCost } from './field.js';

const C = CONFIG.colors;
const L = CONFIG.layout;
const W = CONFIG.view.width;

export function trayCenter(i) {
  const n = CONFIG.defenderOrder.length;
  const gap = (W - n * L.trayW) / (n + 1);
  return { x: gap + L.trayW / 2 + i * (L.trayW + gap), y: L.trayY };
}

// ---- 守り手の形 ----
export function drawDefender(ctx, type, x, y, s = 1, alpha = 1) {
  const col = CONFIG.defenders[type].color;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  const img = getImage(`def_${type}`);
  if (img) {
    const size = CONFIG.art.defender;
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
    return;
  }
  ctx.fillStyle = col;
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2.5;
  if (type === 'scarecrow') {
    // 十字の棒と丸い頭
    ctx.fillRect(-3, -10, 6, 30);
    ctx.fillRect(-18, -4, 36, 6);
    ctx.strokeRect(-3, -10, 6, 30);
    ctx.strokeRect(-18, -4, 36, 6);
    ctx.beginPath(); ctx.arc(0, -15, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (type === 'sprinkler') {
    // 丸に3つのしずく
    ctx.beginPath(); ctx.arc(0, 4, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const a of [-2.3, -1.57, -0.84]) {
      const dx = Math.cos(a) * 17;
      const dy = Math.sin(a) * 17 + 4;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 6);
      ctx.quadraticCurveTo(dx + 5, dy + 2, dx, dy + 4);
      ctx.quadraticCurveTo(dx - 5, dy + 2, dx, dy - 6);
      ctx.fill(); ctx.stroke();
    }
  } else if (type === 'ladybug') {
    // 半円のドームに黒い点
    ctx.beginPath(); ctx.arc(0, 8, 18, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1a1a';
    for (const [dx, dy] of [[-8, 0], [7, -2], [0, -6], [-2, 4], [10, 5]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(-18, 8, 36, 3);
  } else if (type === 'sunflower') {
    // ひまわり：花びらの輪と茶色の真ん中
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11 - 4, 6, 3.5, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3e8f2a';
    ctx.fillRect(-2, 6, 4, 14);
  } else {
    // 鳴子：横の板に3つの札がぶら下がる
    ctx.fillRect(-18, -14, 36, 6);
    ctx.strokeRect(-18, -14, 36, 6);
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath(); ctx.moveTo(dx, -8); ctx.lineTo(dx, -2); ctx.stroke();
      ctx.fillRect(dx - 4, -2, 8, 16);
      ctx.strokeRect(dx - 4, -2, 8, 16);
    }
  }
  ctx.restore();
}

// ---- 害虫の形 ----
export function drawPestShape(ctx, type, x, y, age = 0, scale = 1) {
  const b = CONFIG.pests[type];
  const s = b.size * scale;
  const img = getImage(`pest_${type}`);
  if (img) {
    const size = s * CONFIG.art.pestScale;
    const wob = type === 'grasshopper' ? Math.abs(Math.sin(age * 5)) * 4 : 0;
    ctx.save();
    ctx.translate(x, y - wob);
    if (type === 'caterpillar' || type === 'boss') ctx.rotate(Math.sin(age * 5) * 0.08);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
    return;
  }
  const p = { type, age };
  ctx.fillStyle = b.color;
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  if (p.type === 'aphid') {
    // 下向きの三角
    ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.lineTo(x, y + s); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (p.type === 'caterpillar') {
    // 丸が3つ縦につながる
    const wig = Math.sin(p.age * 6) * 3;
    for (let i = 2; i >= 0; i--) {
      ctx.beginPath(); ctx.arc(x + (i === 1 ? wig : 0), y - i * s * 0.75 + s * 0.6, s * 0.55, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  } else if (p.type === 'grasshopper') {
    // ひし形（跳ねる）
    const hop = Math.abs(Math.sin(p.age * 5)) * 4;
    ctx.beginPath(); ctx.moveTo(x, y - s - hop); ctx.lineTo(x + s * 0.75, y - hop); ctx.lineTo(x, y + s - hop); ctx.lineTo(x - s * 0.75, y - hop); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (p.type === 'beetle') {
    // コガネムシ：角の丸い四角に縦の線（殻）
    ctx.beginPath(); ctx.roundRect(x - s * 0.75, y - s, s * 1.5, s * 2, s * 0.6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x, y + s); ctx.stroke();
  } else if (p.type === 'boss') {
    // 大イモムシ：六角形が4つつながり、頭に王冠の三角
    const wig = Math.sin(p.age * 4) * 3;
    for (let i = 3; i >= 0; i--) {
      const cx = x + (i % 2 ? wig : -wig);
      const cy = y - i * s * 0.6 + s * 0.8;
      const r = s * 0.55;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    const hy = y + s * 0.8 + s * 0.5;
    ctx.beginPath(); ctx.moveTo(x - 10, hy); ctx.lineTo(x - 5, hy + 10); ctx.lineTo(x, hy); ctx.lineTo(x + 5, hy + 10); ctx.lineTo(x + 10, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    // カタツムリ：丸い殻にうず巻き
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4; a += 0.3) {
      const r = (a / (Math.PI * 4)) * s * 0.85;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function drawPest(ctx, p) {
  const b = CONFIG.pests[p.type];
  const s = b.size;
  const x = p.x;
  const y = p.y;
  drawPestShape(ctx, p.type, x, y, p.age);
  // 攻撃を受けた瞬間は白い輪（揺れ・点滅を弱める設定では出さない）
  if (p.hitT > 0 && !settings.reduceEffects) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, s + 2, 0, Math.PI * 2); ctx.stroke();
  }
  // 遅くなっているときは青い輪
  if (p.slowMul < 1) {
    ctx.strokeStyle = C.slowMark;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(x, y, s + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // 体力のバー
  if (p.hp < p.maxHp) {
    const w = Math.max(24, s * 2);
    ctx.fillStyle = C.hpBack;
    ctx.fillRect(x - w / 2, y - s - 10, w, 5);
    ctx.fillStyle = C.hpFill;
    ctx.fillRect(x - w / 2, y - s - 10, w * Math.max(0, p.hp / p.maxHp), 5);
  }
}

function text(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

function rangeCircle(ctx, x, y, r) {
  ctx.fillStyle = C.range;
  ctx.strokeStyle = C.rangeLine;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

/**
 * 盤面全体を描く。
 * v：{ cursor:{c,r}|null, selType, drag:{type,x,y}|null, hoverSlot:{c,r}|null, press:{c,r,k}|null,
 *      shots:[], aoes:[], floats:[], showCursor }
 */
export function drawField(ctx, f, v) {
  // 背景（草地）
  const bg = getImage('bg');
  if (bg) ctx.drawImage(bg, 0, 0, W, CONFIG.view.height);
  // 畝
  const top = L.spawnY - 20;
  const soil = getImage('soil');
  for (const lx of L.laneX) {
    if (soil) {
      ctx.drawImage(soil, lx - L.laneW / 2 - 6, top, L.laneW + 12, L.endY - top + 10);
      continue;
    }
    ctx.fillStyle = C.soil;
    ctx.fillRect(lx - L.laneW / 2, top, L.laneW, L.endY - top + 10);
    ctx.strokeStyle = C.soilLine;
    ctx.lineWidth = 2;
    for (let yy = top + 14; yy < L.endY; yy += 22) {
      ctx.beginPath(); ctx.moveTo(lx - L.laneW / 2 + 8, yy); ctx.lineTo(lx + L.laneW / 2 - 8, yy); ctx.stroke();
    }
  }

  // マス
  const half = L.slotSize / 2;
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const { x, y } = slotCenter(c, r);
      ctx.fillStyle = C.slot;
      ctx.strokeStyle = C.slotLine;
      ctx.lineWidth = 1.5;
      ctx.fillRect(x - half + 3, y - half + 3, L.slotSize - 6, L.slotSize - 6);
      ctx.strokeRect(x - half + 3, y - half + 3, L.slotSize - 6, L.slotSize - 6);
    }
  }

  // 届く距離の見本（置こうとしているマス、押している守り手、キーのカーソル）
  const preview = v.hoverSlot && (v.drag || v.selType) ? v.hoverSlot : null;
  if (preview) {
    const { x, y } = slotCenter(preview.c, preview.r);
    const type = v.drag ? v.drag.type : v.selType;
    if (!f.slots[preview.c][preview.r]) rangeCircle(ctx, x, y, stats(f, type).range);
  }
  const focus = v.press ?? v.sel ?? (v.showCursor ? v.cursor : null);
  if (focus && f.slots[focus.c][focus.r]) {
    const d = f.slots[focus.c][focus.r];
    const { x, y } = slotCenter(focus.c, focus.r);
    rangeCircle(ctx, x, y, stats(f, d.type, d.lv).range);
  }

  // 置いた守り手
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const d = f.slots[c][r];
      if (!d) continue;
      const { x, y } = slotCenter(c, r);
      const kick = d.kick > 0 && !settings.reduceEffects ? 1 + CONFIG.feel.kickScale * (d.kick / CONFIG.feel.kickTime) : 1;
      drawDefender(ctx, d.type, x, y - 4, kick);
      if (d.lv > 1) text(ctx, `Lv${d.lv}`, x, y + 21, 16, C.good);
    }
  }

  // 攻撃の線と範囲の波紋
  for (const s of v.shots) {
    ctx.strokeStyle = CONFIG.defenders[s.type].color;
    ctx.globalAlpha = Math.max(0, s.life / CONFIG.feel.shotTime);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.tx, s.ty); ctx.stroke();
  }
  for (const a of v.aoes) {
    const k = 1 - a.life / 0.3;
    ctx.strokeStyle = CONFIG.defenders[a.type].color;
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 害虫
  for (const p of f.pests) drawPest(ctx, p);

  // 野菜（10株。食べられた所は穴）
  const n = CONFIG.field.vegMax;
  const gap = W / n;
  const vegImg = getImage('veg');
  for (let i = 0; i < n; i++) {
    const hit = Math.max(0, f.vegHit[i]) / CONFIG.feel.biteTime;
    const x = gap / 2 + i * gap + (settings.reduceEffects ? 0 : Math.sin(hit * 30) * 4 * hit);
    const y = L.vegY;
    if (i < f.veg && vegImg) {
      const sz = CONFIG.art.veg;
      ctx.drawImage(vegImg, x - sz / 2, y - sz / 2, sz, sz);
    } else if (i < f.veg) {
      ctx.fillStyle = C.vegLeaf;
      ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.veg;
      ctx.beginPath(); ctx.arc(x, y + 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.vegLeaf;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 10); ctx.stroke();
    } else {
      ctx.fillStyle = C.vegLost;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      text(ctx, '×', x, y - 6, 16, C.bad);
      if (hit > 0) {
        // かじられたばかり：赤い輪が広がる
        ctx.strokeStyle = C.bad;
        ctx.globalAlpha = hit;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 14 + (1 - hit) * 14, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  // キーのカーソル
  if (v.showCursor && v.cursor) {
    const { x, y } = slotCenter(v.cursor.c, v.cursor.r);
    ctx.strokeStyle = C.cursor;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x - half, y - half, L.slotSize, L.slotSize);
    ctx.setLineDash([]);
  }

  // 長押しの輪（売るまで）
  if (v.press && v.press.k > 0) {
    const { x, y } = slotCenter(v.press.c, v.press.r);
    ctx.strokeStyle = C.bad;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, half - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v.press.k); ctx.stroke();
  }

  drawTray(ctx, f, v);

  // ドラッグ中の守り手（指で隠れないよう少し上に描く）
  if (v.drag) {
    drawDefender(ctx, v.drag.type, v.drag.x, v.drag.y - 30, 1.1, 0.85);
  }

  // 波のはじまり・大物の知らせ
  if (v.banner) {
    const k = v.banner.t / CONFIG.feel.bannerTime;
    ctx.globalAlpha = Math.min(1, k * 3);
    text(ctx, v.banner.text, W / 2, 330, 34, C.good);
    ctx.globalAlpha = 1;
  }

  // 浮かぶ文字
  for (const fl of v.floats) {
    const k = fl.age / CONFIG.feel.floatTime;
    ctx.globalAlpha = Math.max(0, 1 - k);
    text(ctx, fl.text, fl.x, fl.y - k * 26, fl.size ?? 16, fl.color ?? C.text);
  }
  ctx.globalAlpha = 1;
}

function drawTray(ctx, f, v) {
  ctx.fillStyle = C.tray;
  ctx.fillRect(0, L.trayY - L.trayH / 2 - 8, W, L.trayH + 16);
  CONFIG.defenderOrder.forEach((type, i) => {
    const { x, y } = trayCenter(i);
    const cost = placeCost(f, type);
    const can = f.coins >= cost;
    const sel = v.selType === type;
    const card = getImage('ui_card');
    if (card) {
      // 木の札（上の葉っぱの分だけ少し上にはみ出す）
      ctx.globalAlpha = can ? 1 : 0.75;
      ctx.drawImage(card, x - L.trayW / 2 - 3, y - L.trayH / 2 - 14, L.trayW + 6, L.trayH + 18);
      ctx.globalAlpha = 1;
      if (sel) {
        ctx.strokeStyle = C.traySel;
        ctx.lineWidth = 4;
        ctx.strokeRect(x - L.trayW / 2 - 2, y - L.trayH / 2 - 2, L.trayW + 4, L.trayH + 4);
      }
    } else {
      ctx.fillStyle = sel ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(x - L.trayW / 2, y - L.trayH / 2, L.trayW, L.trayH);
      ctx.strokeStyle = sel ? C.traySel : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = sel ? 4 : 2;
      ctx.strokeRect(x - L.trayW / 2, y - L.trayH / 2, L.trayW, L.trayH);
    }
    drawDefender(ctx, type, x, y - 14, 0.85, can ? 1 : 0.45);
    text(ctx, t(`def_${type}`), x, y + 14, 16, C.text);
    text(ctx, `${can ? '' : '× '}${cost}`, x, y + 32, 16, can ? C.good : C.bad);
    if (v.showCursor) text(ctx, String(i + 1), x - L.trayW / 2 + 10, y - L.trayH / 2 + 12, 16, C.muted, 'left');
  });
}

/** 押している守り手の情報の文（強化の値段） */
export function defenderLabel(f, d) {
  const cost = upgradeCost(f, d);
  return cost === null ? `${t(`def_${d.type}`)} Lv${d.lv}` : `${t(`def_${d.type}`)} Lv${d.lv}→${d.lv + 1}：${cost}`;
}
