// 荷物の図鑑：運んだ（出発のときに荷台に載っていた）荷物の種類ごとの回数を保存する。
import { CONFIG } from '../config.js';
import { load, save } from '../core/storage.js';

export function getCounts() {
  return load('zukan', {});
}

export function foundCount(counts = getCounts()) {
  return CONFIG.zukanOrder.filter((k) => (counts[k] ?? 0) > 0).length;
}

/** 運んだ荷物を記録する。初めて運んだ種類の配列を返す */
export function addDelivered(kinds) {
  const counts = getCounts();
  const fresh = [];
  for (const k of kinds) {
    if (!counts[k]) fresh.includes(k) || fresh.push(k);
    counts[k] = (counts[k] ?? 0) + 1;
  }
  save('zukan', counts);
  return fresh;
}
