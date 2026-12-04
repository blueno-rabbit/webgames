// 調整用の数値はすべてここに置く。「もう少し速く」などの依頼はこのファイルを直す。

// 曲を書くための小さな道具（BGM で使う。音響部）
// hold：1小節（8歩）に1つずつ、和音や音を伸ばして並べる
const hold = (list) => list.map((c) => c + ' .'.repeat(7)).join(' | ');
// arp：1小節に1つの和音を、裏拍で軽くはじく
const arp = (list) => list.map((c) => `. . ${c} . . . ${c} .`).join(' | ');
// hop：はねるベース（1小節ぶん。下と1オクターブ上を行き来する）
const hop = (n) => { const up = n.replace(/\d$/, (d) => Number(d) + 1); return `${n} . ${up} . ${n} . ${up} .`; };

export const CONFIG = {
  // ゲームフォルダ名と同じにする（保存データのキーに使う）
  id: '002-field-guard',
  // 対応端末：基本は 'both'（スマホの縦画面が主、PCでも遊べる。docs/content-rules.md「対応端末」）
  devices: 'both',
  // 画面の文字の言語：'ja' | 'en'
  lang: 'ja',

  // 製作者のXアカウント（@ は付けない）。消さないこと（docs/content-rules.md「製作者と宣伝」）
  creator: { x: 'Blueno_Rabbit' },
  // 共有の投稿に付けるゲームのURL。itch.io のページを Public にしたあとで入れる。空なら付けない
  shareUrl: 'https://games.bluenorabbit.dev/field-guard/',

  // 論理解像度（縦長の 9:16）
  view: { width: 450, height: 800 },
  timestep: 1 / 60,
  pixelArt: false,

  // 画像（段階2以降）。読めなかったときは図形で描く
  images: {
    def_scarecrow: 'assets/def_scarecrow.png',
    def_sprinkler: 'assets/def_sprinkler.png',
    def_ladybug: 'assets/def_ladybug.png',
    def_naruko: 'assets/def_naruko.png',
    def_sunflower: 'assets/def_sunflower.png',
    veg: 'assets/veg.png',
    pest_aphid: 'assets/pest_aphid.png',
    pest_caterpillar: 'assets/pest_caterpillar.png',
    pest_grasshopper: 'assets/pest_grasshopper.png',
    pest_beetle: 'assets/pest_beetle.png',
    pest_snail: 'assets/pest_snail.png',
    pest_boss: 'assets/pest_boss.png',
    bg: 'assets/bg.jpg',
    soil: 'assets/soil.jpg',
  },
  // 画像を描く大きさ（論理 px）。defender：守り手の一辺、pestScale：害虫の size にかける倍率、veg：野菜の一辺
  art: { defender: 50, pestScale: 2.3, veg: 38 },

  // ---- 音（音響部、2026-12-04）。効果音の音色は core/audio.js の SFX ----
  sound: {
    master: 0.9,              // 全体の音量（0〜1）
    sfx: 1,                   // 効果音の音量の倍率（BGM との釣り合い）
    limiter: { threshold: -10, ratio: 8 }, // 音が重なっても大きくなりすぎないようにする（dB / 比）
    resultBgmDelay: 2,        // 結果の画面で、ジングルのあと BGM を流すまで（秒）
    shotVol: 1,               // 守り手の攻撃の音（ぽこぽこ）の音量の倍率
    shotGap: 0.08,            // 守り手の攻撃の音どうしの最短の間隔（秒。0.08 で1秒に約12回まで）。大きくすると静かに、小さくするとにぎやかに
  },

  // BGM（core/audio.js が Web Audio で合成する。ファイルは使わない）。このゲームのために作った曲（音響部）
  // bpm: 速さ / stepsPerBeat: 1拍をいくつに分けるか / volume: 全体の音量（効果音より小さく）
  // tracks: 同時に鳴らすパート。inst: 楽器（pluck・marimba・flute・pad・bass・kick・shaker・rim）
  // notes は1歩ずつ（. は休み、| は区切り、D4+F#4+A4 は和音、x はドラムを鳴らす）。len: 1つの音を何歩ぶん伸ばすか
  // パートごとに長さが違ってよい（短いパートはくり返す）
  bgm: {
    // タイトル・遊び方：のんびり温かい畑の朝（ト長調、8小節）。笛のメロディーと、はじく音の和音
    title: {
      bpm: 88, stepsPerBeat: 2, volume: 0.07,
      tracks: [
        { inst: 'flute', vol: 0.45, len: 2, notes: 'B4 . . D5 . . G5 . | E5 . D5 . C5 . . . | D5 . B4 . G4 . A4 B4 | A4 . . . . . F#4 . | G4 . B4 . E5 . D5 . | C5 . E5 . G5 . E5 . | C5 . B4 . A4 . F#4 . | G4 . . . . . . .' },
        { inst: 'pluck', vol: 0.22, notes: arp(['G3+B3+D4', 'C4+E4+G4', 'G3+B3+D4', 'D4+F#4+A4', 'E3+G3+B3', 'C4+E4+G4', 'D4+F#4+A4', 'G3+B3+D4']) },
        { inst: 'pad', vol: 0.24, len: 8, notes: hold(['G2+B2+D3', 'C3+E3+G3', 'G2+B2+D3', 'D3+F#3+A3', 'E2+G2+B2', 'C3+E3+G3', 'D3+F#3+A3', 'G2+B2+D3']) },
        { inst: 'bass', vol: 0.55, len: 2, notes: 'G2 . . . D3 . G2 . | C3 . . . G2 . C3 . | G2 . . . D3 . G2 . | D3 . . . A2 . D3 . | E2 . . . B2 . E2 . | C3 . . . G2 . C3 . | D3 . . . A2 . F#2 . | G2 . . . D3 . G2 .' },
        { inst: 'shaker', vol: 0.14, notes: '. . x . . . x .' },
      ],
    },
    // プレイ：軽快でちょっと忙しい農作業（ニ長調、8小節×2つの部分）。2倍速でも曲の速さは変えない
    play: {
      bpm: 120, stepsPerBeat: 2, volume: 0.055,
      tracks: [
        { inst: 'pluck', vol: 0.45, notes:
          'F#5 . A5 . F#5 E5 D5 . | B4 . D5 . G5 . F#5 E5 | E5 . . C#5 . . A4 . | D5 . F#5 . A5 . . . | B5 . A5 . F#5 . D5 . | G5 . F#5 E5 D5 . B4 . | E5 . G5 . B4 . E5 . | C#5 . . . E5 . A4 . | '
          + 'D5 . . B4 . . G4 . | C#5 . . E5 . . A5 . | F#5 . E5 . C#5 . A4 . | D5 . . . B4 . . . | G4 . B4 . D5 . G5 . | F#5 . E5 . C#5 . E5 . | D5 . F#5 . A5 . F#5 D5 | E5 . . . C#5 . A4 .' },
        { inst: 'pad', vol: 0.2, len: 8, notes: hold(['D3+F#3+A3', 'G2+B2+D3', 'A2+C#3+E3', 'D3+F#3+A3', 'B2+D3+F#3', 'G2+B2+D3', 'E2+G2+B2', 'A2+C#3+E3',
          'G2+B2+D3', 'A2+C#3+E3', 'F#2+A2+C#3', 'B2+D3+F#3', 'G2+B2+D3', 'A2+C#3+E3', 'D3+F#3+A3', 'A2+C#3+E3']) },
        { inst: 'bass', vol: 0.55, notes: ['D2', 'G2', 'A2', 'D2', 'B2', 'G2', 'E2', 'A2', 'G2', 'A2', 'F#2', 'B2', 'G2', 'A2', 'D2', 'A2'].map(hop).join(' | ') },
        { inst: 'kick', vol: 0.42, notes: 'x . . x x . . .' },
        { inst: 'shaker', vol: 0.14, notes: '. x . x . x . x' },
        { inst: 'rim', vol: 0.13, notes: '. . x . . . x .' },
      ],
    },
    // 結果の画面：ジングルのあとに流れる、静かな短いループ（ト長調、4小節）
    result: {
      bpm: 80, stepsPerBeat: 2, volume: 0.05,
      tracks: [
        { inst: 'flute', vol: 0.4, len: 3, notes: 'D5 . . . B4 . . . | G4 . . . B4 . . . | C5 . . . E5 . D5 . | A4 . . . . . . .' },
        { inst: 'pad', vol: 0.28, len: 8, notes: hold(['G2+B2+D3', 'E2+G2+B2', 'C3+E3+G3', 'D3+F#3+A3']) },
        { inst: 'bass', vol: 0.45, len: 6, notes: hold(['G2', 'E2', 'C3', 'D3']) },
      ],
    },
  },

  // キー割り当て（KeyboardEvent.code → アクション名）
  keys: {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'action', KeyZ: 'action',
    Enter: 'start',
    KeyX: 'sell', Backspace: 'sell', Delete: 'sell',
    Digit1: 'type1', Digit2: 'type2', Digit3: 'type3', Digit4: 'type4', Digit5: 'type5',
    Numpad1: 'type1', Numpad2: 'type2', Numpad3: 'type3', Numpad4: 'type4', Numpad5: 'type5',
    KeyF: 'speed',
    Escape: 'pause', KeyP: 'pause',
  },

  // Canvas で使う色。形や記号でも区別すること（色だけに頼らない）
  colors: {
    bg: '#1d2a17',
    soil: '#5a3d26',
    soilLine: '#6e4c31',
    slot: 'rgba(255,255,255,0.08)',
    slotLine: 'rgba(255,255,255,0.22)',
    cursor: '#6ee7ff',
    veg: '#7bd65a',
    vegLeaf: '#3e8f2a',
    vegLost: '#4a3a2a',
    tray: '#14200f',
    traySel: '#ffd166',
    text: '#f2f4ff',
    muted: '#b8bdd9',
    bad: '#ff6b6b',
    good: '#ffd166',
    range: 'rgba(110,231,255,0.18)',
    rangeLine: 'rgba(110,231,255,0.7)',
    hpBack: '#2a0f12',
    hpFill: '#ff6b6b',
    slowMark: '#7cc8ff',
  },

  // 盤面の配置（論理座標 px）
  layout: {
    laneX: [105, 225, 345],   // 畝（害虫の通り道）の中心
    laneW: 58,                // 畝の幅
    slotX: [45, 165, 285, 405], // 守り手を置く列の中心（畝のあいだと両端）
    slotY: [130, 205, 280, 355, 430, 505], // 守り手を置く段の中心
    slotSize: 58,             // マスの一辺
    spawnY: 62,               // 害虫が出てくる高さ
    endY: 572,                // ここまで来ると野菜が減る
    vegY: 598,                // 野菜の列の高さ
    trayY: 668,               // トレイ（守り手のカード）の中心の高さ
    trayW: 82,                // トレイのカードの幅
    trayH: 84,                // トレイのカードの高さ
  },

  field: {
    vegMax: 10,       // 野菜の数（0でゲームオーバー）
    startCoins: 90,   // 最初のコイン
    sellRate: 0.6,    // 売ると払った分のこの割合がもどる
    longPress: 0.5,   // 長押しで売るまでの秒数
    dragStart: 12,    // この距離（px）より動いたらドラッグ／長押しの取り消し
    speeds: [1, 2],   // 「×2」ボタンで切りかえる速さ
  },

  // 守り手。cost：置く値段、up：Lv2・Lv3 にする値段、upMul：強化1回ごとの攻撃の倍率
  // dmg：1回の攻撃、cd：攻撃の間隔（秒）、range：届く距離（px）
  defenders: {
    scarecrow: { cost: 30, up: [25, 45], upMul: 1.6, dmg: 9, cd: 0.9, range: 125, color: '#e8b04a' },
    sprinkler: { cost: 25, up: [20, 35], upMul: 1.5, dmg: 0.8, cd: 0.5, range: 105, color: '#5ab8ff', slow: 0.5, slowTime: 0.8, aoe: true },
    ladybug:   { cost: 40, up: [30, 50], upMul: 1.6, dmg: 4, cd: 0.28, range: 95, color: '#ff6b6b', vsAphid: 2 },
    naruko:    { cost: 50, up: [35, 55], upMul: 1.6, dmg: 10, cd: 1.2, range: 112, color: '#c58cff', aoe: true },
    // ひまわり：攻撃しない。波の最中に cd 秒ごとに coin 枚のコインを出す（強化で coin×upMul）
    sunflower: { cost: 45, up: [30, 45], upMul: 1.5, dmg: 0, cd: 4.5, range: 0, color: '#ffd23f', coin: 2, eco: true },
  },
  defenderOrder: ['scarecrow', 'sprinkler', 'ladybug', 'naruko', 'sunflower'],

  // 害虫。hp：体力、speed：下る速さ（px/秒）、coin：倒したときのコイン、points：点、bite：野菜を減らす数、size：大きさ
  pests: {
    aphid:       { hp: 12, speed: 52, coin: 1, points: 10, bite: 1, size: 13, color: '#9be36b' },
    caterpillar: { hp: 42, speed: 30, coin: 3, points: 25, bite: 1, size: 19, color: '#f2d24b' },
    grasshopper: { hp: 30, speed: 66, coin: 4, points: 30, bite: 1, size: 17, color: '#62d2a2' },
    snail:       { hp: 130, speed: 17, coin: 8, points: 60, bite: 2, size: 23, color: '#d9a679' },
    // armor：1回の攻撃からこの値を引く（最低でも2割は通る）
    beetle:      { hp: 55, speed: 34, coin: 4, points: 35, bite: 1, size: 18, color: '#4fb3a8', armor: 3 },
    // slowMin：遅くしてもこれより遅くならない
    boss:        { hp: 900, speed: 11, coin: 40, points: 500, bite: 5, size: 30, color: '#b56bd6', slowMin: 0.7 },
  },
  pestOrder: ['aphid', 'caterpillar', 'grasshopper', 'beetle', 'snail', 'boss'],

  wave: {
    hpGrowth: 0.25,    // 波ごとの害虫の体力の伸び（1波目からの割合）
    hpGrowth2: 0.015,   // 終盤ほど伸びを大きくする（波の番号の2乗にかける）
    clearPoints: 100,  // 波を守り切った点（×波の番号）
    clearCoins: 15,    // 波を守り切ったときのコイン
    winBonus: 500,     // クリアの点
    vegBonus: 50,      // クリア時に残った野菜1つの点
  },

  // 波ごとの害虫の組み合わせ：[種類, 数, 出てくる間隔（秒）] を上から順に出す
  waves: [
    [['aphid', 8, 1.3]],
    [['aphid', 8, 0.9], ['caterpillar', 4, 2.2]],
    [['caterpillar', 6, 1.6], ['aphid', 10, 0.6]],
    [['grasshopper', 6, 1.4], ['beetle', 3, 2.0], ['aphid', 8, 0.5]],
    [['caterpillar', 8, 1.2], ['aphid', 12, 0.45], ['snail', 2, 2.0]],
    [['beetle', 5, 1.4], ['grasshopper', 7, 1.0], ['caterpillar', 6, 1.0]],
    [['aphid', 30, 0.25], ['snail', 4, 2.5], ['grasshopper', 10, 0.7], ['beetle', 6, 0.9]],
    [['beetle', 12, 0.7], ['caterpillar', 14, 0.6], ['snail', 4, 2.0], ['boss', 1, 1.0]],
    [['snail', 8, 1.4], ['aphid', 30, 0.22], ['grasshopper', 14, 0.5], ['beetle', 10, 0.6]],
    [['grasshopper', 16, 0.45], ['beetle', 12, 0.6], ['caterpillar', 16, 0.5], ['snail', 6, 1.5], ['aphid', 34, 0.2], ['boss', 2, 6.0]],
  ],

  // 波の合間の強化（3つから1つ選ぶ）。value の意味は種類ごと
  upgrades: {
    scareDmg:   { value: 0.4 },  // かかしの攻撃 +40%
    waterSlow:  { value: 0.15 }, // 水まきで遅くなる割合をさらに 15% 強く（0.5 → 0.35）
    bugSpeed:   { value: 0.25 }, // てんとう虫の巣の攻撃の間隔 −25%
    narukoRange:{ value: 0.25 }, // 鳴子の届く距離 +25%
    allRange:   { value: 0.12 }, // 全員の届く距離 +12%
    allDmg:     { value: 0.2 },  // 全員の攻撃 +20%
    coins:      { value: 60 },   // コイン +60
    heal:       { value: 3 },    // 野菜を 3 回復（最大まで）
    bounty:     { value: 1 },    // 害虫を倒したときのコイン +1
    discount:   { value: 0.2 },  // 守り手の値段（置く・強化）−20%
    sunCoin:    { value: 1 },    // ひまわりの出すコイン +1
    pierce:     { value: 3 },    // かたい殻（armor）を 3 だけつらぬく
  },

  // タイトル画面の背景に飾る畑：守り手 [種類, 列, 段, Lv]、害虫 [種類, 畝, 高さ]
  titleDemo: {
    defenders: [['scarecrow', 1, 4, 2], ['sprinkler', 2, 3, 1], ['ladybug', 0, 2, 1], ['naruko', 3, 4, 1], ['sunflower', 2, 5, 1]],
    pests: [['caterpillar', 0, 250], ['aphid', 1, 160], ['aphid', 1, 200], ['beetle', 2, 300], ['snail', 2, 150], ['grasshopper', 0, 420]],
  },

  feel: {
    shotTime: 0.12,     // 攻撃の線を見せる時間（秒）
    floatTime: 0.9,     // 「+10」などの文字が浮かぶ時間（秒）
    shake: 8,           // 野菜が食べられたときの揺れ（px）
    shakeTime: 0.25,
    particles: 10,      // 害虫を倒したときの粒子の数
    endDelay: 1.0,      // ゲームオーバー／クリアから結果の画面までの時間（秒）
    retryLock: 0.3,     // 結果の画面で誤操作を防ぐ時間（秒）
    hitFlash: 0.1,      // 攻撃を受けた害虫が白く光る時間（秒）
    biteTime: 0.5,      // 野菜がかじられて揺れる時間（秒）
    bannerTime: 1.6,    // 「○波目」などの大きな文字を出す時間（秒）
    kickTime: 0.15,     // 守り手が攻撃したときに少し大きくなる時間（秒）
    kickScale: 0.15,    // そのときの大きくなる割合
    bossHitStop: 0.12,  // 大物を倒したときの一瞬の停止（秒）
    placeParticles: 8,  // 置いた・強化したときの粒子の数
  },
};
