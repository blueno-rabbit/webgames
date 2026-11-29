// 調整用の数値はすべてここに置く。「もう少し〇〇」などの依頼はこのファイルを直す。

// 曲を書くための小さな道具（BGM で使う）
// hold：1小節（8歩）に1つずつ、和音や音を伸ばして並べる
const hold = (list) => list.map((c) => c + ' .'.repeat(7)).join(' | ');
// WALK：歩くようなベース（1小節ぶん）。コードの名前 → 4つの音
const WALK = {
  C: 'C3 . E3 . G3 . A3 .', Am: 'A2 . C3 . E3 . G3 .', F: 'F2 . A2 . C3 . E3 .', G: 'G2 . B2 . D3 . B2 .',
  Dm: 'D3 . F3 . A3 . F3 .', Em: 'E2 . G2 . B2 . G2 .',
};

export const CONFIG = {
  // ゲームフォルダ名と同じにする（保存データのキーに使う）
  id: '001-stack-movers',
  // 対応端末：スマホの縦画面が主、PCでも遊べる
  devices: 'both',
  lang: 'ja',

  // 製作者のXアカウント（@ は付けない）とお問い合わせ先。消さないこと（docs/content-rules.md「製作者と宣伝」）
  // email は空にして、ゲーム内にメールアドレスを出さない（ユーザーの指示、2026-11-29）
  creator: { x: 'Blueno_Rabbit', email: '' },
  // 共有の投稿に付けるゲームのURL。itch.io のページを Public にしたあとで入れる。空なら付けない
  shareUrl: 'https://games.bluenorabbit.dev/stack-movers/',

  // 論理解像度（縦長の 9:16）
  view: { width: 450, height: 800 },
  timestep: 1 / 60,
  pixelArt: false,
  // ---- 音（音響部、2026-11-29）。効果音の音色は core/audio.js の SFX ----
  sound: {
    master: 0.9,              // 全体の音量（0〜1）
    sfx: 1,                   // 効果音の音量の倍率（BGM との釣り合い）
    limiter: { threshold: -10, ratio: 8 }, // 音が重なっても大きくなりすぎないようにする（dB / 比）
    // 着地の音の材質。wood＝ごとっ、box＝ぼそっ、soft＝ふさっ、hard＝こんっ、bounce＝ぼよん
    material: {
      box: 'Box', bigBox: 'Box', tansu: 'Wood', desk: 'Wood', shelf: 'Wood', chair: 'Wood',
      futon: 'Soft', plush: 'Soft', sofa: 'Soft',
      tv: 'Hard', fridge: 'Hard', clock: 'Hard', pot: 'Hard', lamp: 'Hard', ball: 'Bounce',
    },
    heavyPitch: 0.8,          // 強い着地（feel.heavySpeed より速い）は音を低く
    holdTickEvery: 0.3,       // 出発ラインで止まっている間の「ちっ」の間隔（秒）
    holdTickRise: 0.3,        // 出発に近づくほど「ちっ」を高くする割合
    warnDelay: 0.45,          // 落ちた音のあと、注意の音を鳴らすまで（秒）
    departTuneDelay: 0.5,     // クラクションのあと、出発のフレーズまで（秒）
    resultBgmDelay: 2,        // 結果の画面で、ジングルのあと BGM を流すまで（秒）
  },

  // BGM（core/audio.js が Web Audio で合成する。ファイルは使わない）。このゲームのために作った曲（音響部）
  // bpm: 速さ / stepsPerBeat: 1拍をいくつに分けるか / volume: 全体の音量（効果音より小さく）
  // tracks: 同時に鳴らすパート。inst: 楽器（pluck・marimba・pad・bass・kick・shaker・rim）
  // notes は1歩ずつ（. は休み、| は区切り、C4+E4+G4 は和音、x はドラムを鳴らす）。len: 1つの音を何歩ぶん伸ばすか
  // パートごとに長さが違ってよい（短いパートはくり返す）
  bgm: {
    // タイトル・遊び方・図鑑：のんびりした引っ越しの朝（ヘ長調、8小節）
    title: {
      bpm: 92, stepsPerBeat: 2, volume: 0.07,
      tracks: [
        { inst: 'pluck', vol: 0.5, len: 2, notes: 'A4 . C5 . F5 . E5 C5 | D5 . . . A4 . F4 . | G4 . Bb4 . D5 . C5 Bb4 | A4 . G4 . . . . . | A4 . C5 . F5 . G5 F5 | E5 . C5 . A4 . C5 . | D5 . Bb4 . G4 . A4 Bb4 | C5 . . . E4 . G4 .' },
        { inst: 'pad', vol: 0.3, len: 8, notes: hold(['F3+A3+C4', 'D3+F3+A3', 'Bb2+D3+F3', 'C3+E3+G3', 'F3+A3+C4', 'A2+C3+E3', 'Bb2+D3+F3', 'C3+E3+G3']) },
        { inst: 'bass', vol: 0.6, len: 2, notes: 'F2 . . . C3 . F2 . | D2 . . . A2 . D2 . | Bb2 . . . F2 . Bb2 . | C3 . . . G2 . C3 . | F2 . . . C3 . F2 . | A2 . . . E2 . A2 . | Bb2 . . . F2 . Bb2 . | C3 . . . G2 . E2 .' },
        { inst: 'shaker', vol: 0.18, notes: '. . x . . . x .' },
      ],
    },
    // プレイ：はずむけれど、落ち着いて積めるくらい（ハ長調、8小節×2つの部分）
    play: {
      bpm: 104, stepsPerBeat: 2, volume: 0.06,
      tracks: [
        { inst: 'marimba', vol: 0.55, notes:
          'E5 . G5 . E5 D5 C5 . | A4 . C5 . E5 . D5 . | C5 . A4 . F4 . A4 C5 | D5 . . . B4 . G4 . | E5 . G5 . A5 . G5 E5 | C5 . E5 . D5 C5 A4 . | F4 . A4 . D5 . C5 A4 | B4 . . . D5 . . . | '
          + 'A4 . . C5 . . F5 . | D5 . . B4 . . G4 . | G4 . B4 . E5 . D5 B4 | C5 . . . A4 . . . | F5 . E5 . D5 . C5 . | B4 . C5 . D5 . G4 . | C5 . E5 . G5 . E5 . | D5 . . . . . G4 .' },
        { inst: 'pad', vol: 0.22, len: 8, notes: hold(['C3+E3+G3', 'A2+C3+E3', 'F2+A2+C3', 'G2+B2+D3', 'C3+E3+G3', 'A2+C3+E3', 'D3+F3+A3', 'G2+B2+D3',
          'F2+A2+C3', 'G2+B2+D3', 'E2+G2+B2', 'A2+C3+E3', 'D3+F3+A3', 'G2+B2+D3', 'C3+E3+G3', 'G2+B2+D3']) },
        { inst: 'bass', vol: 0.6, len: 2, notes: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'].map((c) => WALK[c]).join(' | ') },
        { inst: 'kick', vol: 0.45, notes: 'x . . . x . . .' },
        { inst: 'shaker', vol: 0.16, notes: '. x . x . x . x' },
        { inst: 'rim', vol: 0.14, notes: '. . x . . . x .' },
      ],
    },
    // 結果の画面：ジングルのあとに流れる、静かな短いループ（ハ長調、4小節）
    result: {
      bpm: 84, stepsPerBeat: 2, volume: 0.05,
      tracks: [
        { inst: 'pluck', vol: 0.45, len: 3, notes: 'G4 . . . E4 . . . | C5 . . . A4 . . . | A4 . . . F4 . C5 . | B4 . . . D5 . . .' },
        { inst: 'pad', vol: 0.3, len: 8, notes: hold(['C3+E3+G3', 'A2+C3+E3', 'F2+A2+C3', 'G2+B2+D3']) },
        { inst: 'bass', vol: 0.5, len: 6, notes: hold(['C3', 'A2', 'F2', 'G2']) },
      ],
    },
  },

  // 画像（/gen-images で作ったもの）。読めないときは図形で代わりに描く
  images: {
    bg: 'assets/bg.webp',
    truck: 'assets/truck.png',
    item_box: 'assets/item_box.png',
    item_bigBox: 'assets/item_bigBox.png',
    item_tansu: 'assets/item_tansu.png',
    item_futon: 'assets/item_futon.png',
    item_tv: 'assets/item_tv.png',
    item_ball: 'assets/item_ball.png',
    item_plush: 'assets/item_plush.png',
    item_pot: 'assets/item_pot.png',
    item_lamp: 'assets/item_lamp.png',
    item_shelf: 'assets/item_shelf.png',
    item_chair: 'assets/item_chair.png',
    item_desk: 'assets/item_desk.png',
    item_fridge: 'assets/item_fridge.png',
    item_sofa: 'assets/item_sofa.png',
    item_clock: 'assets/item_clock.png',
  },

  // キー割り当て（KeyboardEvent.code → アクション名）
  keys: {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'action', Space: 'action', Enter: 'action',
    KeyQ: 'rotL', KeyE: 'rotR', ArrowUp: 'rotR',
    Escape: 'pause', KeyP: 'pause',
  },

  // Canvas で使う色。荷物は形と名前の文字でも区別する（色だけに頼らない）
  colors: {
    bg: '#cfe8f5',          // 空
    road: '#7b7f8a',
    roadLine: '#e9e5d8',
    bed: '#8a5a33',         // 荷台
    bedEdge: '#5e3b1f',
    truck: '#2f6fb0',       // 運転席
    truckDark: '#1f4c7c',
    window: '#bfe3ff',
    wheel: '#2a2a2e',
    target: '#e0523a',      // 出発ライン（まだ）
    targetOk: '#2c9a52',    // 出発ライン（届いた）
    text: '#1d2433',
    textLight: '#ffffff',
    outline: '#1d2433',
    guide: 'rgba(29,36,51,0.28)', // 落とす位置の目安の線
    panel: 'rgba(255,255,255,0.85)',
    particle: '#ffd166',
    dropMark: '#e0523a',
  },

  // ---- 物理（matter-js） ----
  physics: {
    gravity: 1,               // 重力の強さ（matter-js の値）
    positionIterations: 10,   // 大きいほど積んだ物が沈み込みにくい
    velocityIterations: 8,
    friction: 0.7,            // 荷物どうしのすべりにくさ（0〜1）
    frictionStatic: 1.2,
    restitution: 0.02,        // はね返り
    density: 0.0015,
    settleSpeed: 0.2,         // これより遅ければ「止まっている」とみなす（px/ステップ）
    settleAngular: 0.015,
  },

  // ---- トラックと画面の配置（論理座標 px） ----
  truck: {
    bedTop: 650,              // 荷台の上面の高さ
    bedThick: 18,
    bedLeft: 50,              // 荷台の左端（右端は件ごとの bedWidth で決まる）
    cabWidth: 92,             // 運転席の幅（荷台の右につながる。上に物が乗ってもよい）。トラックの絵に合わせる
    cabHeight: 67,            // 荷台の上面からの運転席の高さ。トラックの絵に合わせる
    groundY: 745,             // 地面（道路）の高さ
    offY: 40,                 // 荷物の中心が荷台の上面よりこれだけ下に行ったら「落とした」
    driveTime: 1.6,           // 出発の演出の長さ（秒）
    // トラックの絵（assets/truck.png）の中の位置（絵の幅・高さに対する割合）
    // wheels：荷台の部分のうち、タイヤがあって横にのばさない範囲（のばすのは、そのあいだの平らな所だけ）
    art: { bedTop: 0.414, cabX: 0.737, wheels: [[0, 0.24], [0.445, 0.64]] },
  },
  hang: {
    y: 215,                   // 落とす前の荷物を持っている高さ
    keySpeed: 260,            // 矢印キーで動かす速さ（px/秒）
    rotStep: Math.PI / 4,     // 回転ボタン1回で回る角度（45度）
    nextDelay: 0.6,           // 落としてから次の荷物が出るまで（秒）
  },
  pxPerMeter: 100,            // 高さの表示：100px＝1m

  // ---- 荷物（形はコードの図形。w,h は px） ----
  // shape: rect / circle / trapezoid（slope が正なら上が細い、負なら下が細い）/ tri / chair / desk
  items: {
    box:     { shape: 'rect', w: 64, h: 46, color: '#d9a35f', mark: '箱' },
    bigBox:  { shape: 'rect', w: 90, h: 60, color: '#c98f4c', mark: '大箱' },
    tansu:   { shape: 'rect', w: 54, h: 92, color: '#a86b3c', mark: 'たんす', markColor: '#ffffff' },
    futon:   { shape: 'rect', w: 124, h: 28, color: '#f2c6d6', mark: 'ふとん', chamfer: 12 },
    tv:      { shape: 'rect', w: 78, h: 54, color: '#4a4f5c', mark: 'テレビ', markColor: '#ffffff' },
    ball:    { shape: 'circle', r: 22, color: '#f08a5d', mark: '玉', restitution: 0.25, friction: 0.3 },
    plush:   { shape: 'circle', r: 30, color: '#f6d9a8', mark: 'くま', friction: 1, restitution: 0 },
    pot:     { shape: 'trapezoid', w: 58, h: 52, slope: -0.4, color: '#c8663f', mark: '鉢', markColor: '#ffffff' },
    lamp:    { shape: 'trapezoid', w: 54, h: 84, slope: 0.35, color: '#f5e07a', mark: '灯' },
    shelf:   { shape: 'tri', r: 46, color: '#8fbf7a', mark: '棚' },
    chair:   { shape: 'chair', w: 54, h: 80, color: '#7aa6d6', mark: 'いす' },
    desk:    { shape: 'desk', w: 110, h: 56, color: '#b98b5e', mark: 'つくえ' },
    fridge:  { shape: 'rect', w: 58, h: 100, color: '#e8eef2', mark: '冷蔵庫' },
    sofa:    { shape: 'sofa', w: 116, h: 62, color: '#6fb39a', mark: 'ソファ' },
    clock:   { shape: 'poly', sides: 8, r: 28, color: '#e9c46a', mark: '時計', friction: 0.5 },
  },
  // 図鑑に並べる順（荷物の種類の数＝図鑑の数）
  zukanOrder: ['box', 'bigBox', 'tansu', 'futon', 'tv', 'fridge', 'ball', 'plush', 'clock', 'pot', 'lamp', 'shelf', 'chair', 'desk', 'sofa'],

  // ---- 件（ステージ）。target は出発ラインの高さ（荷台の上面から px） ----
  // pool の荷物から順番をランダムに作る。bedWidth は荷台の長さ
  jobs: [
    { target: 140, bedWidth: 300, pool: ['box', 'box', 'bigBox', 'tansu', 'futon'] },
    { target: 160, bedWidth: 300, pool: ['box', 'bigBox', 'tansu', 'futon', 'tv', 'fridge'] },
    { target: 180, bedWidth: 300, pool: ['box', 'bigBox', 'tv', 'futon', 'plush', 'desk'] },
    { target: 195, bedWidth: 290, pool: ['box', 'tansu', 'tv', 'pot', 'plush', 'chair', 'sofa'] },
    { target: 210, bedWidth: 290, pool: ['box', 'bigBox', 'futon', 'ball', 'lamp', 'desk', 'clock'] },
    { target: 225, bedWidth: 285, pool: ['box', 'tv', 'pot', 'shelf', 'chair', 'plush', 'fridge'] },
    { target: 240, bedWidth: 280, pool: ['bigBox', 'tansu', 'ball', 'lamp', 'shelf', 'desk', 'futon', 'sofa'] },
    { target: 255, bedWidth: 280, pool: ['box', 'tv', 'pot', 'ball', 'shelf', 'chair', 'lamp', 'plush', 'clock'] },
  ],
  rules: {
    maxDrops: 3,              // 1件で荷台から落としてよい数（この数に達すると失敗）
    holdTime: 1.2,            // 出発ラインに届いて、全部が止まっている時間がこれだけ続けば出発（秒）
    introTime: 1.4,           // 件のはじめの案内の表示時間（秒）
  },
  score: {
    perJob: 100,              // 1件の出発で 100×件目
    perSpare: 30,             // 出発のとき、落とせる残りの数1つにつき
    perItem: 5,               // 出発のとき、荷台に載っている荷物1つにつき
    clearBonus: 500,          // 全件クリア
  },
  feel: {
    shake: 6,                 // 荷物を落としたときの揺れ（px）
    shakeTime: 0.25,
    particles: 14,
    landDust: 8,              // 荷物が着地したときの土ぼこりの粒の数
    landSpeed: 3,             // これより速く着地したときだけ、少し揺らす（matter-js の速さ）
    landShake: 2,             // 着地の揺れ（px）
    departConfetti: 30,       // 出発のときの紙ふぶきの数
    dust: '#e9dcc4',          // 土ぼこりの色
    confetti: ['#ffd166', '#ef476f', '#06d6a0', '#118ab2'],
    retryLock: 0.3,           // ゲームオーバー画面で誤操作を防ぐ時間（秒）
    overDelay: 1.0,           // 失敗が決まってから結果の画面まで（秒）
    heavySpeed: 6,            // これより速くぶつかると「どすん」の音と、ごく短い停止
    landStop: 0.04,           // 強い着地の一瞬の停止（秒）
    fallStop: 0.08,           // 荷台から落ちたときの一瞬の停止（秒）
    markTime: 2.5,            // 落ちた場所の ✕ 印を残す時間（秒）
    spawnPop: 0.14,           // 次の荷物が出てくるときにふくらむ時間（秒）
    truckBounce: 1.5,         // 走るトラックの上下のゆれ（px。揺れを弱める設定では0）
    exhaust: '#b9bcc4',       // 排気の煙の色
    exhaustEvery: 0.07,       // 排気の煙を出す間隔（秒）
    titleBedWidth: 300,       // タイトル画面の絵のトラックの荷台の長さ
    clearConfettiWaves: 4,    // クリアの画面で紙ふぶきを降らせる回数
  },
};
