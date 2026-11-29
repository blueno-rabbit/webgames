// プレイ画面の描画（play.js から分けた）。状態 s を読むだけで、変えない。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { settings } from '../core/settings.js';
import { applyShake, drawParticles } from '../core/fx.js';
import * as D from './draw.js';

const W = CONFIG.view.width;
const T = CONFIG.truck;
const F = CONFIG.feel;
const NEXT_RECT = { x: W - 142, y: 62, w: 132, h: 132 };

export const meters = (px) => (Math.max(0, px) / CONFIG.pxPerMeter).toFixed(1);

// 出てきたばかりの荷物は、少し小さい所からふくらむ
function drawHang(ctx, s) {
  const k = Math.min(1, s.spawnT / F.spawnPop);
  const sc = 0.7 + 0.3 * (1 - (1 - k) * (1 - k));
  const { x, y } = s.hang.position;
  D.drawGuide(ctx, s.hangX, s.hang.bounds.max.y + 4);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.translate(-x, -y);
  D.drawItem(ctx, s.hang, { alpha: 0.92 });
  ctx.restore();
}

// 落ちた場所の ✕ 印（だんだん消える）
function drawMarks(ctx, s) {
  for (const m of s.marks) {
    const a = 1 - m.age / F.markTime;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.strokeStyle = CONFIG.colors.textLight;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const y = T.groundY - 14;
    for (const [w, c] of [[9, CONFIG.colors.textLight], [5, CONFIG.colors.dropMark]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(m.x - 12, y - 12); ctx.lineTo(m.x + 12, y + 12);
      ctx.moveTo(m.x + 12, y - 12); ctx.lineTo(m.x - 12, y + 12);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// 「このまま…」の待ち時間を、棒の長さで見せる
function drawHoldBar(ctx, s, targetY) {
  const p = Math.min(1, s.hold / CONFIG.rules.holdTime);
  const w = 140, h = 12, x = W / 2 - w / 2, y = targetY - 30;
  ctx.save();
  ctx.fillStyle = CONFIG.colors.panel;
  ctx.strokeStyle = CONFIG.colors.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CONFIG.colors.targetOk;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, (w - 4) * p, h - 4, 4);
  ctx.fill();
  ctx.restore();
  D.text(ctx, t('hold'), W / 2, targetY - 52, { size: 22, color: CONFIG.colors.targetOk, outline: true });
}

export function drawPlay(ctx, s) {
  if (s.phase === 'broken') { D.drawBackground(ctx, 0); return; }
  ctx.save();
  applyShake(ctx);
  // 出発の演出：トラックと荷物を右へ走らせる（だんだん速く）。走っている間は小さくゆれる
  const departing = s.phase === 'depart';
  const p = departing ? s.truckX / T.driveTime : 0;
  const ox = p * p * (W + 120);
  const oy = departing && !settings.reduceEffects ? Math.sin(s.truckX * 38) * F.truckBounce : 0;
  D.drawBackground(ctx, s.roadShift);
  const targetY = T.bedTop - s.job.target;
  const reached = s.height >= s.job.target;
  if (!departing) D.drawTargetLine(ctx, targetY, reached, t('targetLabel', { m: meters(s.job.target) }));
  ctx.save();
  ctx.translate(ox, oy);
  for (const b of s.world.items) D.drawItem(ctx, b);
  ctx.restore();
  ctx.save();
  ctx.translate(0, oy);
  D.drawTruck(ctx, s.world, ox);
  ctx.restore();
  drawMarks(ctx, s);
  if (s.hang) drawHang(ctx, s);
  drawParticles(ctx);
  ctx.restore();

  // 情報（左上：落とした数と高さ、右上：次の荷物）
  D.drawDrops(ctx, s.drops, CONFIG.rules.maxDrops, 12, 76, t('drops'));
  D.text(ctx, t('height', { m: meters(s.height) }), 12, 108, { size: 18, align: 'left' });
  D.drawNextBox(ctx, s.preview, NEXT_RECT, t('next'), s.preview ? t('itemNames')[s.preview.kind] : '');
  for (const f of s.floats) if (f.age >= 0) D.text(ctx, f.text, f.x, f.y - f.age * 30, { size: 22, color: f.color ?? CONFIG.colors.dropMark, outline: true });

  if (s.phase === 'play' && s.intro > 0) {
    D.drawBanner(ctx, [t('jobIntro', { n: s.jobIndex + 1, name: t('customers')[s.jobIndex] }), t('jobGoal', { m: meters(s.job.target) })]);
  } else if (s.phase === 'play' && s.hold > 0) {
    drawHoldBar(ctx, s, targetY);
  } else if (departing) {
    D.drawBanner(ctx, [t('depart'), t('departScore', { score: s.lastGain })]);
  } else if (s.phase === 'over') {
    D.drawBanner(ctx, [t('failed')]);
  }
}
