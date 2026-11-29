// 効果音と BGM を Web Audio で合成する。ファイルは使わない。
// ブラウザの制限により、ユーザーの操作（クリック・キー・タップ）の後でないと鳴らない。
// main.js が最初の操作で unlockAudio() を呼ぶ。それより前に playBgm() された曲は、そのとき流れ始める。
import { CONFIG } from '../config.js';
import { settings } from './settings.js';

let ctx = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    if (bgmName && !timer) startBgm();
  } catch {
    ctx = null;
  }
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

// 効果音のプリセット。新しい音はここに足す。
// type: 波形 / from,to: 周波数(Hz)の変化 / dur: 長さ(秒) / vol: 音量(0〜1) / noise: ざらっとした音を重ねる
// notes: 続けて鳴らす音の並び（[周波数, 始まるまでの秒, 長さ]）。短い曲のような音に使う
// このゲームでの変更（template からの差分）：notes と、sfx の音量の倍率（第2引数）を足した
export const SFX = {
  click: { type: 'square', from: 660, to: 880, dur: 0.05, vol: 0.12 },
  start: { type: 'triangle', notes: [[523, 0, 0.09], [659, 0.08, 0.09], [784, 0.16, 0.16]], vol: 0.18 },
  score: { type: 'sine', from: 880, to: 1320, dur: 0.09, vol: 0.12 },
  hit: { type: 'sawtooth', from: 260, to: 50, dur: 0.4, vol: 0.22, noise: true },
  // このゲームで足した音
  spawn: { type: 'sine', from: 700, to: 900, dur: 0.06, vol: 0.06 },          // 次の荷物が出てきた
  drop: { type: 'sine', from: 520, to: 260, dur: 0.14, vol: 0.12 },           // 手を離した（ひゅっ）
  land: { type: 'triangle', from: 170, to: 80, dur: 0.1, vol: 0.16, noise: true },      // 軽く着地（ことっ）
  landHeavy: { type: 'triangle', from: 120, to: 45, dur: 0.2, vol: 0.26, noise: true }, // 強く着地（どすん）
  rotate: { type: 'square', from: 500, to: 620, dur: 0.04, vol: 0.08 },
  fall: { type: 'sawtooth', from: 360, to: 70, dur: 0.45, vol: 0.18, noise: true },     // 荷台から落ちた（ひゅー、どさっ）
  hold: { type: 'sine', from: 880, to: 880, dur: 0.08, vol: 0.08 },           // 出発ラインに届いた（ぴっ）
  depart: { type: 'square', notes: [[523, 0, 0.14], [415, 0.16, 0.24]], vol: 0.12 },    // 出発のクラクション（ぷっぷー）
  engine: { type: 'sawtooth', from: 70, to: 140, dur: 0.9, vol: 0.07, noise: true },    // 走り出すエンジン
  zukanNew: { type: 'sine', notes: [[1047, 0, 0.1], [1319, 0.09, 0.1], [1568, 0.18, 0.22]], vol: 0.12 }, // 図鑑に追加
  clear: { type: 'triangle', notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]], vol: 0.2 },
  over: { type: 'triangle', notes: [[440, 0, 0.18], [370, 0.18, 0.18], [294, 0.36, 0.4]], vol: 0.18 },
  record: { type: 'sine', notes: [[1568, 0, 0.08], [2093, 0.08, 0.2]], vol: 0.1 },
};

function tone(type, f1, f2, t, dur, vol, out) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  gain.connect(out);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
  osc.connect(gain);
  osc.start(t);
  osc.stop(t + dur + 0.02);
  return gain;
}

/** 効果音を鳴らす。scale は音量の倍率（強さで変えるときに使う） */
export function sfx(name, scale = 1) {
  if (!ctx || !settings.sound || ctx.state !== 'running') return;
  const p = SFX[name];
  if (!p) return;
  try {
    const t = ctx.currentTime;
    const vol = Math.min(1, p.vol * scale);
    if (p.notes) {
      for (const [f, at, dur] of p.notes) tone(p.type, f, f, t + at, dur, vol, ctx.destination);
      return;
    }
    const gain = tone(p.type, p.from, p.to, t, p.dur, vol, ctx.destination);
    if (p.noise) {
      const len = Math.floor(ctx.sampleRate * p.dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      src.start(t);
    }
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
    setTimeout(() => { try { g.disconnect(); } catch { /* 何もしない */ } }, 400);
  }
  bgmGain = null;
}

function startBgm() {
  stopScheduler();
  const song = CONFIG.bgm?.[bgmName];
  if (!song || bgmPaused || !settings.bgm || !ctx) return;
  try {
    bgmGain = ctx.createGain();
    bgmGain.gain.value = song.volume ?? 0.08;
    bgmGain.connect(ctx.destination);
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
      const freq = tr.notes[stepIndex % tr.notes.length];
      if (freq) playNote(freq, tr, nextTime, stepDur * (tr.len ?? 1));
    }
    stepIndex++;
    nextTime += stepDur;
  }
}

function playNote(freq, tr, t, dur) {
  try {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(tr.vol ?? 0.5, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
    g.connect(bgmGain);
    const osc = ctx.createOscillator();
    osc.type = tr.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    // 鳴らなくても続ける
  }
}

// 'C4 . E4 G#4 | A3' のような書き方を周波数の配列にする（. は休み、| は見やすくするための区切り）
function parseSong(name, song) {
  if (!parsed.has(name)) {
    parsed.set(name, song.tracks.map((tr) => ({
      ...tr,
      notes: tr.notes.split(/\s+/).filter((w) => w && w !== '|').map(noteToFreq),
    })));
  }
  return parsed.get(name);
}

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteToFreq(word) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(word);
  if (!m) return 0; // 休み（. など）
  const midi = 12 * (Number(m[3]) + 1) + SEMITONE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}
