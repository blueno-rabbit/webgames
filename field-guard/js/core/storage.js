// 保存処理。localStorage が使えない環境（ブラウザの設定や、枠の中で動くときなど）でも止まらない。
// 動作確認用：URL に #nostorage を付けると「保存できない環境」を再現する。
import { CONFIG } from '../config.js';

const PREFIX = `webgame:${CONFIG.id}:`;
const forcedOff = typeof location !== 'undefined' && location.hash === '#nostorage';

function backend() {
  if (forcedOff) return null;
  try {
    const s = window.localStorage;
    const probe = PREFIX + '__probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

const store = backend();

/** 保存が使えるか（画面に「保存できません」と出すときに使う） */
export const storageAvailable = store !== null;

export function load(key, fallback) {
  if (!store) return fallback;
  try {
    const raw = store.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  if (!store) return false;
  try {
    store.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
