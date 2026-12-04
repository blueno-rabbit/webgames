// はたけ守りのルール（DOM なし）。play.js が使い、node での模擬プレイにも使える。
// 状態の変化で起きたこと（攻撃・倒した・食べられた）は f.events に積み、play.js が演出に使う。
import { CONFIG } from '../config.js';

const L = CONFIG.layout;
export const COLS = L.slotX.length;
export const ROWS = L.slotY.length;
export const UPGRADE_KEYS = Object.keys(CONFIG.upgrades);

export function createField(rng = Math.random) {
  const slots = [];
  for (let c = 0; c < COLS; c++) slots.push(new Array(ROWS).fill(null));
  return {
    rng,
    coins: CONFIG.field.startCoins,
    veg: CONFIG.field.vegMax,
    score: 0,
    wave: 0,            // これから（または今）守る波の番号（0 から）
    phase: 'prep',      // prep：波の前 / wave：波の最中 / choose：強化を選ぶ / over / clear
    slots,
    pests: [],
    queue: [],          // これから出す害虫 { type, at }
    waveTime: 0,
    choices: [],
    taken: [],          // 選んだ強化（同じものを何度でも選べる）
    mods: { dmg: {}, cd: {}, range: {}, allDmg: 0, allRange: 0, slowExtra: 0, bounty: 0, discount: 0, sunCoin: 0, pierce: 0 },
    vegHit: new Array(CONFIG.field.vegMax).fill(0), // 野菜ごとの、かじられた揺れの残り時間（演出用）
    events: [],
    bitten: {},        // 害虫の種類ごとに食べられた野菜の数（負けた理由の表示に使う）
    nextId: 1,
  };
}

// ---- 値段と強さ ----
export function placeCost(f, type) {
  return Math.round(CONFIG.defenders[type].cost * (1 - f.mods.discount));
}

export function upgradeCost(f, d) {
  const up = CONFIG.defenders[d.type].up;
  if (d.lv > up.length) return null; // もう強化できない
  return Math.round(up[d.lv - 1] * (1 - f.mods.discount));
}

export function stats(f, type, lv = 1) {
  const b = CONFIG.defenders[type];
  const m = f.mods;
  return {
    dmg: b.dmg * Math.pow(b.upMul, lv - 1) * (1 + (m.dmg[type] ?? 0)) * (1 + m.allDmg),
    cd: b.cd * (1 - (m.cd[type] ?? 0)),
    range: b.range * (1 + (m.range[type] ?? 0) + m.allRange),
    slow: b.slow ? Math.max(0.15, b.slow - m.slowExtra) : 0,
    coin: b.eco ? Math.round(b.coin * Math.pow(b.upMul, lv - 1)) + m.sunCoin : 0,
  };
}

export function slotCenter(c, r) {
  return { x: L.slotX[c], y: L.slotY[r] };
}

// ---- 置く・強化・売る（結果は { ok, reason, cost } ） ----
export function place(f, type, c, r) {
  if (f.phase === 'over' || f.phase === 'clear' || f.phase === 'choose') return { ok: false, reason: 'busy' };
  if (f.slots[c][r]) return { ok: false, reason: 'occupied' };
  const cost = placeCost(f, type);
  if (f.coins < cost) return { ok: false, reason: 'noCoins' };
  f.coins -= cost;
  f.slots[c][r] = { type, lv: 1, spent: cost, cd: 0.2 };
  return { ok: true, cost };
}

export function upgrade(f, c, r) {
  const d = f.slots[c][r];
  if (!d || f.phase === 'over' || f.phase === 'clear' || f.phase === 'choose') return { ok: false, reason: 'busy' };
  const cost = upgradeCost(f, d);
  if (cost === null) return { ok: false, reason: 'maxLevel' };
  if (f.coins < cost) return { ok: false, reason: 'noCoins' };
  f.coins -= cost;
  d.lv += 1;
  d.spent += cost;
  return { ok: true, cost, lv: d.lv };
}

export function sell(f, c, r) {
  const d = f.slots[c][r];
  if (!d || f.phase === 'over' || f.phase === 'clear' || f.phase === 'choose') return { ok: false, reason: 'busy' };
  const back = Math.floor(d.spent * CONFIG.field.sellRate);
  f.coins += back;
  f.slots[c][r] = null;
  return { ok: true, back };
}

// ---- 波 ----
export function startWave(f) {
  if (f.phase !== 'prep') return false;
  const groups = CONFIG.waves[f.wave];
  let at = 0.5;
  f.queue = [];
  for (const [type, count, interval] of groups) {
    for (let i = 0; i < count; i++) {
      f.queue.push({ type, at });
      at += interval;
    }
    at += 1.5; // 組と組のあいだの休み
  }
  f.waveTime = 0;
  f.phase = 'wave';
  return true;
}

function spawn(f, type) {
  const p = CONFIG.pests[type];
  const w = f.wave;
  const hp = p.hp * (1 + CONFIG.wave.hpGrowth * w + CONFIG.wave.hpGrowth2 * w * w);
  const lane = Math.floor(f.rng() * L.laneX.length);
  f.pests.push({ id: f.nextId++, type, lane, x: L.laneX[lane], y: L.spawnY, hp, maxHp: hp, slowT: 0, slowMul: 1, age: 0, hitT: 0 });
  if (type === 'boss') f.events.push({ k: 'boss', lane });
}

function damage(f, p, amount) {
  if (p.hp <= 0) return;
  const armor = Math.max(0, (CONFIG.pests[p.type].armor ?? 0) - f.mods.pierce);
  if (armor) amount = Math.max(amount * 0.2, amount - armor);
  p.hp -= amount;
  p.hitT = CONFIG.feel.hitFlash;
  if (p.hp <= 0) {
    const b = CONFIG.pests[p.type];
    const coin = b.coin + f.mods.bounty;
    f.coins += coin;
    f.score += b.points;
    f.events.push({ k: 'kill', x: p.x, y: p.y, type: p.type, coin, points: b.points });
  }
}

