// プレイ画面：はたけ守り。ルールは game/field.js、描画は game/draw.js。
// ここは入力（ドラッグ・タップ・長押し・キー）と、HUD・強化の3択・一時停止を受け持つ。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { el, button, setHud, showPanel, hidePanel, clearUI } from '../core/ui.js';
import { showSettings } from '../core/panels.js';
import { changeScene } from '../core/scenes.js';
import { wasPressed, pointer } from '../core/input.js';
import { sfx, playBgm, stopBgm, pauseBgm, resumeBgm } from '../core/audio.js';
import { updateFx, applyShake, drawParticles, resetFx, burst } from '../core/fx.js';
import * as F from '../game/field.js';
import { drawField, trayCenter, defenderLabel } from '../game/draw.js';
import { createInfoPanel } from '../game/infopanel.js';
import { say, float, banner, consumeEvents, ageFx } from '../game/effects.js';

const L = CONFIG.layout;
const DRAG_OFFSET = 30; // ドラッグ中の守り手は指より少し上に出す（指で隠れないように）

let f;      // ルールの状態
let v;      // 画面の状態（カーソル、ドラッグ、演出）
let paused, endTimer, choosing;
let hudInfo, hudScore, infoEl, startBtn, speedBtn, infoPanel, speedIdx = 0, lastHud = '', lastBar = '';

function newView() {
  return { cursor: { c: 1, r: 4 }, selType: null, sel: null, drag: null, hoverSlot: null, press: null, shots: [], aoes: [], floats: [], showCursor: false, msg: '', msgT: 0, banner: null };
}

// ---- 一時停止 ----
function pause() {
  if (paused || f.phase === 'over' || f.phase === 'clear') return;
  paused = true;
  pauseBgm();
  v.drag = null;
  v.press = null;
  closeInfo();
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
  paused = false;
  resumeBgm();
  hidePanel();
  if (f.phase === 'choose') showChoose();
}

// ---- 強化の3択 ----
function showChoose() {
  choosing = true;
  closeInfo();
  const panel = showPanel({
    title: t('chooseTitle', { n: f.wave + 1 }),
    lines: [t('chooseLine')],
    transparent: true,
    buttons: f.choices.map((key, i) => ({ label: t(`up_${key}`), onClick: () => choose(key), primary: i === 0 })),
  });
  panel.classList.add('choose'); // ボタンをそろえた幅で1行に（style.css）
}

function choose(key) {
  F.applyUpgrade(f, key);
  choosing = false;
  hidePanel();
  sfx('pick');
}

// ---- 情報パネル（置いた守り手をタップしたとき） ----
function openInfo(c, r) {
  v.sel = { c, r };
  v.selType = null;
  infoPanel.show();
}

function closeInfo() {
  v.sel = null;
  infoPanel?.hide();
}

function selDefender() {
  return v.sel ? f.slots[v.sel.c][v.sel.r] : null;
}

function toggleSpeed() {
  speedIdx = (speedIdx + 1) % CONFIG.field.speeds.length;
  speedBtn.textContent = `×${CONFIG.field.speeds[speedIdx]}`;
  say(v, t('speedSet', { n: CONFIG.field.speeds[speedIdx] }));
}

function reasonText(reason) {
  return reason === 'noCoins' ? t('noCoins') : reason === 'maxLevel' ? t('maxLevel') : reason === 'occupied' ? t('occupied') : '';
}

// ---- 操作 ----
function tryPlace(type, c, r) {
  const res = F.place(f, type, c, r);
  const { x, y } = F.slotCenter(c, r);
  if (res.ok) { burst(x, y, CONFIG.colors.soilLine, CONFIG.feel.placeParticles, 120); sfx('place'); float(v, `−${res.cost}`, x, y - 24, CONFIG.colors.good); say(v, t('placed', { name: t(`def_${type}`) })); }
  else { sfx('no'); say(v, reasonText(res.reason)); }
}

function tryUpgrade(c, r) {
  const res = F.upgrade(f, c, r);
  const { x, y } = F.slotCenter(c, r);
  if (res.ok) { burst(x, y, CONFIG.colors.good, CONFIG.feel.placeParticles, 140); sfx('upgrade'); float(v, t('upgraded', { lv: res.lv }), x, y - 24, CONFIG.colors.good); say(v, defenderLabel(f, f.slots[c][r])); }
  else { sfx('no'); say(v, reasonText(res.reason)); }
}

