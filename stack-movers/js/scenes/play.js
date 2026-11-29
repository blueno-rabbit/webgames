// プレイ画面：荷物を持って位置と向きを決め、落として荷台に積む。出発ラインに届いて止まれば出発。
// 一時停止（Esc・ボタン・タブ切り替え）の仕組みはテンプレートのまま。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { el, button, setHud, showPanel, hidePanel, clearUI } from '../core/ui.js';
import { showSettings } from '../core/panels.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed, isDown, pointer, isTouchDevice } from '../core/input.js';
import { sfx, playBgm, stopBgm, pauseBgm, resumeBgm } from '../core/audio.js';
import { shake, burst, hitStop, updateFx, resetFx } from '../core/fx.js';
import * as Wd from '../game/world.js';
import { drawPlay } from '../game/playView.js';
import { addDelivered } from '../game/zukan.js';

const W = CONFIG.view.width;
const T = CONFIG.truck;
const H = CONFIG.hang;
const JOBS = CONFIG.jobs;

let s;
let hudJob, hudScore;

function pick(job) {
  return job.pool[Math.floor(Math.random() * job.pool.length)];
}

// ぶつかった音：荷物の材質で音色を変え、強いほど低く大きく。強いときは「どすん」を重ねる
function impact(speed, kind) {
  if (s.landCool > 0) return;
  const F = CONFIG.feel;
  const heavy = speed > F.heavySpeed;
  const mat = CONFIG.sound.material[kind] ?? 'Box';
  sfx('land' + mat, Math.min(1.4, 0.6 + speed / 10), { pitch: heavy ? CONFIG.sound.heavyPitch : 1 });
  if (heavy) sfx('thud', Math.min(1.2, speed / 10));
  s.landCool = 0.08;
}

// 落とした荷物が最初に何かに触れたとき：土ぼこりと、強ければ少しの揺れ
function land(body, at, speed) {
  const F = CONFIG.feel;
  burst(at.x, at.y, F.dust, F.landDust, 120);
  if (speed > F.landSpeed) shake(F.landShake, 0.12);
  if (speed > F.heavySpeed) hitStop(F.landStop);
}

function startJob(i) {
  const job = JOBS[i];
  s.jobIndex = i;
  s.job = job;
  s.world = Wd.createWorld(job.bedWidth, impact, land);
  s.drops = 0;
  s.hold = 0;
  s.height = 0;
  s.phase = 'play';
  s.intro = CONFIG.rules.introTime;
  s.truckX = 0;
  s.hang = null;
  s.hangX = T.bedLeft + job.bedWidth / 2;
  s.hangAngle = 0;
  s.nextKind = pick(job);
  s.nextTimer = 0.2;
  s.preview = null;
  updateHud();
}

function spawnHang() {
  s.hangAngle = 0; // 向きは荷物ごとにもどす
  s.hang = Wd.makeItem(s.nextKind, s.hangX, H.y, s.hangAngle);
  s.nextKind = pick(s.job);
  s.preview = Wd.makeItem(s.nextKind, 0, 0, 0);
  s.spawnT = 0;
  sfx('spawn');
  placeHang();
}

// 持っている荷物を、位置と向きに合わせて置き直す（画面からはみ出さないように）
function placeHang() {
  const { Body } = globalThis.Matter;
  Body.setAngle(s.hang, s.hangAngle);
  Body.setPosition(s.hang, { x: s.hangX, y: H.y });
  const hw = Wd.halfWidth(s.hang);
  const x = Math.max(hw + 4, Math.min(W - hw - 4, s.hangX));
  if (x !== s.hangX) {
    s.hangX = x;
    Body.setPosition(s.hang, { x, y: H.y });
  }
}

function rotate(dir) {
  if (s.paused || s.phase !== 'play') return;
  s.hangAngle += dir * H.rotStep;
  if (s.hang) { placeHang(); sfx('rotate'); }
}

function dropHang() {
  if (!s.hang) return;
  Wd.addItem(s.world, s.hang);
  s.hang = null;
  s.nextTimer = H.nextDelay;
  sfx('drop');
}