/** 1ステップ進める */
export function step(f, dt) {
  for (let i = 0; i < f.vegHit.length; i++) if (f.vegHit[i] > 0) f.vegHit[i] -= dt;
  if (f.phase !== 'wave') return;
  f.waveTime += dt;

  // 出てくる
  while (f.queue.length && f.queue[0].at <= f.waveTime) spawn(f, f.queue.shift().type);

  // 下る
  for (const p of f.pests) {
    p.age += dt;
    if (p.hitT > 0) p.hitT -= dt;
    if (p.slowT > 0) { p.slowT -= dt; if (p.slowT <= 0) p.slowMul = 1; }
    p.y += CONFIG.pests[p.type].speed * p.slowMul * dt;
    if (p.y >= L.endY && p.hp > 0) {
      const bite = CONFIG.pests[p.type].bite;
      for (let i = Math.max(0, f.veg - bite); i < f.veg; i++) f.vegHit[i] = CONFIG.feel.biteTime;
      f.veg = Math.max(0, f.veg - bite);
      p.hp = 0;
      p.bit = true;
      f.bitten[p.type] = (f.bitten[p.type] ?? 0) + bite;
      f.events.push({ k: 'bite', lane: p.lane, x: p.x, n: bite, type: p.type });
    }
  }

  // 守り手の攻撃
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const d = f.slots[c][r];
      if (!d) continue;
      d.cd -= dt;
      if (d.kick > 0) d.kick -= dt;
      if (d.cd > 0) continue;
      const st = stats(f, d.type, d.lv);
      const b = CONFIG.defenders[d.type];
      const { x, y } = slotCenter(c, r);
      if (b.eco) {
        // ひまわり：コインを出す
        f.coins += st.coin;
        f.events.push({ k: 'coin', x, y, n: st.coin });
        d.cd = st.cd;
        d.kick = CONFIG.feel.kickTime;
        continue;
      }
      const r2 = st.range * st.range;
      let target = null;
      let hitAny = false;
      for (const p of f.pests) {
        if (p.hp <= 0) continue;
        const dx = p.x - x;
        const dy = p.y - y;
        if (dx * dx + dy * dy > r2) continue;
        if (b.aoe) {
          hitAny = true;
          damage(f, p, st.dmg);
          if (st.slow) { p.slowMul = Math.max(CONFIG.pests[p.type].slowMin ?? 0, Math.min(p.slowMul, st.slow)); p.slowT = b.slowTime; }
        } else if (!target || p.y > target.y) {
          target = p; // いちばん野菜に近い害虫をねらう
        }
      }
      if (b.aoe && hitAny) {
        f.events.push({ k: 'aoe', x, y, r: st.range, type: d.type });
        d.cd = st.cd;
        d.kick = CONFIG.feel.kickTime;
      } else if (target) {
        const mul = b.vsAphid && target.type === 'aphid' ? b.vsAphid : 1;
        f.events.push({ k: 'shot', x, y, tx: target.x, ty: target.y, type: d.type });
        damage(f, target, st.dmg * mul);
        d.cd = st.cd;
        d.kick = CONFIG.feel.kickTime;
      }
    }
  }

  // 倒れた・食べ終えた害虫を取り除く
  for (let i = f.pests.length - 1; i >= 0; i--) if (f.pests[i].hp <= 0) f.pests.splice(i, 1);

  if (f.veg <= 0) {
    f.phase = 'over';
    return;
  }

  // 波の終わり
  if (!f.queue.length && !f.pests.length) {
    const n = f.wave + 1;
    f.score += CONFIG.wave.clearPoints * n;
    f.coins += CONFIG.wave.clearCoins;
    f.events.push({ k: 'waveClear', n });
    if (n >= CONFIG.waves.length) {
      f.score += CONFIG.wave.winBonus + CONFIG.wave.vegBonus * f.veg;
      f.phase = 'clear';
    } else {
      f.phase = 'choose';
      f.choices = rollChoices(f);
    }
  }
}

// ---- 強化の3択 ----
export function rollChoices(f) {
  const pool = UPGRADE_KEYS.filter((k) => !(k === 'heal' && f.veg >= CONFIG.field.vegMax));
  const out = [];
  while (out.length < 3 && pool.length) {
    const i = Math.floor(f.rng() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export function applyUpgrade(f, key) {
  if (f.phase !== 'choose') return;
  const v = CONFIG.upgrades[key].value;
  const m = f.mods;
  switch (key) {
    case 'scareDmg': m.dmg.scarecrow = (m.dmg.scarecrow ?? 0) + v; break;
    case 'waterSlow': m.slowExtra += v; break;
    case 'bugSpeed': m.cd.ladybug = Math.min(0.6, (m.cd.ladybug ?? 0) + v); break;
    case 'narukoRange': m.range.naruko = (m.range.naruko ?? 0) + v; break;
    case 'allRange': m.allRange += v; break;
    case 'allDmg': m.allDmg += v; break;
    case 'coins': f.coins += v; break;
    case 'heal': f.veg = Math.min(CONFIG.field.vegMax, f.veg + v); break;
    case 'bounty': m.bounty += v; break;
    case 'discount': m.discount = Math.min(0.6, m.discount + v); break;
    case 'sunCoin': m.sunCoin += v; break;
    case 'pierce': m.pierce += v; break;
  }
  f.taken.push(key);
  f.choices = [];
  f.wave += 1;
  f.phase = 'prep';
}
