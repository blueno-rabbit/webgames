// 画面に出す文字はすべてここに置く。t('キー', { 差し込む値 }) で取り出す。
// lang が ja+en のゲームでは en も書き、CONFIG.lang で切り替える。
import { CONFIG } from './config.js';

const TEXTS = {
  ja: {
    title: 'はたけ守り',
    tagline: '3本の畝を下ってくる害虫から、野菜を守ろう',
    start: 'スタート',
    howto: '遊び方',
    settings: '設定',
    back: 'もどる',
    resume: 'つづける',
    toTitle: 'タイトルへ',
    retry: 'もう一度',
    paused: '一時停止中',
    pause: '一時停止',
    gameOver: 'ゲームオーバー',
    clear: '畑を守り切った！',
    clearLine: '全{total}波クリア　残った野菜 {veg}',
    reached: '{wave}波目で野菜を食べられてしまった',
    score: 'スコア {score}',
    best: 'ハイスコア {score}',
    newRecord: '★ 新記録！ ★',
    retryHint: 'スペースでもう一度',
    pcOnly: 'このゲームはPCのキーボードで遊ぶゲームです',
    sound: '効果音',
    bgm: 'BGM',
    reduceEffects: '揺れ・点滅を弱める',
    on: 'ON',
    off: 'OFF',
    noStorage: '（この環境では記録を保存できません）',
    creator: '製作：@{handle}（X）',
    share: 'Xで共有',
    shareText: '「はたけ守り」で {score} 点！ 害虫から畑を守る防衛ゲーム',
    howtoTitle: '遊び方',
    howtoGoal: '畝を下ってくる害虫から野菜を守ろう。全10波を守ればクリア、野菜が0でゲームオーバー。',
    howtoStep1Head: '1. 置く',
    howtoStep1: '下の守り手を、畝のあいだのマスへドラッグ（タップ2回でも）。近づいた害虫を自動でたたく。',
    howtoStep2Head: '2. 強くする',
    howtoStep2: '置いた守り手をタップすると強さが見える。「強化」でLv3まで、「売る」でコインにもどす。',
    howtoStep3Head: '3. 波を守る',
    howtoStep3: '「波をはじめる」で害虫が来る。守るたびに強化を3つから1つ選ぶ。「×2」で速く進む。',
    howtoKeys: 'キーボード：1〜5 で守り手を選び、矢印でマス、Space で置く・強化、X で売る、Enter で波をはじめる、F で速さ、Esc で一時停止',

    // HUD
    hudWave: '波 {n}/{total}',
    hudVeg: '野菜 {n}',
    hudCoins: 'コイン {n}',
    startWave: '波をはじめる',
    waveRunning: '{n}波目　のこり {left}',
    // 知らせ
    noCoins: 'コインが足りない',
    maxLevel: 'これ以上強化できない',
    occupied: 'そのマスはふさがっている',
    placed: '{name}を置いた',
    upgraded: 'Lv{lv}に強化',
    sold: '売った +{n}',
    selectHint: 'マスをタップして置く',
    waveClear: '{n}波目を守った！',
    waveStart: '{n}波目',
    bossCome: '大イモムシが来た！',
    speed: '速さ',
    speedSet: '速さ ×{n}',
    // 情報パネル
    info_stats: '攻撃 {dmg}　間隔 {cd}秒　距離 {range}',
    info_slow: '{n}%遅くする',
    info_aphid: 'アブラムシに{n}倍',
    info_coin: '{cd}秒ごとにコイン {coin}',
    btnUpgrade: '強化 {cost}',
    btnMax: '最大Lv',
    btnSell: '売る +{n}',
    close: '閉じる',
    bitten: '{name}に野菜を食べられた！',
    bossDown: '大イモムシをたおした！',
    worstPest: 'いちばん食べたのは {name}（{n}個）',
    // 強化の3択
    chooseTitle: '{n}波目を守った！',
    chooseLine: '強化を1つ選ぼう',

    // 守り手
    def_scarecrow: 'かかし',
    def_sprinkler: '水まき',
    def_ladybug: 'てんとう虫',
    def_naruko: '鳴子',
    def_sunflower: 'ひまわり',
    defInfo_scarecrow: '1匹をたたく',
    defInfo_sprinkler: '遅くする',
    defInfo_ladybug: '速く連続',
    defInfo_naruko: '範囲を攻撃',
    defInfo_sunflower: 'コインを出す',

    // 害虫
    pest_aphid: 'アブラムシ',
    pest_caterpillar: 'イモムシ',
    pest_grasshopper: 'バッタ',
    pest_snail: 'カタツムリ',
    pest_beetle: 'コガネムシ',
    pest_boss: '大イモムシ',

    // 強化
    up_scareDmg: 'かかしの攻撃 +40%',
    up_waterSlow: '水まきでもっと遅くなる',
    up_bugSpeed: 'てんとう虫の攻撃が速くなる',
    up_narukoRange: '鳴子の届く距離 +25%',
    up_allRange: '全員の届く距離 +12%',
    up_allDmg: '全員の攻撃 +20%',
    up_coins: 'コイン +60',
    up_heal: '野菜を3つ回復',
    up_bounty: '害虫を倒したコイン +1',
    up_discount: '置く・強化の値段 −20%',
    up_sunCoin: 'ひまわりのコイン +1',
    up_pierce: 'かたい殻をつらぬく +3',
  },
};

export function t(key, vars = {}) {
  const table = TEXTS[CONFIG.lang] ?? TEXTS.ja;
  const s = table[key] ?? TEXTS.ja[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
