'use strict';

/* Reachabilité logicielle sur grille et enveloppe de saut mesurée avec le vrai
 * noyau. Ces contrôles ne remplacent ni un parcours navigateur ni un playtest. */

class MinHeap {
  constructor() { this.items = []; }
  get length() { return this.items.length; }
  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (compare(a[parent], item) <= 0) break;
      a[i] = a[parent];
      i = parent;
    }
    a[i] = item;
  }
  pop() {
    const a = this.items;
    if (!a.length) return null;
    const root = a[0];
    const tail = a.pop();
    if (a.length) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1;
        if (left >= a.length) break;
        const right = left + 1;
        let child = left;
        if (right < a.length && compare(a[right], a[left]) < 0) child = right;
        if (compare(tail, a[child]) <= 0) break;
        a[i] = a[child];
        i = child;
      }
      a[i] = tail;
    }
    return root;
  }
}

function compare(a, b) {
  return a.f - b.f || a.h - b.h || a.key.localeCompare(b.key);
}

function heuristic(a, b) {
  const dx = Math.abs(a.ix - b.ix);
  const dz = Math.abs(a.iz - b.iz);
  return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
}

function nodeValid(S, world, ix, iz, y, step) {
  const x = ix * step;
  const z = iz * step;
  if (world.bounds && (x < world.bounds.minX || x > world.bounds.maxX || z < world.bounds.minZ || z > world.bounds.maxZ)) return false;
  if (S.collides(world, x, z, y, S.C.playerRadius)) return false;
  const ground = S.groundHeight(world, x, z, y);
  const killY = world.killY === undefined ? -12 : world.killY;
  if (!Number.isFinite(ground) || ground <= killY || Math.abs(ground - y) > S.C.stepHeight + 0.0001) return false;
  return !(world.hazards || []).some(function (h) {
    if (!S.flagAllows(world, h)) return false;
    if (h.minY !== undefined && y < h.minY) return false;
    return S.insideRect(x, z, h) && y <= (h.y || 0) + 0.05;
  });
}

function snapped(point, step, label) {
  const ix = Math.round(point.x / step);
  const iz = Math.round(point.z / step);
  const x = ix * step;
  const z = iz * step;
  if (Math.abs(x - point.x) > 0.0001 || Math.abs(z - point.z) > 0.0001) {
    throw new Error(label + ' doit être aligné sur la grille de ' + step + ' m : ' + JSON.stringify(point));
  }
  return { ix: ix, iz: iz, x: x, z: z, y: point.y || 0 };
}

function findGroundPath(S, world, start, goal, options) {
  const opts = options || {};
  const step = opts.step || 0.5;
  const y = start.y || 0;
  if (Math.abs((goal.y || 0) - y) > 0.0001) throw new Error('A* à niveau constant : start et goal doivent avoir le même y');
  const a = snapped(start, step, 'Départ');
  const b = snapped(goal, step, 'Arrivée');
  const startKey = a.ix + ',' + a.iz;
  const goalKey = b.ix + ',' + b.iz;
  if (!nodeValid(S, world, a.ix, a.iz, y, step)) return { found: false, reason: 'départ invalide', visited: 0, path: [] };
  if (!nodeValid(S, world, b.ix, b.iz, y, step)) return { found: false, reason: 'arrivée invalide', visited: 0, path: [] };

  const open = new MinHeap();
  const scores = new Map();
  const came = new Map();
  const closed = new Set();
  const h0 = heuristic(a, b);
  scores.set(startKey, 0);
  open.push({ ix: a.ix, iz: a.iz, key: startKey, g: 0, h: h0, f: h0 });
  const directions = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]
  ];
  let visited = 0;
  const maxVisited = opts.maxVisited || 100000;

  while (open.length && visited < maxVisited) {
    const current = open.pop();
    if (closed.has(current.key)) continue;
    if (current.g !== scores.get(current.key)) continue;
    closed.add(current.key);
    visited += 1;
    if (current.key === goalKey) {
      const path = [];
      let key = goalKey;
      while (key) {
        const parts = key.split(',').map(Number);
        path.push({ x: parts[0] * step, y: y, z: parts[1] * step });
        key = came.get(key);
      }
      path.reverse();
      return { found: true, visited: visited, path: path, cost: current.g * step };
    }

    for (let i = 0; i < directions.length; i += 1) {
      const d = directions[i];
      const ix = current.ix + d[0];
      const iz = current.iz + d[1];
      const key = ix + ',' + iz;
      if (closed.has(key) || !nodeValid(S, world, ix, iz, y, step)) continue;
      if (d[0] !== 0 && d[1] !== 0) {
        if (!nodeValid(S, world, current.ix + d[0], current.iz, y, step)) continue;
        if (!nodeValid(S, world, current.ix, current.iz + d[1], y, step)) continue;
      }
      const tentative = current.g + d[2];
      if (tentative >= (scores.has(key) ? scores.get(key) : Infinity)) continue;
      scores.set(key, tentative);
      came.set(key, current.key);
      const h = heuristic({ ix: ix, iz: iz }, b);
      open.push({ ix: ix, iz: iz, key: key, g: tentative, h: h, f: tentative + h });
    }
  }
  return { found: false, reason: visited >= maxVisited ? 'limite de visite' : 'composante connexe épuisée', visited: visited, path: [] };
}

function measureMaxHeightDoubleJump(S) {
  const world = {
    defaultGroundY: 0, killY: -12, platforms: [], colliders: [], groundZones: [], hazards: [],
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }
  };
  function simulate(secondFrame) {
    const p = S.createPlayer({ dash: false, run: true, doubleJump: true });
    const events = [];
    let maxY = 0;
    for (let i = 0; i < 180; i += 1) {
      S.updatePlayer(p, { moveX: 1, jumpPressed: i === 0 || i === secondFrame }, 1 / 60, world, events);
      maxY = Math.max(maxY, p.y);
      if (i > secondFrame && p.grounded) {
        return { secondFrame: secondFrame, height: maxY, distance: p.x, landFrame: i,
          doubleJump: events.some(function (e) { return e.type === 'doubleJump'; }) };
      }
    }
    return { secondFrame: secondFrame, height: maxY, distance: p.x, landFrame: null, doubleJump: false };
  }

  let best = null;
  /* Au-delà de la frame 42, le premier saut est déjà terminé : ce ne serait plus
   * un double saut. Le critère est la hauteur maximale, puis la distance à
   * hauteur égale. Ce n'est pas présenté comme la distance absolue maximale. */
  for (let frame = 1; frame <= 42; frame += 1) {
    const candidate = simulate(frame);
    if (!candidate.doubleJump || candidate.landFrame === null) continue;
    if (!best || candidate.height > best.height + 0.0000001 ||
        (Math.abs(candidate.height - best.height) <= 0.0000001 && candidate.distance > best.distance)) best = candidate;
  }
  if (!best) throw new Error('Enveloppe de double saut non mesurable');
  return best;
}

function rectangleGap(a, b) {
  const dx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2);
  const dz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2);
  return Math.hypot(dx, dz);
}

module.exports = {
  findGroundPath: findGroundPath,
  nodeValid: nodeValid,
  measureMaxHeightDoubleJump: measureMaxHeightDoubleJump,
  rectangleGap: rectangleGap
};
