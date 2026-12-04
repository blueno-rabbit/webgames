// Canvas の上に重ねる DOM の UI。メニューやボタンは Canvas に描かずにここで作る。
// hud レイヤー：プレイ中の表示 / panel レイヤー：タイトル・一時停止などのパネル
import { sfx } from './audio.js';

let hudLayer;
let panelLayer;

export function initUI() {
  const root = document.getElementById('ui');
  hudLayer = el('div', { class: 'layer' });
  panelLayer = el('div', { class: 'layer' });
  root.append(hudLayer, panelLayer);
}

/** 要素を作る小さな関数。text は textContent として入るので HTML は解釈されない */
export function el(tag, props = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) e.append(c);
  return e;
}

export function button(label, onClick, { primary = false, ariaLabel } = {}) {
  return el('button', {
    class: primary ? 'btn primary' : 'btn',
    type: 'button',
    text: label,
    'aria-label': ariaLabel,
    onclick: () => { sfx('click'); onClick(); },
  });
}

/**
 * パネルを表示する。
 * @param {{title?:string, lines?:(string|{text:string,class?:string})[], content?:Node, buttons?:{label:string,onClick:Function,primary?:boolean}[], transparent?:boolean}} opt
 */
export function showPanel({ title, lines = [], content, buttons = [], transparent = false }) {
  const panel = el('div', { class: transparent ? 'panel transparent' : 'panel', role: 'dialog', 'aria-label': title });
  if (title) panel.append(el('h1', { text: title }));
  for (const line of lines) {
    if (!line) continue;
    if (typeof line === 'string') panel.append(el('p', { text: line }));
    else panel.append(el('p', { text: line.text, class: line.class }));
  }
  if (content) panel.append(content);
  if (buttons.length) {
    const box = el('div', { class: 'buttons' });
    for (const b of buttons) box.append(button(b.label, b.onClick, b));
    panel.append(box);
  }
  panelLayer.replaceChildren(panel);
  // キーボードで操作できるよう、最初のボタンにフォーカスする
  panel.querySelector('button')?.focus({ preventScroll: true });
  return panel;
}

export function hidePanel() {
  panelLayer.replaceChildren();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

export function setHud(...nodes) {
  hudLayer.replaceChildren(...nodes);
}

export function clearUI() {
  hudLayer.replaceChildren();
  hidePanel();
}
