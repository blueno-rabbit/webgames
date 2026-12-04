// 手触りの演出：画面の揺れ、粒子、一瞬の停止（ヒットストップ）。
// 「揺れ・点滅を弱める」設定がONのときは、揺れを弱め、粒子を減らす。
import { settings } from './settings.js';

const state = { shakeTime: 0, shakeDur: 0, shakeMag: 0, stop: 0 };
const particles = [];
const MAX_PARTICLES = 300;

export function resetFx() {
  state.shakeTime = 0;
  state.stop = 0;
  particles.length = 0;
}

export function shake(magnitude, duration) {
  const mag = settings.reduceEffects ? magnitude * 0.2 : magnitude;
  state.shakeMag = Math.max(state.shakeMag * (state.shakeTime / (state.shakeDur || 1)), mag);
  state.shakeDur = duration;
  state.shakeTime = duration;
}

export function hitStop(seconds) {
  state.stop = Math.max(state.stop, seconds);
}

export function burst(x, y, color, count = 16, speed = 260) {
  const n = settings.reduceEffects ? Math.ceil(count / 3) : count;
  for (let i = 0; i < n && particles.length < MAX_PARTICLES; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, age: 0, size: 3 + Math.random() * 3, color });
  }
}

/**
 * 演出を進める。ヒットストップ中は true を返すので、呼び出し側はゲームの更新を止める。
 */
export function updateFx(dt) {
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 600 * dt;
  }
  if (state.stop > 0) {
    state.stop = Math.max(0, state.stop - dt);
    return true;
  }
  return false;
}

/** 揺れを描画に反映する。ctx.save() の後に呼び、描き終わったら ctx.restore() する */
export function applyShake(ctx) {
  if (state.shakeTime <= 0) return;
  const k = state.shakeMag * (state.shakeTime / state.shakeDur);
  ctx.translate((Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k);
}

export function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}
