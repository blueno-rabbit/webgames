// 効果音と BGM を Web Audio で合成する。ファイルは使わない。
// ブラウザの制限により、ユーザーの操作（クリック・キー・タップ）の後でないと鳴らない。
// main.js が最初の操作で unlockAudio() を呼ぶ。それより前に playBgm() された曲は、そのとき流れ始める。
// このゲームでの変更（template からの差分。音響部、2026-12-04。001-stack-movers で作った仕組みと同じ）：
//   ・楽器（pluck / marimba / flute / pad / bass / kick / shaker / rim）と和音（C4+E4+G4）
//   ・効果音を「重ねる音（layers）」で作る。フィルター、音程のゆらぎ（jitter）、続けて鳴るときの間引き（gap）
//   ・全体の音量（CONFIG.sound.master）と、大きくなりすぎないためのリミッター
//   ・sfx(name, scale, { pitch, delay })。音程を5つの音から選ぶ（scale）、種類をまたいだ間引き（group）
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
  // 笛のようなやわらかい音（ゆっくり立ち上がる）
  flute: (f, dur, vol) => [
    { wave: 'sine', from: f, dur: dur * 0.95, vol, attack: 0.05 },
    { wave: 'triangle', from: f * 2, dur: dur * 0.8, vol: vol * 0.08, attack: 0.06, filter: ['lowpass', 2000] },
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
// 守り手の攻撃の音程：ニ長調の5つの音（ド・レ・ミ・ソ・ラにあたる音）の比。曲とぶつからない
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];

