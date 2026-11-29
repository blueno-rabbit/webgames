// どのゲームでも使う共通のパネル（設定）。
import { t } from '../texts.js';
import { settings, setSetting } from './settings.js';
import { storageAvailable } from './storage.js';
import { el, button, showPanel } from './ui.js';
import { unlockAudio, sfx, refreshBgm } from './audio.js';

/** 設定パネル。onBack で呼び出し元の画面に戻る */
export function showSettings(onBack) {
  const row = (label, key) => {
    const b = button(`${settings[key] ? t('on') : t('off')}`, () => {
      setSetting(key, !settings[key]);
      if (key === 'sound' && settings.sound) { unlockAudio(); sfx('click'); }
      if (key === 'bgm') { unlockAudio(); refreshBgm(); }
      showSettings(onBack); // 表示を更新
      const again = document.querySelector(`[data-setting="${key}"]`);
      again?.focus({ preventScroll: true });
    }, { ariaLabel: `${label}：${settings[key] ? t('on') : t('off')}` });
    b.dataset.setting = key;
    return el('div', { class: 'toggle' }, [el('span', { text: label }), b]);
  };
  const content = el('div', { class: 'buttons' }, [
    row(t('sound'), 'sound'),
    row(t('bgm'), 'bgm'),
    row(t('reduceEffects'), 'reduceEffects'),
  ]);
  const panel = showPanel({
    title: t('settings'),
    lines: [storageAvailable ? '' : { text: t('noStorage'), class: 'muted' }],
    content,
    buttons: [{ label: t('back'), onClick: onBack }],
  });
  // このゲームでの変更：後ろのゲームの絵が見える、明るい紙の背景にする
  panel.classList.add('paper-panel');
}