// ---- 一時停止 ----
function pause() {
  if (s.paused || s.phase === 'over' || s.phase === 'broken') return;
  s.paused = true;
  pauseBgm();
  showPauseMenu();
}
function showPauseMenu() {
  showPanel({
    title: t('paused'),
    transparent: true,
    buttons: [
      { label: t('resume'), onClick: resume, primary: true },
      { label: t('settings'), onClick: () => showSettings(showPauseMenu) },
      { label: t('toTitle'), onClick: () => changeScene('title') },
    ],
  });
}
function resume() {
  s.paused = false;
  s.aiming = false;
  resumeBgm();
  hidePanel();
}

function updateHud() {
  hudJob.textContent = t('hudJob', { n: s.jobIndex + 1, of: JOBS.length });
  hudScore.textContent = t('score', { score: s.score });
}

// ---- 1ステップの処理 ----
function handleInput(dt) {
  // ポインター：押したら狙う、動かして位置、離したら落とす。マウスは押さなくても動かすだけで位置が変わる
  if (pointer.justPressed) s.aiming = true;
  const moved = pointer.x !== s.lastPX;
  s.lastPX = pointer.x;
  if (pointer.down || (moved && !s.touch)) s.hangX = pointer.x;
  const dir = (isDown('right') ? 1 : 0) - (isDown('left') ? 1 : 0);
  if (dir) s.hangX += dir * H.keySpeed * dt;
  if (wasPressed('rotL')) rotate(-1);
  if (wasPressed('rotR')) rotate(1);
  if (s.hang) placeHang();
  const release = pointer.justReleased && s.aiming;
  if (pointer.justReleased) s.aiming = false;
  if (s.hang && (release || wasPressed('action'))) dropHang();
}

function updateWorld(dt) {
  const w = s.world;
  Wd.step(w, dt);
  const P = CONFIG.physics;
  let top = Infinity;
  let stable = true;
  for (let i = w.items.length - 1; i >= 0; i--) {
    const b = w.items[i];
    if (b.position.y > T.bedTop + T.offY || b.position.x < -80 || b.position.x > W + 80) {
      fell(b);
      continue;
    }
    if (b.speed > P.settleSpeed || Math.abs(b.angularVelocity) > P.settleAngular) stable = false;
    if (b.speed < 1) top = Math.min(top, b.bounds.min.y);
  }
  s.height = top === Infinity ? 0 : T.bedTop - top;
  if (s.drops >= CONFIG.rules.maxDrops) {
    sfx('over');
    stopBgm();
    s.phase = 'over';
    s.overTimer = CONFIG.feel.overDelay;
    return;
  }
  const reached = s.height >= s.job.target;
  if (reached && stable && w.items.length > 0) {
    // 止まっている間「ちっ、ちっ」。出発に近づくほど少し高く
    const S = CONFIG.sound;
    const tick = Math.floor(s.hold / S.holdTickEvery);
    if (s.hold === 0 || Math.floor((s.hold + dt) / S.holdTickEvery) > tick) sfx('hold', 1, { pitch: 1 + S.holdTickRise * Math.min(1, s.hold / CONFIG.rules.holdTime) });
    s.hold += dt;
  } else s.hold = 0;
  if (s.hold >= CONFIG.rules.holdTime) depart();
}

// 荷台から落ちた荷物：取り除いて、落とした数を増やす
function fell(b) {
  Wd.removeItem(s.world, b);
  s.drops++;
  sfx('fall');
  if (s.drops === CONFIG.rules.maxDrops - 1) sfx('warn', 1, { delay: CONFIG.sound.warnDelay }); // あと1つで失敗
  shake(CONFIG.feel.shake, CONFIG.feel.shakeTime);
  hitStop(CONFIG.feel.fallStop);
  const x = Math.max(60, Math.min(W - 60, b.position.x));
  burst(x, T.groundY - 10, CONFIG.colors.particle, CONFIG.feel.particles);
  s.floats.push({ text: t('fell'), x, y: T.groundY - 40, age: 0 });
  // 落ちた場所に ✕ の印をしばらく残す（何が原因で失敗したか分かるように）
  s.marks.push({ x, age: 0 });
}

