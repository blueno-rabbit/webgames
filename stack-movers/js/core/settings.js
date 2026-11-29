// プレイヤーの設定（効果音と BGM の ON/OFF、揺れ・点滅を弱める）。保存できない環境ではその場限りになる。
import { load, save } from './storage.js';

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const defaults = {
  sound: true, // 効果音
  bgm: true,
  reduceEffects: prefersReducedMotion(),
};

export const settings = { ...defaults, ...load('settings', {}) };

export function setSetting(key, value) {
  settings[key] = value;
  save('settings', settings);
}