// layers: 重ねる音（voice の形）。inst + notes: 楽器で鳴らす短いフレーズ（[音, 始まり秒, 長さ秒]。音は 'C5' や 'C4+E4+G4'）
// vol: 全体の音量 / jitter: 鳴るたびに音程を少し変える割合 / gap: これより短い間隔では続けて鳴らさない（秒）
export const SFX = {
  click: { vol: 0.5, layers: [{ wave: 'triangle', from: 950, to: 720, dur: 0.045, vol: 0.16 }] },
  start: { inst: 'marimba', vol: 0.22, notes: [['D5', 0, 0.1], ['A5', 0.09, 0.2]] },
  // 守り手を置いた（ぽこっ、土に立てる）
  place: { vol: 0.55, jitter: 0.05, layers: [
    { wave: 'sine', from: 300, to: 520, dur: 0.09, vol: 0.3 },
    { wave: 'noise', dur: 0.07, vol: 0.14, filter: ['lowpass', 900] },
  ] },
  // 強化（上がる3つの音）
  upgrade: { inst: 'marimba', vol: 0.26, notes: [['D5', 0, 0.07], ['F#5', 0.07, 0.07], ['A5', 0.14, 0.2]] },
  // 売った（ちゃりん、と下がる）
  sell: { inst: 'marimba', vol: 0.22, notes: [['A5', 0, 0.07], ['E5', 0.08, 0.16]] },
  // できない（コインが足りない など。やわらかい「ぶぶっ」）
  no: { vol: 0.5, gap: 0.12, layers: [
    { wave: 'triangle', from: 220, dur: 0.07, vol: 0.22, filter: ['lowpass', 900] },
    { wave: 'triangle', from: 196, at: 0.09, dur: 0.09, vol: 0.22, filter: ['lowpass', 900] },
  ] },
  // 害虫を倒した（ぽっ）。波の最中に何度も鳴るので、短く小さく、続くときは間引く
  kill: { vol: 0.45, jitter: 0.1, gap: 0.04, layers: [
    { wave: 'sine', from: 680, to: 1100, dur: 0.045, vol: 0.14 },
    { wave: 'noise', dur: 0.025, vol: 0.04, filter: ['highpass', 2500] },
  ] },
  // ---- 守り手の攻撃（ぽこぽこ）。波の最中ずっと鳴るので小さく、間引き、音程は曲と同じ調の5つの音から選ぶ ----
  // group: 同じ group の音どうしでも、CONFIG.sound.shotGap より短い間隔では鳴らさない
  // かかし：木でたたく「ぽこっ」（低め）
  shotScarecrow: { vol: 0.32, gap: 0.07, group: 'shot', scale: PENTA, layers: [
    { wave: 'sine', from: 294, to: 220, dur: 0.07, vol: 0.5, attack: 0.003 },
    { wave: 'triangle', from: 588, to: 500, dur: 0.025, vol: 0.12 },
  ] },
  // てんとう虫：小さく軽い「ぽこ」（高め・短い。いちばんよく鳴るので小さく）
  shotLadybug: { vol: 0.22, gap: 0.1, group: 'shot', scale: PENTA, layers: [
    { wave: 'sine', from: 440, to: 330, dur: 0.045, vol: 0.5, attack: 0.002 },
  ] },
  // 水まき：やわらかい「しゅわっ」
  aoeSprinkler: { vol: 0.22, gap: 0.25, group: 'shot', jitter: 0.08, layers: [
    { wave: 'noise', dur: 0.14, vol: 0.4, attack: 0.02, filter: ['bandpass', 2600, 1.5, 1400] },
  ] },
  // 鳴子：木の板が鳴る「からっ」
  aoeNaruko: { vol: 0.3, gap: 0.15, group: 'shot', scale: PENTA, layers: [
    { wave: 'triangle', from: 587, dur: 0.05, vol: 0.4, filter: ['lowpass', 2200] },
    { wave: 'triangle', from: 740, at: 0.045, dur: 0.06, vol: 0.32, filter: ['lowpass', 2200] },
    { wave: 'noise', dur: 0.03, vol: 0.12, filter: ['bandpass', 1800, 2] },
  ] },
  // ひまわりのコイン（ちりん）
  score: { vol: 0.45, jitter: 0.02, gap: 0.06, layers: [
    { wave: 'sine', from: 1319, dur: 0.07, vol: 0.12 },
    { wave: 'sine', from: 1760, at: 0.05, dur: 0.14, vol: 0.1 },
  ] },
  // 野菜を食べられた（むしゃっ）
  bite: { vol: 0.6, gap: 0.15, jitter: 0.06, layers: [
    { wave: 'noise', dur: 0.08, vol: 0.3, filter: ['bandpass', 1300, 1.2] },
    { wave: 'noise', at: 0.1, dur: 0.09, vol: 0.26, filter: ['bandpass', 1000, 1.2] },
    { wave: 'sine', from: 160, to: 90, dur: 0.12, vol: 0.18 },
  ] },
  // 波をはじめる（さあ、の合図）
  waveStart: { inst: 'pluck', vol: 0.28, notes: [['A4', 0, 0.08], ['D5', 0.1, 0.08], ['D5+A5', 0.2, 0.25]] },
  // 波を守り切った
  waveClear: { inst: 'marimba', vol: 0.24, notes: [['G5', 0, 0.09], ['B5', 0.1, 0.09], ['D6', 0.2, 0.3], ['G3+D4', 0.2, 0.3]] },
  // 強化を選んだ
  pick: { inst: 'marimba', vol: 0.22, notes: [['A5', 0, 0.08], ['D6', 0.08, 0.22]] },
  // 大物が来た（低い角笛のような「ぶおー、ぶおー」と太鼓）
  bossCome: { vol: 0.5, layers: [
    { wave: 'sawtooth', from: 147, dur: 0.32, vol: 0.2, attack: 0.04, filter: ['lowpass', 700] },
    { wave: 'sawtooth', from: 131, at: 0.38, dur: 0.5, vol: 0.2, attack: 0.04, filter: ['lowpass', 650] },
    { wave: 'sine', from: 120, to: 45, dur: 0.18, vol: 0.4 },
    { wave: 'sine', from: 120, to: 45, at: 0.38, dur: 0.18, vol: 0.4 },
  ] },
  // 大物を倒した
  bossDown: { inst: 'pluck', vol: 0.3, notes: [['D5', 0, 0.1], ['F#5', 0.1, 0.1], ['A5', 0.2, 0.1], ['D6', 0.3, 0.45], ['D4+F#4+A4', 0.3, 0.45]] },
  // 全10波クリア
  clear: { inst: 'pluck', vol: 0.3, notes: [
    ['A4', 0, 0.12], ['D5', 0.12, 0.12], ['F#5', 0.24, 0.12], ['A5', 0.36, 0.24],
    ['G5', 0.62, 0.1], ['F#5', 0.72, 0.1], ['E5', 0.82, 0.1], ['D5', 0.94, 0.8],
    ['D3', 0, 0.36], ['A2', 0.36, 0.26], ['G2', 0.62, 0.3], ['D3', 0.94, 0.8], ['D4+F#4+A4', 0.94, 0.8],
  ] },
  // 野菜がなくなった（がっかりさせすぎない、やさしい下り）
  over: { inst: 'pluck', vol: 0.26, notes: [
    ['A4', 0, 0.2], ['F#4', 0.2, 0.2], ['E4', 0.4, 0.22], ['D4', 0.64, 0.7],
    ['B2', 0, 0.4], ['A2', 0.4, 0.22], ['D3', 0.64, 0.7],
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
    if (p.group && now - (lastPlayed[p.group] ?? -1) < CONFIG.sound.shotGap) return;
    lastPlayed[name] = now;
    if (p.group) lastPlayed[p.group] = now;
    const t = now + delay;
    const vol = Math.min(1, (p.vol ?? 0.5) * scale * CONFIG.sound.sfx);
    let pt = pitch * (1 + (Math.random() * 2 - 1) * (p.jitter ?? 0));
    if (p.scale) pt *= p.scale[Math.floor(Math.random() * p.scale.length)];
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
