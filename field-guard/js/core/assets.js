// 画像の読み込み。CONFIG.images に { 名前: 'assets/xxx.png' } を登録して使う。
// 読み込めなかった画像があってもゲームは止めず、drawImageOr の代わりの描画（図形）を使う。

const images = {};

/** すべての画像を読み込む。失敗したものは警告を出して飛ばす */
export function loadImages(manifest = {}) {
  const jobs = Object.entries(manifest).map(([name, src]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { images[name] = img; resolve(); };
    img.onerror = () => { console.warn(`画像を読み込めませんでした: ${name} (${src})`); resolve(); };
    img.src = src;
  }));
  return Promise.all(jobs);
}

/** 読み込めた画像を返す。なければ null */
export function getImage(name) {
  return images[name] ?? null;
}

/**
 * 画像を描く。画像がなければ fallback(ctx) を呼んで図形で描く。
 * x, y は左上の座標。w, h を省略すると画像の元の大きさで描く。
 */
export function drawImageOr(ctx, name, x, y, w, h, fallback) {
  const img = images[name];
  if (img) {
    ctx.drawImage(img, x, y, w ?? img.width, h ?? img.height);
  } else if (fallback) {
    fallback(ctx);
  }
}