function depart() {
  const S = CONFIG.score;
  const spare = CONFIG.rules.maxDrops - s.drops;
  const gain = S.perJob * (s.jobIndex + 1) + spare * S.perSpare + s.world.items.length * S.perItem;
  s.score += gain;
  s.lastGain = gain;
  if (s.drops === 0) s.perfect++;
  s.phase = 'depart';
  s.truckX = 0;
  s.hang = null;
  sfx('depart');
  sfx('engine');
  sfx('departTune', 1, { delay: CONFIG.sound.departTuneDelay });
  s.exhaust = 0;
  // 紙ふぶき
  const F = CONFIG.feel;
  for (const c of F.confetti) burst(W / 2, T.bedTop - s.job.target, c, Math.ceil(F.departConfetti / F.confetti.length), 340);
  // 図鑑：荷台に載っている荷物を記録。初めての荷物は知らせる
  const fresh = addDelivered(s.world.items.map((b) => b.kind));
  s.freshSound = fresh.length > 0;
  fresh.forEach((k, i) => s.floats.push({ text: t('zukanNew', { name: t('itemNames')[k] }), x: W / 2, y: 420 + i * 30, age: -i * 0.2, color: CONFIG.colors.targetOk }));
  updateHud();
}

// 出発の演出の途中：排気の煙、初めての荷物の音
function departFx(dt) {
  const F = CONFIG.feel;
  const p = s.truckX / T.driveTime;
  s.exhaust -= dt;
  if (s.exhaust <= 0) {
    s.exhaust = F.exhaustEvery;
    burst(s.world.bedLeft + p * p * (W + 120) + 6, T.groundY - 22, F.exhaust, 2, 60);
  }
  if (s.freshSound && p > 0.45) { s.freshSound = false; sfx('zukanNew'); }
}

function finish(cleared) {
  stopBgm();
  if (cleared) { s.score += CONFIG.score.clearBonus; sfx('clear'); }
  changeScene('gameover', { score: s.score, cleared, job: s.jobIndex + 1, jobs: JOBS.length, perfect: s.perfect });
}

export const play = {
  enter() {
    s = { score: 0, perfect: 0, floats: [], paused: false, aiming: false, lastPX: pointer.x, touch: isTouchDevice(), landCool: 0, roadShift: 0, marks: [], spawnT: 1, exhaust: 0, freshSound: false };
    playBgm('play');
    resetFx();
    clearUI();
    hudJob = el('span', { 'aria-live': 'off' });
    hudScore = el('span', { 'aria-live': 'off' });
    const bar = el('div', { class: 'actions' }, [
      button(t('rotL'), () => rotate(-1)),
      button(t('rotR'), () => rotate(1)),
    ]);
    setHud(el('div', { class: 'hud' }, [hudJob, hudScore, button('II', pause, { ariaLabel: t('pause') })]), bar);
    if (!Wd.hasPhysics()) {
      s.phase = 'broken';
      showPanel({ title: t('title'), lines: [t('noPhysics')], buttons: [{ label: t('toTitle'), onClick: () => changeScene('title'), primary: true }] });
      return;
    }
    startJob(0);
  },
  exit() { clearUI(); },
  onHide() { pause(); },

  update(dt) {
    if (s.phase === 'broken') return;
    if (s.paused) {
      if (wasPressed('pause')) resume();
      return;
    }
    if (wasPressed('pause')) { pause(); return; }
    const stopped = updateFx(dt);
    s.landCool -= dt;
    s.spawnT += dt;
    for (const m of s.marks) m.age += dt;
    s.marks = s.marks.filter((m) => m.age < CONFIG.feel.markTime);
    for (const f of s.floats) f.age += dt;
    s.floats = s.floats.filter((f) => f.age < (f.color ? 1.8 : 1.2));

    if (s.phase === 'over') {
      s.overTimer -= dt;
      if (s.overTimer <= 0) finish(false);
      return;
    }
    if (s.phase === 'depart') {
      s.truckX += dt;
      s.roadShift -= dt * 300;
      departFx(dt);
      if (s.truckX >= T.driveTime) {
        if (s.jobIndex + 1 >= JOBS.length) finish(true);
        else startJob(s.jobIndex + 1);
      }
      return;
    }
    // play
    if (s.intro > 0) s.intro -= dt;
    if (!s.hang) {
      s.nextTimer -= dt;
      if (s.nextTimer <= 0) spawnHang();
    }
    handleInput(dt);
    if (!stopped) updateWorld(dt);
  },

  draw(ctx) {
    drawPlay(ctx, s);
  },
};
