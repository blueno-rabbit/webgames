// キーボード・マウス・タッチの入力を「アクション」にまとめる。
// isDown('left')  : 押されている間 true
// wasPressed('action') : 押された瞬間だけ true（1回の update で消費される）
// pointer : Canvas 上のポインター（論理座標）
// このゲームでの変更（template からの差分）：
// - 押した瞬間の位置 pressX/pressY と、離した瞬間 justReleased を足した（ドラッグで置くため）
// - pointerup でも位置を記録する（離した位置で置く先を決めるため）
// - ボタンにフォーカスがあるときの Space/Enter は、一時停止以外ボタンに任せる（二重に動かないように）
// - 押したボタン pointer.button（2 = 右クリック）を記録し、Canvas の右クリックメニューを出さない（006：右クリックで売る）
import { CONFIG } from '../config.js';
import { toGame } from './screen.js';

const down = new Set();
const pressed = new Set();

export const pointer = { down: false, x: 0, y: 0, pressX: 0, pressY: 0, button: 0, justPressed: false, justReleased: false };

function isTypingTarget(el) {
  return el && (el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.tagName === 'A');
}

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const action = CONFIG.keys[e.code];
    if (!action) return;
    // ボタンにフォーカスがあるときの Space/Enter はボタンの操作として扱う
    if (action !== 'pause' && (e.code === 'Space' || e.code === 'Enter') && isTypingTarget(e.target)) return;
    e.preventDefault(); // 矢印キーやスペースでページがスクロールしないように
    if (!e.repeat) pressed.add(action);
    down.add(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = CONFIG.keys[e.code];
    if (action) down.delete(action);
  });
  window.addEventListener('blur', () => down.clear());

  const move = (e) => {
    const p = toGame(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
  };
  canvas.addEventListener('pointerdown', (e) => {
    move(e);
    pointer.pressX = pointer.x;
    pointer.pressY = pointer.y;
    pointer.button = e.button ?? 0;
    pointer.down = true;
    pointer.justPressed = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 失敗しても続ける */ }
  });
  canvas.addEventListener('pointermove', move);
  const up = (e) => {
    if (e && e.clientX !== undefined) move(e);
    if (pointer.down) pointer.justReleased = true;
    pointer.down = false;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointercancel', () => { pointer.down = false; });
}

export function isDown(action) {
  return down.has(action);
}

export function wasPressed(action) {
  return pressed.has(action);
}

/** 押された瞬間の情報を消す。ループが update のたびに呼ぶ */
export function endInputStep() {
  pressed.clear();
  pointer.justPressed = false;
  pointer.justReleased = false;
}

/** シーンの切り替え時などに入力をリセットする */
export function resetInput() {
  pressed.clear();
  pointer.justPressed = false;
  pointer.justReleased = false;
}

export function isTouchDevice() {
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}
