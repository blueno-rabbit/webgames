// 効果音と BGM を Web Audio で合成する。ファイルは使わない。
// ブラウザの制限により、ユーザーの操作（クリック・キー・タップ）の後でないと鳴らない。
// main.js が最初の操作で unlockAudio() を呼ぶ。それより前に playBgm() された曲は、そのとき流れ始める。
// このゲームでの変更（template からの差分。音響部、2026-11-29）：
//   ・楽器（pluck / marimba / pad / bass / kick / shaker / rim）と和音（C4+E4+G4）
//   ・効果音を「重ねる音（layers）」で作る。フィルター、音程のゆらぎ（jitter）、続けて鳴るときの間引き（gap）
//   ・全体の音量（CONFIG.sound.master）と、大きくなりすぎないためのリミッター
//   ・sfx(name, scale, { pitch, delay })
import { CONFIG } from '../config.js';
import { settings } from './settings.js';

let ctx = null;
let master = null;   // すべての音はここを通る（リミッター → スピーカー）
let noiseBuf = null; // ざらっとした音のもと（1秒ぶんを使い回す）

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      setupMaster();
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    if (bgmName && !timer) startBgm();
  } catch {
    ctx = null;
  }
}

function setupMaster() {
  const S = CONFIG.sound;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = S.limiter.threshold;
  comp.knee.value = 6;
  comp.ratio.value = S.limiter.ratio;
  comp.attack.value = 0.003;
  comp.release.value = 0.2;
  comp.connect(ctx.destination);
  master = ctx.createGain();
  master.gain.value = S.master;
  master.connect(comp);
  const len = ctx.sampleRate;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}

// タブが隠れている間は、効果音も BGM も止める
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  try {
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  } catch {
    // 止められなくてもゲームは続ける
  }
});

// ---- 音を作る部品 ----

// 1つの音（発振器かノイズ）。v: { wave, from, to, at, dur, vol, attack, detune, filter: [種類, Hz, Q, 終わりのHz] }
function voice(v, t0, pitch, out) {
  const t = t0 + (v.at ?? 0);
  const dur = v.dur;
  const g = ctx.createGain();
  const atk = Math.min(v.attack ?? 0.004, dur * 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v.vol), t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let head = g;
  if (v.filter) {
    const f = ctx.createBiquadFilter();
    f.type = v.filter[0];
    f.frequency.setValueAtTime(v.filter[1], t);
    if (v.filter[3]) f.frequency.exponentialRampToValueAtTime(v.filter[3], t + dur);
    f.Q.value = v.filter[2] ?? 0.7;
    f.connect(g);
    head = f;
  }
  g.connect(out);
  let src;
  if (v.wave === 'noise') {
    src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.start(t, Math.random() * 0.5);
  } else {
    src = ctx.createOscillator();
    src.type = v.wave ?? 'sine';
    if (v.detune) src.detune.value = v.detune;
    src.frequency.setValueAtTime(v.from * pitch, t);
    if (v.to && v.to !== v.from) src.frequency.exponentialRampToValueAtTime(Math.max(1, v.to * pitch), t + dur);
    src.start(t);
  }
  src.connect(head);
  src.stop(t + dur + 0.05);
}

// 楽器。BGM とジングルで使う。f: 周波数、dur: 音の長さ（秒）
const INST = {
  // はじく音（ウクレレのような）
  pluck: (f, dur, vol) => [
    { wave: 'triangle', from: f, dur: Math.min(0.9, dur + 0.3), vol, filter: ['lowpass', 2600] },
    { wave: 'sine', from: f * 2, dur: 0.18, vol: vol * 0.25 },
  ],
  // 木をたたく音（マリンバのような）
  marimba: (f, dur, vol) => [
    { wave: 'sine', from: f, dur: Math.min(0.6, dur + 0.25), vol },
    { wave: 'sine', from: f * 4, dur: 0.05, vol: vol * 0.18 },
  ],
  // 後ろで静かに鳴る和音
  pad: (f, dur, vol) => [
    { wave: 'triangle', from: f, dur, vol, attack: 0.18, detune: -6, filter: ['lowpass', 1100] },
    { wave: 'triangle', from: f, dur, vol, attack: 0.18, detune: 6, filter: ['lowpass', 1100] },
  ],
  bass: (f, dur, vol) => [
    { wave: 'sine', from: f, dur: dur * 0.95, vol, attack: 0.01 },
    { wave: 'triangle', from: f, dur: dur * 0.6, vol: vol * 0.3, attack: 0.01, filter: ['lowpass', 600] },
  ],
  kick: (f, dur, vol) => [{ wave: 'sine', from: 130, to: 45, dur: 0.16, vol }],
  shaker: (f, dur, vol) => [{ wave: 'noise', dur: 0.045, vol, attack: 0.008, filter: ['highpass', 6500] }],
  rim: (f, dur, vol) => [
    { wave: 'noise', dur: 0.05, vol, filter: ['bandpass', 1800, 3] },
    { wave: 'triangle', from: 760, dur: 0.03, vol: vol * 0.5 },
  ],
  // 昔の書き方（type だけ）のための、ふつうの音
  lead: (f, dur, vol, type) => [{ wave: type ?? 'triangle', from: f, dur: dur * 0.95, vol, attack: 0.01 }],
};

