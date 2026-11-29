// シーン（画面）の切り替え。
// シーンは { enter(params), exit(), update(dt), draw(ctx), onHide() } を持つオブジェクト（すべて省略可）。
import { resetInput } from './input.js';

const scenes = {};
let current = null;
let currentName = '';

export function registerScene(name, scene) {
  scenes[name] = scene;
}

export function changeScene(name, params = {}) {
  const next = scenes[name];
  if (!next) throw new Error(`シーン "${name}" は登録されていません`);
  current?.exit?.();
  current = next;
  currentName = name;
  resetInput();
  current.enter?.(params);
}

export function currentSceneName() {
  return currentName;
}

export function updateScene(dt) {
  current?.update?.(dt);
}

export function drawScene(ctx) {
  current?.draw?.(ctx);
}

/** タブが隠れた・ウィンドウからフォーカスが外れたとき（自動の一時停止に使う） */
export function notifyHidden() {
  current?.onHide?.();
}
