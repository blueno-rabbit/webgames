// 物理の世界（matter-js）。トラックの荷台・運転席・地面と、荷物の体を作る。
// matter-js は index.html で cdnjs から読み込む（グローバルの Matter）。
import { CONFIG } from '../config.js';

const P = CONFIG.physics;
const T = CONFIG.truck;

export const hasPhysics = () => typeof globalThis.Matter !== 'undefined';

/** 件ごとの世界を作る。bedWidth は荷台の長さ */
export function createWorld(bedWidth, onImpact, onLand) {
  const { Engine, Bodies, Composite, Events } = globalThis.Matter;
  const engine = Engine.create({
    gravity: { x: 0, y: P.gravity },
    positionIterations: P.positionIterations,
    velocityIterations: P.velocityIterations,
    enableSleeping: false,
  });
  const bedRight = T.bedLeft + bedWidth;
  const opt = { isStatic: true, friction: P.friction, frictionStatic: P.frictionStatic, restitution: 0 };
  const bed = Bodies.rectangle(T.bedLeft + bedWidth / 2, T.bedTop + T.bedThick / 2, bedWidth, T.bedThick, opt);
  const cab = Bodies.rectangle(bedRight + T.cabWidth / 2, T.bedTop - T.cabHeight / 2 + T.bedThick / 2, T.cabWidth, T.cabHeight + T.bedThick, opt);
  const ground = Bodies.rectangle(CONFIG.view.width / 2, T.groundY + 40, CONFIG.view.width * 3, 80, opt);
  Composite.add(engine.world, [bed, cab, ground]);

  // ぶつかったときの音（強さで鳴らすかを決める）。落とした荷物が最初に何かに触れたら「着地」
  Events.on(engine, 'collisionStart', (ev) => {
    for (const pair of ev.pairs) {
      const a = pair.bodyA.parent, b = pair.bodyB.parent;
      const sp = Math.max(a.speed || 0, b.speed || 0);
      for (const body of [a, b]) {
        if (body.kind && !body.landed) {
          body.landed = true;
          const c = pair.collision?.supports?.[0] ?? { x: body.position.x, y: body.bounds.max.y };
          onLand?.(body, c, sp);
        }
      }
      if (sp > 2.5) onImpact?.(sp, (a.speed >= b.speed ? a : b).kind ?? a.kind ?? b.kind); // 荷物の種類は音の材質に使う
    }
  });

  return { engine, bedLeft: T.bedLeft, bedRight, cabRight: bedRight + T.cabWidth, items: [] };
}

/** 荷物の形の頂点（中心が 0,0）。体と、落とす前の表示の両方に使う */
function partsFor(def) {
  const { Bodies } = globalThis.Matter;
  const o = { friction: def.friction ?? P.friction, frictionStatic: P.frictionStatic, restitution: def.restitution ?? P.restitution, density: P.density };
  switch (def.shape) {
    case 'circle': return [Bodies.circle(0, 0, def.r, o)];
    case 'trapezoid': return [Bodies.trapezoid(0, 0, def.w, def.h, def.slope, o)];
    case 'tri': {
      const r = def.r;
      return [Bodies.fromVertices(0, 0, [[{ x: 0, y: -r }, { x: r * 0.87, y: r * 0.5 }, { x: -r * 0.87, y: r * 0.5 }]], o)];
    }
    case 'poly': return [Bodies.polygon(0, 0, def.sides, def.r, o)];
    case 'sofa': {
      // 正面から見たソファ：下の座面（横いっぱい）と、上の背もたれ（まん中）
      const { w, h } = def;
      const baseH = h * 0.58;
      const base = Bodies.rectangle(0, h / 2 - baseH / 2, w, baseH, o);
      const back = Bodies.rectangle(0, -h / 2 + (h - baseH) / 2, w * 0.68, h - baseH, o);
      return [base, back];
    }
    case 'chair': {
      // 横から見たいす：左の背もたれ（上から下まで）、座面、右の前脚
      const { w, h } = def;
      const back = Bodies.rectangle(-w / 2 + 6, 0, 12, h, o);
      const seat = Bodies.rectangle(0, h * 0.1, w, 12, o);
      const leg = Bodies.rectangle(w / 2 - 6, h * 0.1 + (h * 0.4) / 2, 12, h * 0.4, o);
      return [back, seat, leg];
    }
    case 'desk': {
      // 横から見たつくえ：天板と左右の脚
      const { w, h } = def;
      const top = Bodies.rectangle(0, -h / 2 + 7, w, 14, o);
      const legH = h - 14;
      const l = Bodies.rectangle(-w / 2 + 7, -h / 2 + 14 + legH / 2, 12, legH, o);
      const r = Bodies.rectangle(w / 2 - 7, -h / 2 + 14 + legH / 2, 12, legH, o);
      return [top, l, r];
    }
    default:
      return [Bodies.rectangle(0, 0, def.w, def.h, { ...o, chamfer: def.chamfer ? { radius: def.chamfer } : undefined })];
  }
}

/** 荷物の体を作る（まだ世界には入れない） */
export function makeItem(kind, x, y, angle) {
  const { Body } = globalThis.Matter;
  const def = CONFIG.items[kind];
  const parts = partsFor(def);
  const body = parts.length === 1 ? parts[0] : Body.create({ parts, friction: P.friction, frictionStatic: P.frictionStatic, restitution: P.restitution });
  // 画像を描く枠：回す前の外枠（重心からのずれと大きさ）
  const b = body.bounds;
  body.img = {
    dx: (b.min.x + b.max.x) / 2 - body.position.x,
    dy: (b.min.y + b.max.y) / 2 - body.position.y,
    w: b.max.x - b.min.x,
    h: b.max.y - b.min.y,
  };
  Body.setPosition(body, { x, y });
  Body.setAngle(body, angle);
  body.kind = kind;
  return body;
}

export function addItem(w, body) {
  globalThis.Matter.Composite.add(w.engine.world, body);
  w.items.push(body);
}

export function removeItem(w, body) {
  globalThis.Matter.Composite.remove(w.engine.world, body);
  const i = w.items.indexOf(body);
  if (i >= 0) w.items.splice(i, 1);
}

export function step(w, dt) {
  globalThis.Matter.Engine.update(w.engine, dt * 1000);
}

/** 荷物の左右の半分の幅（回したあと）。持っている位置を画面内に収めるのに使う */
export function halfWidth(body) {
  return (body.bounds.max.x - body.bounds.min.x) / 2;
}

/** 体の各部分の頂点の配列（描画用）。複数の部分からなる体は parts[1..] が部分 */
export function bodyPolys(body) {
  const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
  return parts.map((p) => p.vertices);
}
