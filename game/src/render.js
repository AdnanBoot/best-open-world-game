// All drawing for Kepulauan Senja: terrain, landmarks, characters, HUD, minimap,
// day/night tint, title and win screens. Browser only (canvas 2D).

import { TILE, WORLD_W, WORLD_H, WORLD_PX_W, WORLD_PX_H, TERRAIN, tileIndex } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;

const TILE_COLORS = {
  [TERRAIN.DEEP]: '#1d4e7d',
  [TERRAIN.SHALLOW]: '#3f8fb8',
  [TERRAIN.SAND]: '#e6d199',
  [TERRAIN.GRASS]: '#6fae4e',
  [TERRAIN.FOREST]: '#4a8a3c',
  [TERRAIN.MOUNTAIN]: '#8d8578',
  [TERRAIN.PATH]: '#c9a86a',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function buildTerrainCanvas(world) {
  const c = document.createElement('canvas');
  c.width = WORLD_PX_W;
  c.height = WORLD_PX_H;
  const ctx = c.getContext('2d');
  for (let ty = 0; ty < WORLD_H; ty++) {
    for (let tx = 0; tx < WORLD_W; tx++) {
      const t = world.tiles[tileIndex(tx, ty)];
      ctx.fillStyle = TILE_COLORS[t];
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      // Subtle checker variation so flat colour reads as terrain.
      if ((tx + ty) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
      if (t === TERRAIN.DEEP && (tx * 7 + ty * 13) % 11 === 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx * TILE + 8, ty * TILE + 24);
        ctx.quadraticCurveTo(tx * TILE + 24, ty * TILE + 18, tx * TILE + 40, ty * TILE + 24);
        ctx.stroke();
      }
      if (t === TERRAIN.SAND && (tx * 5 + ty * 3) % 9 === 0) {
        ctx.fillStyle = 'rgba(120,90,40,0.25)';
        ctx.beginPath();
        ctx.arc(tx * TILE + 24, ty * TILE + 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const d of world.decor) {
    if (d.kind === 'tree') {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(d.x - 2, d.y, 4, 10 * d.s);
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - 22 * d.s);
      ctx.lineTo(d.x - 12 * d.s, d.y + 2);
      ctx.lineTo(d.x + 12 * d.s, d.y + 2);
      ctx.closePath();
      ctx.fill();
    } else if (d.kind === 'rock') {
      ctx.fillStyle = '#6f6a60';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 8 * d.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(d.x - 2, d.y - 2, 3 * d.s, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = '#f2e14c';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

export function buildMinimapCanvas(world) {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  for (let ty = 0; ty < WORLD_H; ty++) {
    for (let tx = 0; tx < WORLD_W; tx++) {
      ctx.fillStyle = TILE_COLORS[world.tiles[tileIndex(tx, ty)]];
      ctx.fillRect(tx, ty, 1, 1);
    }
  }
  return c;
}

function drawLandmark(ctx, lm, time) {
  const x = lm.x;
  const y = lm.y;
  ctx.save();
  ctx.translate(x, y);
  if (lm.kind === 'village') {
    for (const [dx, dy, w] of [[-70, -30, 46], [10, -44, 40], [-30, 30, 52], [56, 20, 38]]) {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(dx, dy, w, 30);
      ctx.fillStyle = '#b3402e';
      ctx.beginPath();
      ctx.moveTo(dx - 4, dy);
      ctx.lineTo(dx + w / 2, dy - 18);
      ctx.lineTo(dx + w + 4, dy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DESA NELAYAN', 0, 78);
  } else if (lm.kind === 'lighthouse') {
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(-14, -90, 28, 90);
    ctx.fillStyle = '#c23b2e';
    ctx.fillRect(-14, -70, 28, 12);
    ctx.fillRect(-14, -38, 28, 12);
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(-18, -102, 36, 14);
    const glow = 0.5 + 0.5 * Math.sin(time * 2.4);
    ctx.fillStyle = `rgba(255, 240, 150, ${0.55 + 0.45 * glow})`;
    ctx.beginPath();
    ctx.arc(0, -95, 8, 0, Math.PI * 2);
    ctx.fill();
    if (time > 0.6) {
      ctx.fillStyle = 'rgba(255, 240, 150, 0.10)';
      ctx.beginPath();
      ctx.moveTo(0, -95);
      ctx.lineTo(220, -150);
      ctx.lineTo(220, -40);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MERCUSUAR CAHAYA', 0, 34);
  } else if (lm.kind === 'shrine') {
    ctx.strokeStyle = '#b3402e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-34, -52);
    ctx.lineTo(-34, 0);
    ctx.moveTo(34, -52);
    ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-44, -52);
    ctx.lineTo(44, -52);
    ctx.moveTo(-38, -66);
    ctx.lineTo(38, -66);
    ctx.stroke();
    ctx.fillStyle = '#8a6fd6';
    ctx.fillRect(-20, -30, 40, 30);
    ctx.fillStyle = '#5b3fa8';
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.lineTo(0, -48);
    ctx.lineTo(26, -30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KUIL SENJA', 0, 34);
  } else if (lm.kind === 'market') {
    for (const [dx, c1, c2] of [[-64, '#e07b39', '#f2e14c'], [0, '#3f7fbf', '#f2f2f2'], [58, '#c94f6d', '#f2e14c']]) {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(dx, -6, 44, 22);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(dx - 4, -6);
      ctx.lineTo(dx + 22, -26);
      ctx.lineTo(dx + 48, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(dx + 22, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PASAR APUNG', 20, 58);
  } else if (lm.kind === 'volcano') {
    ctx.fillStyle = '#6f5a48';
    ctx.beginPath();
    ctx.moveTo(-90, 40);
    ctx.lineTo(-30, -70);
    ctx.lineTo(30, -70);
    ctx.lineTo(90, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2572b';
    ctx.beginPath();
    ctx.moveTo(-30, -70);
    ctx.lineTo(30, -70);
    ctx.lineTo(16, -46);
    ctx.lineTo(-16, -46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,120,120,0.5)';
    ctx.beginPath();
    ctx.arc(-6 + Math.sin(time * 0.7) * 8, -96, 10, 0, Math.PI * 2);
    ctx.arc(8, -112, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUNUNG SENJA', 0, 72);
  } else if (lm.kind === 'bamboo') {
    ctx.strokeStyle = '#2f7d33';
    ctx.lineWidth = 5;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 14, 10);
      ctx.lineTo(i * 14 + 6, -70 - ((i * 13) % 17));
      ctx.stroke();
    }
    ctx.fillStyle = '#f4e3b2';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HUTAN BAMBU', 0, 44);
  }
  ctx.restore();
}

function drawBoat(ctx, boat, bob) {
  ctx.save();
  ctx.translate(boat.x, boat.y + Math.sin(bob) * 2);
  ctx.rotate(boat.angle || 0);
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86a35';
  ctx.fillRect(-26, -8, 52, 6);
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -38);
  ctx.stroke();
  ctx.fillStyle = '#f2e8c9';
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(0, -10);
  ctx.lineTo(24, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, bob) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const hop = p.moving ? Math.abs(Math.sin(bob * 6)) * 3 : 0;
  ctx.translate(0, -hop);
  // Body: teal tunic.
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath();
  ctx.arc(0, 2, 12, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat (caping).
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.moveTo(-16, -14);
  ctx.lineTo(0, -26);
  ctx.lineTo(16, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a44a';
  ctx.fillRect(-16, -15, 32, 2);
  ctx.restore();
}

function drawLantern(ctx, l, night) {
  ctx.save();
  ctx.translate(l.x, l.y);
  if (night > 0.25 && l.lit) {
    const g = ctx.createRadialGradient(0, -8, 4, 0, -8, 60);
    g.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    g.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -8, 60, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d5a55';
  ctx.fillRect(-5, -2, 10, 14);
  ctx.fillStyle = l.lit ? '#ffb650' : '#9a9a9a';
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3630';
  ctx.beginPath();
  ctx.moveTo(-9, -16);
  ctx.lineTo(0, -24);
  ctx.lineTo(9, -16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNpc(ctx, npc, bob) {
  ctx.save();
  ctx.translate(npc.x, npc.y + Math.sin(bob + npc.tx) * 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = npc.color;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(npc.name, 0, -28);
  ctx.restore();
}

// 0 = full day, 1 = deep night.
export function nightFactor(time) {
  if (time < 0.5) return 0;
  if (time < 0.62) return (time - 0.5) / 0.12 * 0.55;
  if (time < 0.9) return 0.55 + ((time - 0.62) / 0.28) * 0.45;
  return 1 - ((time - 0.9) / 0.1) * 0.7;
}

export function timeLabel(time) {
  if (time < 0.25) return 'Fajar';
  if (time < 0.5) return 'Siang';
  if (time < 0.62) return 'Senja';
  if (time < 0.9) return 'Malam';
  return 'Fajar';
}

export function drawWorld(ctx, game) {
  const { world, cam, player, time } = game;
  const night = nightFactor(time);
  ctx.drawImage(game.terrainCanvas, cam.x, cam.y, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  for (const lm of world.landmarks) drawLandmark(ctx, lm, game.elapsed);

  for (const d of world.docks) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-30, -8, 60, 16);
    ctx.fillStyle = '#a86a35';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 12 - 2, -8, 4, 16);
    ctx.restore();
  }

  for (const b of world.boats) {
    if (player.inBoat && player.boatId === b.id) continue;
    drawBoat(ctx, b, game.elapsed + b.id);
  }

  for (const c of world.coins) {
    if (c.taken) continue;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Rp', 0, 3);
    ctx.restore();
  }
  for (const s of world.shells) {
    if (s.taken) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = '#f2d7e8';
    ctx.beginPath();
    ctx.arc(0, 0, 7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const b of world.beacons) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = '#5d5a55';
    ctx.fillRect(-6, 0, 12, 12);
    ctx.fillStyle = b.lit ? '#ff8c2e' : '#8a8a8a';
    ctx.beginPath();
    ctx.arc(0, -4, b.lit ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const l of world.lanterns) drawLantern(ctx, l, night);
  for (const n of world.npcs) drawNpc(ctx, n, game.elapsed);

  if (player.inBoat) {
    const boat = world.boats[player.boatId];
    drawBoat(ctx, { ...boat, x: player.x, y: player.y, angle: player.angle }, game.elapsed);
    ctx.save();
    ctx.translate(player.x, player.y - 6);
    ctx.fillStyle = '#2e8b8b';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath();
    ctx.arc(0, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.lineTo(0, -22);
    ctx.lineTo(13, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    drawPlayer(ctx, player, game.elapsed);
  }

  // Particles (splashes, sparkles).
  for (const pt of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Day/night tint + sunset wash.
  if (night > 0.02) {
    ctx.fillStyle = `rgba(10, 16, 48, ${night * 0.42})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (time >= 0.5 && time < 0.62) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.14 * (1 - (time - 0.5) / 0.12)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawMinimap(ctx, game) {
  const W = 216;
  const H = 162;
  const X = VIEW_W - W - 16;
  const Y = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
  roundRect(ctx, X - 6, Y - 6, W + 12, H + 30, 10);
  ctx.fill();
  ctx.drawImage(game.minimapCanvas, X, Y, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(X, Y, W, H);
  const sx = W / WORLD_PX_W;
  const sy = H / WORLD_PX_H;
  // Route: dotted line from player to the active target.
  const target = game.activeTarget();
  if (target) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(X + game.player.x * sx, Y + game.player.y * sy);
    ctx.lineTo(X + target.x * sx, Y + target.y * sy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(X + target.x * sx, Y + target.y * sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const l of game.world.lanterns) {
    ctx.fillStyle = l.lit ? '#ffb650' : '#cfcfcf';
    ctx.beginPath();
    ctx.arc(X + l.x * sx, Y + l.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const n of game.world.npcs) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(X + n.x * sx, Y + n.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Player arrow.
  ctx.save();
  ctx.translate(X + game.player.x * sx, Y + game.player.y * sy);
  ctx.rotate(game.player.angle);
  ctx.fillStyle = '#2ee6a8';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA — KEPULAUAN SENJA', X, Y + H + 16);
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const { player, quests, time } = game;
  ctx.save();
  // Quest tracker, top-left.
  ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
  roundRect(ctx, 16, 16, 300, 118, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MISI', 30, 40);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '13px sans-serif';
  const lines = game.questLines();
  lines.forEach((line, i) => ctx.fillText(line, 30, 62 + i * 20));

  // Clock, top-center.
  ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
  roundRect(ctx, VIEW_W / 2 - 90, 16, 180, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const hours = Math.floor(time * 24);
  const mins = Math.floor((time * 24 - hours) * 60);
  ctx.fillText(`${timeLabel(time)}  ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`, VIEW_W / 2, 42);
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(VIEW_W / 2 - 70, 48, 140, 4);
  ctx.fillStyle = '#ffb650';
  ctx.fillRect(VIEW_W / 2 - 70, 48, 140 * time, 4);

  // Coins + lanterns, bottom-left.
  ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
  roundRect(ctx, 16, VIEW_H - 56, 260, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Keping: ${game.coins}`, 30, VIEW_H - 30);
  ctx.fillStyle = '#ffb650';
  ctx.fillText(`Lentera: ${game.lanternsLit()}/8`, 160, VIEW_H - 30);

  // Context prompt, bottom-center.
  if (game.prompt) {
    ctx.font = 'bold 16px sans-serif';
    const w = ctx.measureText(game.prompt).width + 36;
    ctx.fillStyle = 'rgba(8, 14, 28, 0.85)';
    roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 96, w, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, VIEW_W / 2, VIEW_H - 72);
  }

  // Notices (toasts).
  game.notices.forEach((n, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, n.life));
    ctx.font = 'bold 14px sans-serif';
    const w = ctx.measureText(n.text).width + 28;
    ctx.fillStyle = 'rgba(20, 40, 20, 0.9)';
    roundRect(ctx, VIEW_W / 2 - w / 2, 66 + i * 34, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#bff0c0';
    ctx.textAlign = 'center';
    ctx.fillText(n.text, VIEW_W / 2, 66 + i * 34 + 19);
  });
  ctx.restore();
}

export function drawDialog(ctx, game) {
  const d = game.dialog;
  if (!d) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 14, 28, 0.92)';
  roundRect(ctx, 140, VIEW_H - 190, VIEW_W - 280, 130, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 2;
  roundRect(ctx, 140, VIEW_H - 190, VIEW_W - 280, 130, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${d.npc.name} — ${d.npc.role}`, 164, VIEW_H - 158);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '15px sans-serif';
  const words = d.line.split(' ');
  let line = '';
  let y = VIEW_H - 130;
  for (const w of words) {
    if (ctx.measureText(line + w).width > VIEW_W - 340) {
      ctx.fillText(line, 164, y);
      line = '';
      y += 22;
    }
    line += w + ' ';
  }
  ctx.fillText(line, 164, y);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Tekan E untuk lanjut', 164, VIEW_H - 76);
  ctx.restore();
}

export function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('KEPULAUAN SENJA', VIEW_W / 2, 190);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Sebuah dunia terbuka di antara enam pulau', VIEW_W / 2, 232);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe0f5';
  const feats = [
    'Jelajahi 6 pulau dengan berjalan kaki atau naik perahu',
    'Nyalakan 8 Lentera Senja dan bantu warga desa',
    'Peta, misi, siang-malam, dan Festival Senja menantimu',
  ];
  feats.forEach((f, i) => ctx.fillText(f, VIEW_W / 2, 292 + i * 28));
  ctx.fillStyle = '#2ee6a8';
  roundRect(ctx, VIEW_W / 2 - 190, 420, 380, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#06281c';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('KLIK / ENTER UNTUK BERMAIN', VIEW_W / 2, 455);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '14px sans-serif';
  ctx.fillText('WASD / panah — bergerak   ·   E — bicara & berinteraksi   ·   Shift — lari   ·   P — jeda', VIEW_W / 2, 520);
  ctx.fillText('Dunia dibuat dengan seed tetap: setiap permainan sama, setiap rute bisa dipilih.', VIEW_W / 2, 546);
  ctx.restore();
}

export function drawWin(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('FESTIVAL SENJA!', VIEW_W / 2, 220);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Kedelapan lentera menyala. Kuil Senja bersinar, dan seluruh kepulauan merayakannya.', VIEW_W / 2, 266);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#cfe0f5';
  const mins = Math.floor(game.playSeconds / 60);
  const secs = Math.floor(game.playSeconds % 60);
  ctx.fillText(`Waktu berlayar: ${mins}m ${secs}d   ·   Keping: ${game.coins}   ·   Misi selesai: ${game.questsDone()}/4`, VIEW_W / 2, 320);
  ctx.fillStyle = '#2ee6a8';
  roundRect(ctx, VIEW_W / 2 - 170, 380, 340, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#06281c';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('ENTER — MAIN LAGI', VIEW_W / 2, 412);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '16px sans-serif';
  ctx.fillText('Tekan P untuk lanjut', VIEW_W / 2, VIEW_H / 2 + 36);
  ctx.restore();
}
