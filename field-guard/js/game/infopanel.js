// 置いた守り手の情報パネル（DOM）。タップした守り手の強さの数字と「強化」「売る」「閉じる」を出す。
// 画面の下（トレイと「波をはじめる」の上）に重ねる。ゲームは止めない。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { el, button } from '../core/ui.js';
import { stats, upgradeCost } from './field.js';

const round1 = (n) => Math.round(n * 10) / 10;

/** 守り手の強さを1行の文にする（遊び方の図鑑でも使う） */
export function statsLine(f, type, lv = 1) {
  const b = CONFIG.defenders[type];
  const st = stats(f, type, lv);
  if (b.eco) return t('info_coin', { coin: st.coin, cd: round1(st.cd) });
  let s = t('info_stats', { dmg: round1(st.dmg), cd: round1(st.cd), range: Math.round(st.range) });
  if (st.slow) s += `　${t('info_slow', { n: Math.round((1 - st.slow) * 100) })}`;
  if (b.vsAphid) s += `　${t('info_aphid', { n: b.vsAphid })}`;
  return s;
}

export function createInfoPanel({ onUpgrade, onSell, onClose }) {
  const name = el('p', { class: 'def-name' });
  const line = el('p', { class: 'def-stats' });
  const upBtn = button('', () => onUpgrade(), { primary: true });
  const sellBtn = button('', () => onSell());
  const closeBtn = button(t('close'), () => onClose());
  const root = el('div', { class: 'defpanel', role: 'group', 'aria-live': 'polite' }, [
    name, line, el('div', { class: 'row' }, [upBtn, sellBtn, closeBtn]),
  ]);
  root.hidden = true;
  let last = '';

  return {
    root,
    get open() { return !root.hidden; },
    show() { root.hidden = false; last = ''; },
    hide() {
      if (root.hidden) return;
      root.hidden = true;
      if (root.contains(document.activeElement)) document.activeElement.blur();
    },
    /** 毎フレーム呼ぶ。中身が変わったときだけ書きかえる */
    refresh(f, d) {
      if (root.hidden || !d) return;
      const cost = upgradeCost(f, d);
      const back = Math.floor(d.spent * CONFIG.field.sellRate);
      const key = `${d.type}|${d.lv}|${cost}|${back}|${f.coins}|${f.taken.length}`;
      if (key === last) return;
      last = key;
      name.textContent = `${t(`def_${d.type}`)} Lv${d.lv}　${t(`defInfo_${d.type}`)}`;
      line.textContent = statsLine(f, d.type, d.lv);
      upBtn.textContent = cost === null ? t('btnMax') : t('btnUpgrade', { cost });
      upBtn.disabled = cost === null || f.coins < cost;
      sellBtn.textContent = t('btnSell', { n: back });
    },
  };
}