function playInst(name, freqs, t, dur, vol, out, type) {
  const make = INST[name] ?? INST.lead;
  const each = freqs.length > 1 ? vol / Math.sqrt(freqs.length) : vol; // 和音は1音ずつ少し小さく
  for (const f of freqs) for (const v of make(f, dur, each, type)) voice(v, t, 1, out);
}

// ---- 効果音 ----
// layers: 重ねる音（voice の形）。inst + notes: 楽器で鳴らす短いフレーズ（[音, 始まり秒, 長さ秒]。音は 'C5' や 'C4+E4+G4'）
// vol: 全体の音量 / jitter: 鳴るたびに音程を少し変える割合 / gap: これより短い間隔では続けて鳴らさない（秒）
export const SFX = {
  click: { vol: 0.5, layers: [{ wave: 'triangle', from: 950, to: 720, dur: 0.045, vol: 0.16 }] },
  start: { inst: 'marimba', vol: 0.22, notes: [['C5', 0, 0.1], ['G5', 0.09, 0.2]] },
  // 次の荷物が出てきた（ぽん）
  spawn: { vol: 0.5, jitter: 0.04, layers: [{ wave: 'sine', from: 420, to: 820, dur: 0.07, vol: 0.12 }] },
  // 手を離した（ひゅっ）
  drop: { vol: 0.5, jitter: 0.05, layers: [
    { wave: 'noise', dur: 0.16, vol: 0.12, filter: ['bandpass', 1600, 1.2, 500] },
    { wave: 'sine', from: 560, to: 300, dur: 0.12, vol: 0.05 },
  ] },
  // 回した（かちっ）
  rotate: { vol: 0.5, jitter: 0.05, gap: 0.05, layers: [
    { wave: 'triangle', from: 1250, to: 950, dur: 0.03, vol: 0.12 },
    { wave: 'noise', dur: 0.02, vol: 0.06, filter: ['highpass', 3000] },
  ] },
  // 着地：材質ごと（CONFIG.sound.material で荷物と結びつける）
  landWood: { vol: 0.6, jitter: 0.06, layers: [   // ごとっ
    { wave: 'sine', from: 150, to: 75, dur: 0.13, vol: 0.4 },
    { wave: 'triangle', from: 340, to: 230, dur: 0.06, vol: 0.18, filter: ['lowpass', 1400] },
    { wave: 'noise', dur: 0.05, vol: 0.12, filter: ['lowpass', 900] },
  ] },
  landBox: { vol: 0.6, jitter: 0.06, layers: [    // ぼそっ
    { wave: 'noise', dur: 0.12, vol: 0.3, filter: ['lowpass', 650] },
    { wave: 'sine', from: 115, to: 70, dur: 0.1, vol: 0.28 },
  ] },
  landSoft: { vol: 0.6, jitter: 0.05, layers: [   // ふさっ
    { wave: 'noise', dur: 0.17, vol: 0.22, attack: 0.02, filter: ['lowpass', 420] },
    { wave: 'sine', from: 90, to: 60, dur: 0.11, vol: 0.16, attack: 0.01 },
  ] },
  landHard: { vol: 0.6, jitter: 0.06, layers: [   // こんっ
    { wave: 'sine', from: 620, to: 540, dur: 0.09, vol: 0.18 },
    { wave: 'triangle', from: 1240, to: 1150, dur: 0.04, vol: 0.06 },
    { wave: 'sine', from: 140, to: 80, dur: 0.08, vol: 0.22 },
  ] },
  landBounce: { vol: 0.6, jitter: 0.08, layers: [ // ぼよん
    { wave: 'sine', from: 170, to: 330, dur: 0.13, vol: 0.3 },
  ] },
  // 強い着地に重ねる、低い「どすん」
  thud: { vol: 0.6, layers: [
    { wave: 'sine', from: 95, to: 38, dur: 0.24, vol: 0.45 },
    { wave: 'noise', dur: 0.14, vol: 0.16, filter: ['lowpass', 380] },
  ] },
  // 荷台から落ちた（ひゅー、どさっ）
  fall: { vol: 0.6, layers: [
    { wave: 'sine', from: 900, to: 320, dur: 0.32, vol: 0.09 },
    { wave: 'sine', from: 100, to: 38, at: 0.3, dur: 0.3, vol: 0.45 },
    { wave: 'noise', at: 0.3, dur: 0.2, vol: 0.2, filter: ['lowpass', 500] },
  ] },
  // あと1つ落とすと失敗（注意）
  warn: { inst: 'marimba', vol: 0.3, notes: [['D5', 0, 0.12], ['A4', 0.14, 0.22]] },
  // 出発ラインに届いて止まっている間（ちっ、ちっ）。pitch で少しずつ高くする
  hold: { vol: 0.5, gap: 0.12, layers: [{ wave: 'sine', from: 1046, dur: 0.05, vol: 0.09 }] },
  // 出発のクラクション（ぷっぷー）
  depart: { vol: 0.5, layers: [
    { wave: 'square', from: 523, dur: 0.13, vol: 0.1, attack: 0.01, filter: ['lowpass', 1600] },
    { wave: 'square', from: 528, dur: 0.13, vol: 0.06, attack: 0.01, filter: ['lowpass', 1600] },
    { wave: 'square', from: 440, at: 0.17, dur: 0.26, vol: 0.1, attack: 0.01, filter: ['lowpass', 1600] },
    { wave: 'square', from: 444, at: 0.17, dur: 0.26, vol: 0.06, attack: 0.01, filter: ['lowpass', 1600] },
  ] },
  // 走り出すエンジン（ぶろろ）
  engine: { vol: 0.5, layers: [
    { wave: 'sawtooth', from: 52, to: 105, dur: 1.0, vol: 0.12, attack: 0.08, filter: ['lowpass', 380] },
    { wave: 'noise', dur: 0.9, vol: 0.06, attack: 0.1, filter: ['lowpass', 300] },
  ] },
  // 出発のフレーズ（クラクションのあと）
  departTune: { inst: 'marimba', vol: 0.22, notes: [['C5', 0, 0.09], ['E5', 0.1, 0.09], ['G5', 0.2, 0.09], ['A5', 0.3, 0.16], ['G5', 0.48, 0.3], ['C3+G3', 0.48, 0.3]] },
  zukanNew: { inst: 'marimba', vol: 0.2, notes: [['G5', 0, 0.1], ['C6', 0.09, 0.1], ['E6', 0.18, 0.3]] },
  record: { inst: 'marimba', vol: 0.2, notes: [['E5', 0, 0.08], ['G5', 0.08, 0.08], ['C6', 0.16, 0.35]] },
  // 全件クリア
  clear: { inst: 'pluck', vol: 0.3, notes: [
    ['G4', 0, 0.12], ['C5', 0.12, 0.12], ['E5', 0.24, 0.12], ['G5', 0.36, 0.2],
    ['E5', 0.58, 0.1], ['G5', 0.7, 0.1], ['C6', 0.82, 0.8],
    ['C3', 0, 0.36], ['G2', 0.36, 0.36], ['C3', 0.82, 0.8], ['C4+E4+G4', 0.82, 0.8],
  ] },
  // 失敗（がっかりさせすぎない、やさしい下り）
  over: { inst: 'pluck', vol: 0.26, notes: [
    ['E5', 0, 0.18], ['D5', 0.18, 0.18], ['C5', 0.36, 0.18], ['A4', 0.54, 0.3], ['G4', 0.84, 0.3], ['C5', 1.14, 0.6],
    ['A2', 0, 0.5], ['F2', 0.54, 0.3], ['G2', 0.84, 0.3], ['C3', 1.14, 0.6],
  ] },
};

