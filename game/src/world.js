// World generation for Kepulauan Senja (Twilight Isles): a six-island archipelago
// with terrain, landmarks, NPCs, lanterns, boats and collectibles.
// Pure module: no DOM, no canvas, deterministic for a given seed, so the
// headless logic test can import it in Node.

import { fbm, mulberry32, intRange, range } from './random.js';

export const TILE = 48;
export const WORLD_W = 80; // tiles
export const WORLD_H = 60; // tiles
export const WORLD_PX_W = WORLD_W * TILE;
export const WORLD_PX_H = WORLD_H * TILE;

export const TERRAIN = {
  DEEP: 0,
  SHALLOW: 1,
  SAND: 2,
  GRASS: 3,
  FOREST: 4,
  MOUNTAIN: 5,
  PATH: 6,
};

export const ISLANDS = [
  { name: 'Pulau Desa', cx: 18, cy: 44, r: 12 },
  { name: 'Pulau Mercusuar', cx: 16, cy: 12, r: 8 },
  { name: 'Pulau Kuil', cx: 40, cy: 30, r: 11 },
  { name: 'Pulau Pasar', cx: 63, cy: 40, r: 9 },
  { name: 'Pulau Gunung', cx: 62, cy: 13, r: 10 },
  { name: 'Pulau Bambu', cx: 40, cy: 52, r: 9 },
];

// Shallow sandbars you can wade across on foot; other crossings need a boat.
export const SANDBARS = [
  { ax: 24, ay: 42, bx: 32, by: 34 }, // Desa -> Kuil
  { ax: 40, ay: 40, bx: 40, by: 46 }, // Kuil -> Bambu
  { ax: 58, ay: 22, bx: 60, by: 31 }, // Gunung -> Pasar
];

// Dirt paths inside the islands, drawn as PATH tiles.
export const PATHS = [
  { ax: 18, ay: 46, bx: 24, by: 38 }, // village -> dock
  { ax: 18, ay: 44, bx: 40, by: 30 }, // village -> shrine road (via sandbar)
  { ax: 40, ay: 30, bx: 63, by: 40 }, // shrine -> market (via boat, path on land)
  { ax: 16, ay: 14, bx: 16, by: 20 }, // lighthouse -> shore
];

export const LANDMARKS = [
  { id: 'village', name: 'Desa Nelayan', tx: 18, ty: 44, kind: 'village' },
  { id: 'lighthouse', name: 'Mercusuar Cahaya', tx: 16, ty: 12, kind: 'lighthouse' },
  { id: 'shrine', name: 'Kuil Senja', tx: 40, ty: 30, kind: 'shrine' },
  { id: 'market', name: 'Pasar Apung', tx: 63, ty: 40, kind: 'market' },
  { id: 'volcano', name: 'Gunung Senja', tx: 62, ty: 13, kind: 'volcano' },
  { id: 'bamboo', name: 'Hutan Bambu', tx: 40, ty: 52, kind: 'bamboo' },
];

export const NPCS = [
  { id: 'pakjaya', name: 'Pak Jaya', role: 'Nelayan Tua', tx: 18, ty: 46, color: '#e07b39' },
  { id: 'ibusari', name: 'Ibu Sari', role: 'Pedagang Pasar', tx: 63, ty: 42, color: '#c94f6d' },
  { id: 'raka', name: 'Raka', role: 'Penjaga Mercusuar', tx: 15, ty: 15, color: '#3f7fbf' },
  { id: 'biksu', name: 'Biksu Senja', role: 'Penjaga Kuil', tx: 40, ty: 32, color: '#8a6fd6' },
];

export const LANTERNS = [
  { id: 0, name: 'Lentera Desa', tx: 18, ty: 42 },
  { id: 1, name: 'Lentera Dermaga', tx: 24, ty: 38 },
  { id: 2, name: 'Lentera Mercusuar', tx: 17, ty: 13 },
  { id: 3, name: 'Lentera Kuil', tx: 40, ty: 28 },
  { id: 4, name: 'Lentera Pasar', tx: 63, ty: 38 },
  { id: 5, name: 'Lentera Gunung', tx: 58, ty: 12 },
  { id: 6, name: 'Lentera Bambu', tx: 40, ty: 50 },
  { id: 7, name: 'Lentera Gosong', tx: 31, ty: 37 },
];

