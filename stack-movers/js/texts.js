// 画面に出す文字はすべてここに置く。t('キー', { 差し込む値 }) で取り出す。
import { CONFIG } from './config.js';

const TEXTS = {
  ja: {
    title: 'つみつみ引っ越し便',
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
    clear: '全{n}件 配達完了！',
    reached: '{n}件目で荷物を落としすぎた',
    clearLine: '落とさずに運べた件：{perfect}件',
    score: 'スコア {score}',
    best: 'ハイスコア {score}',
    newRecord: '★ 新記録！ ★',
    retryHint: 'スペース／Enterでもう一度',
    pcOnly: 'このゲームはPCのキーボードで遊ぶゲームです',
    sound: '効果音',
    bgm: 'BGM',
    reduceEffects: '揺れ・点滅を弱める',
    on: 'ON',
    off: 'OFF',
    noStorage: '（この環境では記録を保存できません）',
    noPhysics: '物理の部品を読み込めませんでした。通信を確かめて、ページを読み込み直してください。',
    creator: '製作：@{handle}（X）',
    share: 'Xで共有',
    shareText: '「つみつみ引っ越し便」で {score} 点！ 荷物を崩さず積み上げる引っ越しゲーム',
    howtoTitle: '遊び方',
    howtoGoal: '上に出てくる荷物の位置を決めて落とし、荷台に積み上げよう。赤い「出発ライン」まで届いて、荷物が止まったら出発。全8件を運べばクリア。',
    howtoRule: '1件で荷台から3つ落とすと失敗。右上に「次の荷物」が見えるので、次が乗る置き方を考えよう。',
    howtoControls: '操作のまとめ',
    prevPage: '◀ まえへ',
    nextPage: 'つぎへ ▶',
    howtoArtMove: 'なぞって位置を決める',
    howtoArtRotate: '45度ずつ回せる',
    howtoSteps: [
      { title: '① 位置を決めて落とす', text: '上の荷物を左右に動かして、指を離すと落ちる（PCはマウスでクリック、← → と Space）。点線の下に落ちるよ。' },
      { title: '② 回して形を合わせる', text: '下の「左に回す」「右に回す」ボタン（PCは Q／E）で45度ずつ回せる。平らな面を上にすると次が乗せやすい。' },
      { title: '③ 出発ラインまで積む', text: 'てっぺんが出発ラインに届いて、全部の荷物が止まると出発！ 全8件を運べばクリア。右上の「次の荷物」も見ておこう。' },
      { title: '④ 落とすと失敗', text: '荷台から落ちると×が付く。1件で3つ落とすとゲームオーバー。運転席の屋根に乗せるのはOK。' },
    ],
    howtoZukan: '出発のときに荷台に載っていた荷物は「荷物の図鑑」に集まる。全15種類を集めよう。',
    howtoTouch: 'タッチ：画面を左右になぞって位置を決め、指を離すと落とす。下のボタンで回す',
    howtoKeys: 'キーボード：← → で動かす、Space（↓）で落とす、Q／E で回す、Esc で一時停止。マウスは動かしてクリックで落とす',

    // プレイ中
    hudJob: '{n}/{of}件目',
    next: '次の荷物',
    drops: '落とした',
    targetLabel: '出発ライン {m}m',
    height: 'いまの高さ {m}m',
    jobIntro: '{n}件目：{name}さんの引っ越し',
    jobGoal: '出発ライン {m}m まで積もう',
    hold: 'このまま…',
    depart: '出発！',
    departScore: '+{score}点',
    fell: '落ちた！',
    failed: '荷物を落としすぎた…',
    rotL: '⟲ 左に回す',
    rotR: '右に回す ⟳',
    customers: ['いなば', 'こまつ', 'さわだ', 'たかの', 'のぐち', 'はやせ', 'みずき', 'よしおか'],
    itemNames: {
      box: '段ボール', bigBox: '大きい段ボール', tansu: 'たんす', futon: 'ふとん', tv: 'テレビ',
      ball: 'ボール', plush: 'ぬいぐるみ', pot: '鉢植え', lamp: 'スタンド', shelf: '三角の棚', chair: 'いす', desk: 'つくえ',
      fridge: '冷蔵庫', sofa: 'ソファ', clock: '置き時計',
    },
    // 図鑑
    zukan: '荷物の図鑑',
    zukanTitle: '荷物の図鑑 {n}/{of}',
    zukanUnknown: '？？？',
    zukanCount: '{n}回 運んだ',
    zukanNew: '図鑑に追加：{name}',
    zukanLine: '荷物の図鑑：{n}/{of}種類',
  },
};

export function t(key, vars = {}) {
  const table = TEXTS[CONFIG.lang] ?? TEXTS.ja;
  const s = table[key] ?? TEXTS.ja[key] ?? key;
  if (typeof s !== 'string') return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
