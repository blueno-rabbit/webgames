// Canvas を画面に合わせて拡大縮小する（縦横比は保つ）。高解像度画面でもぼやけない。
// ゲームのコードは常に論理解像度（CONFIG.view）の座標で描けばよい。
import { CONFIG } from '../config.js';

export const screen = {
  canvas: null,
  ctx: null,
  scale: 1, // 論理px → CSS px
  dpr: 1,
  width: CONFIG.view.width,
  height: CONFIG.view.height,
};

function resize() {
  const { width: W, height: H } = CONFIG.view;
  const host = screen.canvas.parentElement;
  const cs = getComputedStyle(host);
  const aw = host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ah = host.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const scale = Math.max(0.1, Math.min(aw / W, ah / H));
  const cssW = Math.floor(W * scale);
  const cssH = Math.floor(H * scale);

  screen.scale = scale;
  screen.dpr = Math.min(window.devicePixelRatio || 1, 3);
  screen.canvas.width = Math.round(cssW * screen.dpr);
  screen.canvas.height = Math.round(cssH * screen.dpr);

  const root = document.documentElement.style;
  root.setProperty('--game-w', cssW + 'px');
  root.setProperty('--game-h', cssH + 'px');
  root.setProperty('--ui-scale', String(scale));
}

export function initScreen(canvas) {
  screen.canvas = canvas;
  screen.ctx = canvas.getContext('2d');
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();
}

/** 毎フレームの描画の最初に呼ぶ。論理座標で描けるように変換を設定する */
export function beginFrame() {
  const k = screen.scale * screen.dpr;
  screen.ctx.setTransform(k, 0, 0, k, 0, 0);
  screen.ctx.imageSmoothingEnabled = !CONFIG.pixelArt;
}

/** 画面上の座標（clientX/Y）を論理座標に変換する */
export function toGame(clientX, clientY) {
  const r = screen.canvas.getBoundingClientRect();
  return { x: (clientX - r.left) / screen.scale, y: (clientY - r.top) / screen.scale };
}