const lastPlayed = {};

/** 効果音を鳴らす。scale は音量の倍率、pitch は音程の倍率、delay は鳴り始めるまでの秒 */
export function sfx(name, scale = 1, { pitch = 1, delay = 0 } = {}) {
  if (!ctx || !master || !settings.sound || ctx.state !== 'running') return;
  const p = SFX[name];
  if (!p) return;
  try {
    const now = ctx.currentTime;
    if (p.gap && now - (lastPlayed[name] ?? -1) < p.gap) return;
    lastPlayed[name] = now;
    const t = now + delay;
    const vol = Math.min(1, (p.vol ?? 0.5) * scale * CONFIG.sound.sfx);
    const pt = pitch * (1 + (Math.random() * 2 - 1) * (p.jitter ?? 0));
    const out = ctx.createGain();
    out.gain.value = vol;
    out.connect(master);
    if (p.notes) {
      for (const [n, at, dur] of p.notes) playInst(p.inst, chord(n).map((f) => f * pt), t + at, dur, 1, out);
    } else {
      for (const v of p.layers) voice(v, t, pt, out);
    }
    setTimeout(() => { try { out.disconnect(); } catch { /* 何もしない */ } }, (delay + 3) * 1000);
  } catch {
    // 音が鳴らなくてもゲームは続ける
  }
}