export const BEACONS = [
  { id: 0, tx: 15, ty: 11 },
  { id: 1, tx: 17, ty: 11 },
  { id: 2, tx: 16, ty: 10 },
];

const DOCK_ANCHORS = [
  { id: 0, tx: 25, ty: 38, name: 'Dermaga Desa' },
  { id: 1, tx: 33, ty: 34, name: 'Dermaga Kuil' },
  { id: 2, tx: 57, ty: 38, name: 'Dermaga Pasar' },
];

export function tileIndex(tx, ty) {
  return ty * WORLD_W + tx;
}

export function inBounds(tx, ty) {
  return tx >= 0 && ty >= 0 && tx < WORLD_W && ty < WORLD_H;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function buildWorld(seed = 1) {
  const rng = mulberry32(seed);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);

  for (let ty = 0; ty < WORLD_H; ty++) {
    for (let tx = 0; tx < WORLD_W; tx++) {
      let best = Infinity;
      let bi = -1;
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        const d = Math.hypot(tx - isl.cx, ty - isl.cy) - isl.r;
        if (d < best) {
          best = d;
          bi = i;
        }
      }
      const wobble = fbm(tx * 0.12, ty * 0.12, seed + 3) * 1.6;
      const d = best + wobble;
      let t;
      if (d > 2.2) t = TERRAIN.DEEP;
      else if (d > 0.4) t = TERRAIN.SHALLOW;
      else if (d > -1.2) t = TERRAIN.SAND;
      else {
        const elev = fbm(tx * 0.08, ty * 0.08, seed + 7);
        const veg = fbm(tx * 0.15, ty * 0.15, seed + 11);
        if (bi === 4 && Math.hypot(tx - 62, ty - 13) < 4.5) t = TERRAIN.MOUNTAIN;
        else if (elev > 0.52) t = TERRAIN.MOUNTAIN;
        else if (veg > 0.22) t = TERRAIN.FOREST;
        else t = TERRAIN.GRASS;
      }
      tiles[tileIndex(tx, ty)] = t;
    }
  }

  // Sandbars: shallow causeways you can wade across.
  for (const bar of SANDBARS) {
    for (let ty = 0; ty < WORLD_H; ty++) {
      for (let tx = 0; tx < WORLD_W; tx++) {
        if (distToSegment(tx, ty, bar.ax, bar.ay, bar.bx, bar.by) < 1.6) {
          const i = tileIndex(tx, ty);
          if (tiles[i] === TERRAIN.DEEP) tiles[i] = TERRAIN.SHALLOW;
        }
      }
    }
  }

  // Dirt paths on land.
  for (const p of PATHS) {
    for (let ty = 0; ty < WORLD_H; ty++) {
      for (let tx = 0; tx < WORLD_W; tx++) {
        if (distToSegment(tx, ty, p.ax, p.ay, p.bx, p.by) < 1.1) {
          const i = tileIndex(tx, ty);
          if (tiles[i] === TERRAIN.GRASS || tiles[i] === TERRAIN.FOREST || tiles[i] === TERRAIN.SAND) {
            tiles[i] = TERRAIN.PATH;
          }
        }
      }
    }
  }

  // Flatten the ground under landmarks, lanterns, beacons, NPCs and docks so
  // every objective stands on walkable land.
  const flatten = (tx, ty, radius) => {
    for (let y = ty - radius; y <= ty + radius; y++) {
      for (let x = tx - radius; x <= tx + radius; x++) {
        if (!inBounds(x, y)) continue;
        if (Math.hypot(x - tx, y - ty) > radius + 0.4) continue;
        const i = tileIndex(x, y);
        if (tiles[i] === TERRAIN.MOUNTAIN || tiles[i] === TERRAIN.FOREST) tiles[i] = TERRAIN.GRASS;
      }
    }
  };
  for (const lm of LANDMARKS) flatten(lm.tx, lm.ty, lm.kind === 'volcano' ? 1 : 2);
  for (const l of LANTERNS) flatten(l.tx, l.ty, 1);
  for (const b of BEACONS) flatten(b.tx, b.ty, 1);
  for (const n of NPCS) flatten(n.tx, n.ty, 1);
  // Lantern 5 sits on the volcano rim: keep it walkable grass.
  tiles[tileIndex(58, 12)] = TERRAIN.GRASS;
  // Lantern 7 stands on the sandbar: keep it shallow (wadeable).
  tiles[tileIndex(31, 37)] = TERRAIN.SHALLOW;

  // Resolve each dock to the nearest shore tile beside its anchor: a dock
  // must stand on land with water next to it, or the boat can never reach it.
  const docks = DOCK_ANCHORS.map((a) => {
    let best = null;
    let bestD = Infinity;
    for (let r = 0; r <= 6 && !best; r++) {
      for (let ty = a.ty - r; ty <= a.ty + r; ty++) {
        for (let tx = a.tx - r; tx <= a.tx + r; tx++) {
          if (Math.max(Math.abs(tx - a.tx), Math.abs(ty - a.ty)) !== r) continue;
          if (!inBounds(tx, ty)) continue;
          const t = tiles[tileIndex(tx, ty)];
          if (t !== TERRAIN.SAND && t !== TERRAIN.GRASS && t !== TERRAIN.PATH && t !== TERRAIN.FOREST) continue;
          let water = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = tx + dx;
            const ny = ty + dy;
            if (!inBounds(nx, ny)) continue;
            const nt = tiles[tileIndex(nx, ny)];
            if (nt === TERRAIN.DEEP || nt === TERRAIN.SHALLOW) water = true;
          }
          if (!water) continue;
          const d = Math.hypot(tx - a.tx, ty - a.ty);
          if (d < bestD) {
            bestD = d;
            best = { id: a.id, tx, ty, name: a.name };
          }
        }
      }
    }
    return best ?? { id: a.id, tx: a.tx, ty: a.ty, name: a.name };
  });

  // Coins on grass/sand, shells on sand near the shore.
  const coins = [];
  const shells = [];
  let guard = 0;
  while (coins.length < 40 && guard++ < 4000) {
    const tx = intRange(rng, 2, WORLD_W - 3);
    const ty = intRange(rng, 2, WORLD_H - 3);
    const t = tiles[tileIndex(tx, ty)];
    if (t === TERRAIN.GRASS || t === TERRAIN.SAND || t === TERRAIN.PATH) {
      coins.push({ tx, ty, x: tx * TILE + 24, y: ty * TILE + 24, taken: false });
    }
  }
  guard = 0;
  while (shells.length < 12 && guard++ < 4000) {
    const tx = intRange(rng, 2, WORLD_W - 3);
    const ty = intRange(rng, 2, WORLD_H - 3);
    if (tiles[tileIndex(tx, ty)] === TERRAIN.SAND) {
      shells.push({ tx, ty, x: tx * TILE + 24, y: ty * TILE + 24, taken: false });
    }
  }

  // Decorations: trees on forest, rocks on mountain, flowers on grass.
  const decor = [];
  for (let ty = 0; ty < WORLD_H; ty++) {
    for (let tx = 0; tx < WORLD_W; tx++) {
      const t = tiles[tileIndex(tx, ty)];
      const r = rng();
      if (t === TERRAIN.FOREST && r < 0.55) {
        decor.push({ kind: 'tree', x: tx * TILE + range(rng, 10, 38), y: ty * TILE + range(rng, 10, 38), s: range(rng, 0.8, 1.3) });
      } else if (t === TERRAIN.MOUNTAIN && r < 0.3) {
        decor.push({ kind: 'rock', x: tx * TILE + range(rng, 10, 38), y: ty * TILE + range(rng, 10, 38), s: range(rng, 0.7, 1.2) });
      } else if (t === TERRAIN.GRASS && r < 0.06) {
        decor.push({ kind: 'flower', x: tx * TILE + range(rng, 10, 38), y: ty * TILE + range(rng, 10, 38), s: 1 });
      }
    }
  }

  // Park each boat on the nearest sailable tile beside its dock, so it never
  // spawns on land (the dock tile itself is shore, not water).
  const boats = docks.map((d, i) => {
    let bx = d.tx + 1;
    let by = d.ty;
    outer: for (let r = 1; r <= 8; r++) {
      for (let ty = d.ty - r; ty <= d.ty + r; ty++) {
        for (let tx = d.tx - r; tx <= d.tx + r; tx++) {
          if (Math.max(Math.abs(tx - d.tx), Math.abs(ty - d.ty)) !== r) continue;
          if (!inBounds(tx, ty)) continue;
          const t = tiles[tileIndex(tx, ty)];
          if (t === TERRAIN.DEEP || t === TERRAIN.SHALLOW) {
            bx = tx;
            by = ty;
            break outer;
          }
        }
      }
    }
    return { id: i, dock: d.id, x: bx * TILE + 24, y: by * TILE + 24, angle: 0 };
  });

  return {
    seed,
    tiles,
    coins,
    shells,
    decor,
    lanterns: LANTERNS.map((l) => ({ ...l, x: l.tx * TILE + 24, y: l.ty * TILE + 24, lit: false })),
    beacons: BEACONS.map((b) => ({ ...b, x: b.tx * TILE + 24, y: b.ty * TILE + 24, lit: false })),
    npcs: NPCS.map((n) => ({ ...n, x: n.tx * TILE + 24, y: n.ty * TILE + 24 })),
    landmarks: LANDMARKS.map((l) => ({ ...l, x: l.tx * TILE + 24, y: l.ty * TILE + 24 })),
    docks: docks.map((d) => ({ ...d, x: d.tx * TILE + 24, y: d.ty * TILE + 24 })),
    boats,
  };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (!inBounds(tx, ty)) return TERRAIN.DEEP;
  return world.tiles[tileIndex(tx, ty)];
}

