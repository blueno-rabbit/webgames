// プレイ画面の演出：知らせの文、浮かぶ文字、大きな文字、ルールの出来事（f.events）を演出にする。
// v は play.js の画面の状態。
import { CONFIG } from '../config.js';
import { t } from '../texts.js';
import { sfx } from '../core/audio.js';
import { shake, burst, hitStop } from '../core/fx.js';

const L = CONFIG.layout;
// 守り手の種類 → 攻撃の音（core/audio.js の SFX）
const SHOT_SFX = { scarecrow: 'shotScarecrow', ladybug: 'shotLadybug', sprinkler: 'aoeSprinkler', naruko: 'aoeNaruko' };

// ---- 知らせ ----
export function say(v, text) {
  v.msg = text;
  v.msgT = 2.2;
}

export function banner(v, text) {
  v.banner = { text, t: CONFIG.feel.bannerTime };
}

export function float(v, text, x, y, color, size) {
  if (v.floats.length > 30) v.floats.shift();
  v.floats.push({ text, x, y, color, size, age: 0 });
}

// ---- 起きたことを演出にする ----
export function consumeEvents(f, v) {
  for (const e of f.events) {
    if (e.k === 'shot') { v.shots.push({ ...e, life: CONFIG.feel.shotTime }); sfx(SHOT_SFX[e.type] ?? 'shotScarecrow', CONFIG.sound.shotVol); }
    else if (e.k === 'aoe') { v.aoes.push({ ...e, life: 0.3 }); sfx(SHOT_SFX[e.type] ?? 'aoeSprinkler', CONFIG.sound.shotVol); }
    else if (e.k === 'kill') {
      burst(e.x, e.y, CONFIG.pests[e.type].color, CONFIG.feel.particles, 160);
      float(v, `+${e.coin}`, e.x, e.y - 10, CONFIG.colors.good);
      sfx('kill');
      if (e.type === 'boss') {
        // 大物を倒した：大きな粒子、揺れ、一瞬の停止
        burst(e.x, e.y, CONFIG.colors.good, CONFIG.feel.particles * 3, 260);
        shake(CONFIG.feel.shake, CONFIG.feel.shakeTime * 2);
        hitStop(CONFIG.feel.bossHitStop);
        banner(v, t('bossDown'));
        sfx('bossDown');
      }
    } else if (e.k === 'bite') {
      shake(CONFIG.feel.shake, CONFIG.feel.shakeTime);
      float(v, `−${e.n}`, e.x, L.vegY - 30, CONFIG.colors.bad, 20);
      say(v, t('bitten', { name: t(`pest_${e.type}`) }));
      sfx('bite');
    } else if (e.k === 'coin') {
      float(v, `+${e.n}`, e.x, e.y - 26, CONFIG.colors.good);
      sfx('score');
    } else if (e.k === 'boss') {
      banner(v, t('bossCome'));
      shake(CONFIG.feel.shake * 0.6, 0.4);
      sfx('bossCome');
    } else if (e.k === 'waveClear') {
      say(v, t('waveClear', { n: e.n }));
      sfx('waveClear');
    }
  }
  f.events.length = 0;
  if (v.shots.length > 60) v.shots.splice(0, v.shots.length - 60);
  if (v.aoes.length > 30) v.aoes.splice(0, v.aoes.length - 30);
}

export function ageFx(v, dt) {
  for (const list of [v.shots, v.aoes]) {
    for (let i = list.length - 1; i >= 0; i--) { list[i].life -= dt; if (list[i].life <= 0) list.splice(i, 1); }
  }
  for (let i = v.floats.length - 1; i >= 0; i--) { v.floats[i].age += dt; if (v.floats[i].age >= CONFIG.feel.floatTime) v.floats.splice(i, 1); }
  if (v.msgT > 0) v.msgT -= dt;
  if (v.banner) { v.banner.t -= dt; if (v.banner.t <= 0) v.banner = null; }
}