// ---- BGM ----
// 曲は config.js の bgm に書く。シーンの enter で playBgm('曲の名前')、止めるときは stopBgm()。
// 一時停止のときは pauseBgm() / resumeBgm()（曲の名前を覚えたまま止める）。

let bgmName = '';     // 流したい曲（音がまだ使えない間も覚えておく）
let bgmPaused = false;
let timer = null;
let bgmGain = null;
let stepIndex = 0;
let nextTime = 0;
const parsed = new Map(); // 曲の名前 → 音符を周波数の配列にしたトラック

/** 曲を流す。同じ曲が流れていれば何もしない */
export function playBgm(name) {
  if (name === bgmName && !bgmPaused && timer) return;
  bgmName = name;
  bgmPaused = false;
  startBgm();
}

export function stopBgm() {
  bgmName = '';
  stopScheduler();
}

export function pauseBgm() {
  bgmPaused = true;
  stopScheduler();
}

export function resumeBgm() {
  if (!bgmPaused) return;
  bgmPaused = false;
  startBgm();
}

/** 設定の BGM の ON/OFF を変えたときに呼ぶ */
export function refreshBgm() {
  startBgm();
}

function stopScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (bgmGain && ctx) {
    const g = bgmGain;
    try {
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, 0.04); // ぷつっと切れないよう、すばやく小さくする
    } catch {
      // 何もしない
    }
    setTimeout(() => { try { g.disconnect(); } catch { /* 何もしない */ } }, 1500);
  }
  bgmGain = null;
}

function startBgm() {
  stopScheduler();
  const song = CONFIG.bgm?.[bgmName];
  if (!song || bgmPaused || !settings.bgm || !ctx || !master) return;
  try {
    bgmGain = ctx.createGain();
    bgmGain.gain.value = song.volume ?? 0.08;
    bgmGain.connect(master);
    stepIndex = 0;
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(scheduleBgm, 25);
    scheduleBgm();
  } catch {
    stopScheduler();
  }
}

// 少し先（0.12秒）までの音符を予約する。タブが隠れて遅れたら、たまった分は鳴らさずに飛ばす
function scheduleBgm() {
  const song = CONFIG.bgm?.[bgmName];
  if (!song || !ctx || !bgmGain) return;
  const stepDur = 60 / song.bpm / (song.stepsPerBeat ?? 2);
  const tracks = parseSong(bgmName, song);
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.02;
  while (nextTime < ctx.currentTime + 0.12) {
    for (const tr of tracks) {
      const freqs = tr.notes[stepIndex % tr.notes.length];
      if (freqs.length) {
        try {
          playInst(tr.inst, freqs, nextTime, stepDur * (tr.len ?? 1), tr.vol ?? 0.5, bgmGain, tr.type);
        } catch {
          // 鳴らなくても続ける
        }
      }
    }
    stepIndex++;
    nextTime += stepDur;
  }
}

// 'C4 . E4 G#4 | A3' のような書き方を周波数の配列にする（. は休み、| は見やすくするための区切り）
// 'C4+E4+G4' は和音。x はドラムなど、音程のない音を鳴らす印
function parseSong(name, song) {
  if (!parsed.has(name)) {
    parsed.set(name, song.tracks.map((tr) => ({
      ...tr,
      notes: tr.notes.split(/\s+/).filter((w) => w && w !== '|').map((w) => (w === 'x' ? [1] : chord(w))),
    })));
  }
  return parsed.get(name);
}

function chord(word) {
  if (typeof word === 'number') return [word];
  return word.split('+').map(noteToFreq).filter((f) => f > 0);
}

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteToFreq(word) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(word);
  if (!m) return 0; // 休み（. など）
  const midi = 12 * (Number(m[3]) + 1) + SEMITONE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}