function trySell(c, r) {
  const res = F.sell(f, c, r);
  if (!res.ok) return;
  if (v.sel && v.sel.c === c && v.sel.r === r) closeInfo();
  const { x, y } = F.slotCenter(c, r);
  sfx('sell');
  float(v, t('sold', { n: res.back }), x, y - 24, CONFIG.colors.good);
  say(v, t('sold', { n: res.back }));
}

function slotAt(x, y) {
  const half = L.slotSize / 2;
  for (let c = 0; c < F.COLS; c++) {
    if (Math.abs(x - L.slotX[c]) > half) continue;
    for (let r = 0; r < F.ROWS; r++) if (Math.abs(y - L.slotY[r]) <= half) return { c, r };
  }
  return null;
}

function trayAt(x, y) {
  for (let i = 0; i < CONFIG.defenderOrder.length; i++) {
    const p = trayCenter(i);
    if (Math.abs(x - p.x) <= L.trayW / 2 && Math.abs(y - p.y) <= L.trayH / 2) return i;
  }
  return -1;
}

function selectType(type) {
  v.selType = v.selType === type ? null : type;
  if (v.selType) say(v, `${t(`def_${type}`)}：${t('selectHint')}`);
}

function handlePointer(dt) {
  const moved = Math.hypot(pointer.x - pointer.pressX, pointer.y - pointer.pressY) > CONFIG.field.dragStart;
  if (pointer.justPressed) {
    v.showCursor = false;
    // 押した瞬間の位置で判定する（速いドラッグでは update までに指が動いているため）
    const slot = slotAt(pointer.pressX, pointer.pressY);
    const ti = trayAt(pointer.pressX, pointer.pressY);
    if (v.sel && !(slot && slot.c === v.sel.c && slot.r === v.sel.r)) closeInfo(); // ほかの所を押したら情報を閉じる
    if (pointer.button === 2) {
      if (slot && f.slots[slot.c][slot.r]) trySell(slot.c, slot.r); // 右クリックで売る
    } else if (ti >= 0 && !infoPanel.open) {
      v.drag = { type: CONFIG.defenderOrder[ti], x: pointer.x, y: pointer.y, moved: false };
    } else if (slot && f.slots[slot.c][slot.r]) {
      v.press = { c: slot.c, r: slot.r, t: 0, k: 0 };
    } else if (slot && v.selType) {
      tryPlace(v.selType, slot.c, slot.r);
    } else {
      v.selType = null;
    }
  }

  if (v.drag) {
    v.drag.x = pointer.x;
    v.drag.y = pointer.y;
    if (moved) v.drag.moved = true;
    v.hoverSlot = v.drag.moved ? slotAt(pointer.x, pointer.y - DRAG_OFFSET) : null;
  } else {
    v.hoverSlot = v.selType ? slotAt(pointer.x, pointer.y) : null;
  }

  if (v.press && pointer.down) {
    if (moved) v.press = null;
    else {
      v.press.t += dt;
      v.press.k = Math.min(1, v.press.t / CONFIG.field.longPress);
      if (v.press.t >= CONFIG.field.longPress) { trySell(v.press.c, v.press.r); v.press = null; }
    }
  }

  if (pointer.justReleased) {
    if (v.drag) {
      if (v.drag.moved) {
        const slot = slotAt(pointer.x, pointer.y - DRAG_OFFSET);
        if (slot) tryPlace(v.drag.type, slot.c, slot.r);
      } else {
        selectType(v.drag.type); // トレイをタップ → マスをタップで置く
      }
      v.drag = null;
      v.hoverSlot = null;
    }
    if (v.press) {
      openInfo(v.press.c, v.press.r); // 短くタップで情報パネル（強化・売る）
      v.press = null;
    }
  }
}

function handleKeys() {
  const cur = v.cursor;
  const move = (dc, dr) => {
    v.showCursor = true;
    cur.c = Math.max(0, Math.min(F.COLS - 1, cur.c + dc));
    cur.r = Math.max(0, Math.min(F.ROWS - 1, cur.r + dr));
    const d = f.slots[cur.c][cur.r];
    if (d) say(v, defenderLabel(f, d));
  };
  if (wasPressed('left')) move(-1, 0);
  if (wasPressed('right')) move(1, 0);
  if (wasPressed('up')) move(0, -1);
  if (wasPressed('down')) move(0, 1);
  CONFIG.defenderOrder.forEach((type, i) => {
    if (wasPressed(`type${i + 1}`)) { v.showCursor = true; selectType(type); }
  });
  if (wasPressed('action')) {
    v.showCursor = true;
    if (f.slots[cur.c][cur.r]) tryUpgrade(cur.c, cur.r);
    else if (v.selType) tryPlace(v.selType, cur.c, cur.r);
    else say(v, t('selectHint'));
  }
  if (wasPressed('sell') && f.slots[cur.c][cur.r]) trySell(cur.c, cur.r);
  if (wasPressed('start')) startWave();
  if (wasPressed('speed')) toggleSpeed();
}