export function isWalkable(world, px, py) {
  const t = tileAt(world, px, py);
  return t === TERRAIN.SHALLOW || t === TERRAIN.SAND || t === TERRAIN.GRASS || t === TERRAIN.FOREST || t === TERRAIN.PATH;
}

export function isSailable(world, px, py) {
  const t = tileAt(world, px, py);
  return t === TERRAIN.DEEP || t === TERRAIN.SHALLOW;
}

export function moveSpeed(world, px, py, inBoat) {
  if (inBoat) return 260;
  const t = tileAt(world, px, py);
  if (t === TERRAIN.SHALLOW) return 90;
  if (t === TERRAIN.FOREST) return 120;
  if (t === TERRAIN.PATH) return 200;
  return 170;
}

// Breadth-first reachability over walkable tiles (on foot), from a pixel point.
export function reachableOnFoot(world, startX, startY) {
  const seen = new Uint8Array(WORLD_W * WORLD_H);
  const sx = Math.floor(startX / TILE);
  const sy = Math.floor(startY / TILE);
  if (!inBounds(sx, sy) || !isWalkable(world, startX, startY)) return seen;
  const queue = [[sx, sy]];
  seen[tileIndex(sx, sy)] = 1;
  while (queue.length > 0) {
    const [cx, cy] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny) || seen[tileIndex(nx, ny)]) continue;
      if (!isWalkable(world, nx * TILE + 24, ny * TILE + 24)) continue;
      seen[tileIndex(nx, ny)] = 1;
      queue.push([nx, ny]);
    }
  }
  return seen;
}

// Breadth-first reachability over sailable tiles (by boat).
export function reachableByBoat(world, startX, startY) {
  const seen = new Uint8Array(WORLD_W * WORLD_H);
  const sx = Math.floor(startX / TILE);
  const sy = Math.floor(startY / TILE);
  if (!inBounds(sx, sy) || !isSailable(world, startX, startY)) return seen;
  const queue = [[sx, sy]];
  seen[tileIndex(sx, sy)] = 1;
  while (queue.length > 0) {
    const [cx, cy] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny) || seen[tileIndex(nx, ny)]) continue;
      if (!isSailable(world, nx * TILE + 24, ny * TILE + 24)) continue;
      seen[tileIndex(nx, ny)] = 1;
      queue.push([nx, ny]);
    }
  }
  return seen;
}
