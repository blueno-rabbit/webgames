// 製作者の案内と「Xで共有」のリンク（必須機能。docs/content-rules.md「製作者と宣伝」）
// どちらも普通の <a href> で新しいタブに開く（itch.io の枠（iframe）の中で開かないようにするため）。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { el } from './ui.js';

const linkProps = { target: '_blank', rel: 'noopener noreferrer' };

/** 製作者のXアカウントへのリンク。CONFIG.creator.x が空なら null */
export function creatorLink() {
  const handle = CONFIG.creator?.x;
  if (!handle) return null;
  return el('a', {
    class: 'creator',
    href: `https://x.com/${encodeURIComponent(handle)}`,
    ...linkProps,
    text: t('creator', { handle }),
  });
}

/** Xの投稿画面を開くリンク。text に結果などを入れる。ゲームのURL（あれば）と via（製作者）を付ける */
export function shareLink(text) {
  let query = `text=${encodeURIComponent(text)}`;
  if (CONFIG.shareUrl) query += `&url=${encodeURIComponent(CONFIG.shareUrl)}`;
  if (CONFIG.creator?.x) query += `&via=${encodeURIComponent(CONFIG.creator.x)}`;
  return el('a', {
    class: 'btn share',
    href: `https://x.com/intent/post?${query}`,
    ...linkProps,
    text: t('share'),
  });
}