function startWave() {
  if (!F.startWave(f)) return;
  sfx('waveStart');
  banner(v, t('waveStart', { n: f.wave + 1 }));
}

// ---- HUD ----
function updateHud() {
  // 2行に分けて、どちらの行も改行しない（帯の幅が変わらないように）
  const info = `${t('hudWave', { n: Math.min(f.wave + 1, CONFIG.waves.length), total: CONFIG.waves.length })}　${t('hudVeg', { n: f.veg })}`;
  const info2 = `${t('hudCoins', { n: f.coins })}　${t('score', { score: f.score })}`;
  const key = `${info}|${info2}`;
  if (key !== lastHud) {
    lastHud = key;
    hudInfo.textContent = info;
    hudScore.textContent = info2;
  }
  const left = f.queue.length + f.pests.length;
  const label = f.phase === 'wave' ? t('waveRunning', { n: f.wave + 1, left }) : t('startWave');
  const msg = v.msgT > 0 ? v.msg : '';
  const bar = `${label}|${f.phase}|${msg}`;
  if (bar !== lastBar) {
    lastBar = bar;
    startBtn.textContent = label;
    startBtn.disabled = f.phase !== 'prep';
    infoEl.textContent = msg;
  }
}

export const play = {
  enter() {
    f = F.createField();
    playBgm('play');
    v = newView();
    paused = false;
    choosing = false;
    endTimer = 0;
    lastHud = '';
    lastBar = '';
    resetFx();
    clearUI();
    hudInfo = el('span');
    hudScore = el('span');
    infoEl = el('span', { class: 'info', 'aria-live': 'polite' });
    startBtn = button(t('startWave'), () => { startWave(); startBtn.blur(); }, { primary: true });
    speedIdx = 0;
    speedBtn = button(`×${CONFIG.field.speeds[0]}`, () => { toggleSpeed(); speedBtn.blur(); }, { ariaLabel: t('speed') });
    infoPanel = createInfoPanel({
      onUpgrade: () => { if (v.sel) tryUpgrade(v.sel.c, v.sel.r); },
      onSell: () => { if (v.sel) trySell(v.sel.c, v.sel.r); },
      onClose: closeInfo,
    });
    setHud(
      el('div', { class: 'hud' }, [
        el('span', { class: 'hud-text' }, [hudInfo, el('br'), hudScore]),
        el('span', { class: 'hud-btns' }, [speedBtn, button('II', pause, { ariaLabel: t('pause') })]),
      ]),
      el('div', { class: 'actions' }, [infoEl, startBtn]),
      infoPanel.root,
    );
    updateHud();
  },

  exit() {
    clearUI();
  },

  onHide() {
    pause();
  },

  update(dt) {
    if (paused) {
      if (wasPressed('pause')) resume();
      return;
    }
    if (wasPressed('pause')) { pause(); return; }
    const stopped = updateFx(dt); // 一瞬の停止の間はルールを進めない
    ageFx(v, dt);

    if (f.phase === 'over' || f.phase === 'clear') {
      if (endTimer === 0) { stopBgm(); sfx(f.phase === 'clear' ? 'clear' : 'over'); }
      endTimer += dt;
      if (endTimer >= CONFIG.feel.endDelay) {
        const worst = Object.entries(f.bitten).sort((a, b) => b[1] - a[1])[0];
        changeScene('gameover', { score: f.score, cleared: f.phase === 'clear', wave: f.wave + 1, veg: f.veg, worst });
      }
      return;
    }
    if (f.phase === 'choose') {
      if (!choosing) showChoose();
      return;
    }

    handlePointer(dt);
    handleKeys();
    const n = CONFIG.field.speeds[speedIdx];
    if (!stopped) for (let i = 0; i < n; i++) F.step(f, dt);
    consumeEvents(f, v);
    if (v.sel && !selDefender()) closeInfo();
    infoPanel.refresh(f, selDefender());
    updateHud();
  },

  draw(ctx) {
    ctx.save();
    applyShake(ctx);
    drawField(ctx, f, v);
    drawParticles(ctx);
    ctx.restore();
  },
};
