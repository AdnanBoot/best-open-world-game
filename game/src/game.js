// Game state, input, movement, interaction and quests for Kepulauan Senja.
// Owns the world, the player, the clock and the dialog; render.js draws it.

import {
  TILE, WORLD_PX_W, WORLD_PX_H, buildWorld, tileAt, isWalkable, isSailable,
  moveSpeed,
} from './world.js';
import { createQuestState, applyQuestEvent, acceptQuest, questById, activeQuests, QUESTS } from './quests.js';
import { buildTerrainCanvas, buildMinimapCanvas, drawWorld, drawMinimap, drawHUD, drawDialog, drawTitle, drawWin, drawPause, timeLabel } from './render.js';
import { ensureAudio, sfxCoin, sfxShell, sfxLantern, sfxQuest, sfxSplash, sfxTalk, sfxWin, toggleMute } from './audio.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const DAY_LENGTH = 240; // seconds per full day/night cycle

const NPC_LINES = {
  pakjaya: [
    'Selamat datang di Desa Nelayan, anak muda! Laut sedang tenang hari ini.',
    'Aku butuh 5 kerang dari pantai. Bantu aku, nanti kuberi keping.',
    'Terima kasih! Kerangnya cantik-cantik. Ini upahmu.',
  ],
  ibusari: [
    'Di Pasar Apung semua segar! Ikan, buah, kain tenun — silakan lihat-lihat.',
    'Tolong antarkan surat ini ke Raka di Mercusuar Cahaya. Dia menungguku.',
    'Suratnya sampai? Bagus! Ini upah antar untukmu.',
  ],
  raka: [
    'Mercusuar ini menjaga kapal-kapal pulang saat malam tiba.',
    'Obor di kaki mercusuar sudah padam. Nyalakan ketiganya, ya.',
    'Cahayanya kembali! Kau penyelamat para pelaut malam ini.',
  ],
  biksu: [
    'Delapan Lentera Senja menjaga keseimbangan kepulauan ini.',
    'Nyalakan semuanya, lalu kembali padaku — Festival Senja akan dimulai.',
    'Lentera terakhir menyala... Festival Senja dimulai! Terima kasih, penjaga senja.',
  ],
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = buildWorld(1);
    this.terrainCanvas = buildTerrainCanvas(this.world);
    this.minimapCanvas = buildMinimapCanvas(this.world);
    this.player = {
      x: 18 * TILE + 24,
      y: 46 * TILE + 24,
      angle: 0,
      moving: false,
      inBoat: false,
      boatId: -1,
    };
    this.cam = { x: 0, y: 0 };
    this.time = 0.3; // morning
    this.elapsed = 0;
    this.playSeconds = 0;
    this.phase = 'title'; // title | play | pause | win
    this.dialog = null;
    this.dialogStep = 0;
    this.quests = createQuestState();
    this.coins = 0;
    this.notices = [];
    this.particles = [];
    this.prompt = '';
    this.keys = new Set();
    this.shotMode = null;
    this.onWin = null;
    this.bindInput();
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
      ensureAudio();
      if (e.key === 'Enter' && this.phase === 'title') this.start();
      else if (e.key === 'Enter' && this.phase === 'win') this.reset();
      else if (e.key.toLowerCase() === 'p' && (this.phase === 'play' || this.phase === 'pause')) {
        this.phase = this.phase === 'play' ? 'pause' : 'play';
      } else if (e.key.toLowerCase() === 'm') toggleMute();
      else if (e.key.toLowerCase() === 'e') this.interact();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    this.canvas.addEventListener('click', () => {
      ensureAudio();
      if (this.phase === 'title') this.start();
      else if (this.phase === 'win') this.reset();
    });
  }

  start() {
    if (this.phase === 'title') this.phase = 'play';
  }

  reset() {
    // Rebuild state in place: constructing a second Game would bind a second
    // set of window listeners and double-fire every key press.
    this.world = buildWorld(1);
    this.terrainCanvas = buildTerrainCanvas(this.world);
    this.minimapCanvas = buildMinimapCanvas(this.world);
    this.player = {
      x: 18 * TILE + 24,
      y: 46 * TILE + 24,
      angle: 0,
      moving: false,
      inBoat: false,
      boatId: -1,
    };
    this.cam = { x: 0, y: 0 };
    this.time = 0.3;
    this.elapsed = 0;
    this.playSeconds = 0;
    this.phase = 'title';
    this.dialog = null;
    this.dialogStep = 0;
    this.quests = createQuestState();
    this.coins = 0;
    this.notices = [];
    this.particles = [];
    this.prompt = '';
    if (this.shotMode) this.applyShot(this.shotMode);
  }

  // ---- queries used by the renderer ----

  lanternsLit() {
    return this.world.lanterns.filter((l) => l.lit).length;
  }

  questsDone() {
    return Object.values(this.quests.done).filter(Boolean).length;
  }

  questLines() {
    const lines = [];
    const main = this.quests.progress.lanterns;
    lines.push(`Lentera Senja  ${main}/8`);
    for (const q of activeQuests(this.quests)) {
      if (q.id === 'lanterns') continue;
      lines.push(`${q.title}: ${this.quests.progress[q.id]}/${q.target.count}`);
    }
    if (lines.length === 1) {
      const sides = QUESTS.filter((q) => !q.main);
      const doneSides = sides.filter((q) => this.quests.done[q.id]).length;
      lines.push(
        doneSides === sides.length
          ? 'Semua misi sampingan selesai!'
          : 'Bicara dengan warga desa untuk misi.',
      );
    }
    return lines.slice(0, 4);
  }

  activeTarget() {
    // Nearest incomplete objective: unlit lantern first, then quest targets.
    let best = null;
    let bestD = Infinity;
    const consider = (x, y) => {
      const d = dist(this.player.x, this.player.y, x, y);
      if (d < bestD) {
        bestD = d;
        best = { x, y };
      }
    };
    for (const l of this.world.lanterns) if (!l.lit) consider(l.x, l.y);
    if (best) return best;
    for (const q of activeQuests(this.quests)) {
      if (q.id === 'letter') {
        const raka = this.world.npcs.find((n) => n.id === 'raka');
        if (raka) consider(raka.x, raka.y);
      }
      if (q.id === 'shells') {
        for (const s of this.world.shells) if (!s.taken) consider(s.x, s.y);
      }
      if (q.id === 'beacons') {
        for (const b of this.world.beacons) if (!b.lit) consider(b.x, b.y);
      }
    }
    if (!best) {
      const shrine = this.world.landmarks.find((l) => l.id === 'shrine');
      if (shrine) best = { x: shrine.x, y: shrine.y };
    }
    return best;
  }

  // ---- interaction ----

  nearestInteractable() {
    const p = this.player;
    if (!p.inBoat) {
      for (const n of this.world.npcs) {
        if (dist(p.x, p.y, n.x, n.y) < 70) return { kind: 'npc', npc: n };
      }
      for (const l of this.world.lanterns) {
        if (!l.lit && dist(p.x, p.y, l.x, l.y) < 64) return { kind: 'lantern', lantern: l };
      }
      for (const b of this.world.beacons) {
        if (!b.lit && dist(p.x, p.y, b.x, b.y) < 60) return { kind: 'beacon', beacon: b };
      }
      for (const b of this.world.boats) {
        if (dist(p.x, p.y, b.x, b.y) < 60) return { kind: 'boat', boat: b };
      }
    } else {
      // Disembark when the boat touches land.
      const ahead = { x: p.x + Math.cos(p.angle) * 40, y: p.y + Math.sin(p.angle) * 40 };
      if (isWalkable(this.world, ahead.x, ahead.y)) return { kind: 'disembark' };
    }
    return null;
  }

  interact() {
    if (this.phase !== 'play') return;
    if (this.dialog) {
      this.advanceDialog();
      return;
    }
    const it = this.nearestInteractable();
    if (!it) return;
    if (it.kind === 'npc') {
      sfxTalk();
      // Talking to the quest target delivers the letter (if carried).
      const notices = applyQuestEvent(this.quests, { type: 'talk', npc: it.npc.id });
      this.pushNotices(notices);
      this.openDialog(it.npc);
    } else if (it.kind === 'lantern') {
      it.lantern.lit = true;
      sfxLantern();
      this.burst(it.lantern.x, it.lantern.y, '#ffb650', 14);
      const notices = applyQuestEvent(this.quests, { type: 'lantern' });
      this.pushNotices(notices);
      this.coins += 5;
      this.pushNotices([`Lentera menyala! ${this.lanternsLit()}/8 (+5 keping)`]);
      if (this.lanternsLit() === 8) this.pushNotices(['Semua lentera menyala! Kembali ke Kuil Senja.']);
    } else if (it.kind === 'beacon') {
      it.beacon.lit = true;
      sfxLantern();
      this.burst(it.beacon.x, it.beacon.y, '#ff8c2e', 12);
      const notices = applyQuestEvent(this.quests, { type: 'beacon' });
      this.pushNotices(notices);
    } else if (it.kind === 'boat') {
      this.player.inBoat = true;
      this.player.boatId = it.boat.id;
      this.player.x = it.boat.x;
      this.player.y = it.boat.y;
      sfxSplash();
      this.pushNotices(['Naik perahu — jelajahi laut!']);
    } else if (it.kind === 'disembark') {
      const boat = this.world.boats[this.player.boatId];
      boat.x = this.player.x;
      boat.y = this.player.y;
      this.player.inBoat = false;
      this.player.boatId = -1;
      sfxSplash();
    }
  }

  openDialog(npc) {
    const qid = { pakjaya: 'shells', ibusari: 'letter', raka: 'beacons', biksu: 'lanterns' }[npc.id];
    const q = questById(qid);
    let step = 0;
    if (q && this.quests.done[qid]) step = 2;
    else if (q && this.quests.accepted[qid]) step = 1;
    this.dialog = { npc, line: NPC_LINES[npc.id][step], step, qid };
    this.dialogStep = step;
    if (q && !this.quests.accepted[qid]) {
      acceptQuest(this.quests, qid);
      this.pushNotices([`Misi baru: ${q.title}`]);
    }
  }

  advanceDialog() {
    const d = this.dialog;
    if (!d) return;
    const lines = NPC_LINES[d.npc.id];
    if (d.step === 0 && this.quests.accepted[d.qid] && !this.quests.done[d.qid]) {
      d.step = 1;
      d.line = lines[1];
      return;
    }
    if (d.step === 1 && this.quests.done[d.qid]) {
      d.step = 2;
      d.line = lines[2];
      return;
    }
    // Main quest completion: talk to the monk with all lanterns lit.
    if (d.npc.id === 'biksu' && this.lanternsLit() === 8 && this.phase === 'play') {
      this.dialog = null;
      this.phase = 'win';
      sfxWin();
      if (this.onWin) this.onWin();
      return;
    }
    this.dialog = null;
  }

  pushNotices(notices) {
    for (const text of notices) {
      this.notices.push({ text, life: 1 });
      if (text.startsWith('Quest selesai')) sfxQuest();
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 60;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        life: 1, max: 1, size: 2 + Math.random() * 3, color,
      });
    }
  }

  // ---- update ----

  update(dt) {
    this.elapsed += dt;
    if (this.phase !== 'play') return;
    this.playSeconds += dt;
    this.time = (this.time + dt / DAY_LENGTH) % 1;

    const p = this.player;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    const mag = Math.hypot(dx, dy);
    p.moving = mag > 0;
    if (mag > 0) {
      dx /= mag;
      dy /= mag;
      const run = this.keys.has('shift') ? 1.35 : 1;
      const speed = moveSpeed(this.world, p.x, p.y, p.inBoat) * run;
      const nx = p.x + dx * speed * dt;
      const ny = p.y + dy * speed * dt;
      p.angle = Math.atan2(dy, dx);
      this.tryMove(p, nx, ny);
      if (p.inBoat) {
        const boat = this.world.boats[p.boatId];
        boat.x = p.x;
        boat.y = p.y;
        boat.angle = p.angle;
        if (Math.random() < dt * 6) {
          this.particles.push({
            x: p.x - Math.cos(p.angle) * 26, y: p.y - Math.sin(p.angle) * 26,
            vx: 0, vy: -8, life: 0.7, max: 0.7, size: 3, color: '#bfe6f5',
          });
        }
      }
    }

    // Pickups.
    if (!p.inBoat) {
      for (const c of this.world.coins) {
        if (!c.taken && dist(p.x, p.y, c.x, c.y) < 26) {
          c.taken = true;
          this.coins += 5;
          sfxCoin();
        }
      }
      for (const s of this.world.shells) {
        if (!s.taken && dist(p.x, p.y, s.x, s.y) < 26) {
          s.taken = true;
          sfxShell();
          const notices = applyQuestEvent(this.quests, { type: 'shell' });
          this.pushNotices(notices);
        }
      }
    }

    // Prompt.
    const it = this.nearestInteractable();
    if (this.dialog) this.prompt = '';
    else if (it?.kind === 'npc') this.prompt = `[E] Bicara dengan ${it.npc.name}`;
    else if (it?.kind === 'lantern') this.prompt = '[E] Nyalakan lentera';
    else if (it?.kind === 'beacon') this.prompt = '[E] Nyalakan obor';
    else if (it?.kind === 'boat') this.prompt = '[E] Naik perahu';
    else if (it?.kind === 'disembark') this.prompt = '[E] Turun ke darat';
    else this.prompt = '';

    // Particles + notices decay.
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 40 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const n of this.notices) n.life -= dt / 4;
    this.notices = this.notices.filter((n) => n.life > 0).slice(-3);

    // Camera follows the player.
    this.cam.x = clamp(p.x - VIEW_W / 2, 0, WORLD_PX_W - VIEW_W);
    this.cam.y = clamp(p.y - VIEW_H / 2, 0, WORLD_PX_H - VIEW_H);
  }

  tryMove(p, nx, ny) {
    const r = 13;
    const blocked = (x, y) => {
      if (p.inBoat) return !isSailable(this.world, x, y);
      return !isWalkable(this.world, x, y);
    };
    const canBeAt = (x, y) => {
      for (const [ox, oy] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, r], [-r, r], [r, -r]]) {
        if (blocked(x + ox, y + oy)) return false;
      }
      return true;
    };
    if (canBeAt(nx, p.y)) p.x = nx;
    if (canBeAt(p.x, ny)) p.y = ny;
    p.x = clamp(p.x, 16, WORLD_PX_W - 16);
    p.y = clamp(p.y, 16, WORLD_PX_H - 16);
  }

  // ---- screenshot staging (?shot=...) ----

  applyShot(name) {
    this.shotMode = name;
    const w = this.world;
    const setLanterns = (n) => {
      w.lanterns.forEach((l, i) => {
        l.lit = i < n;
      });
      this.quests.progress.lanterns = n;
      if (n >= 8) this.quests.done.lanterns = true;
    };
    const place = (tx, ty) => {
      this.player.x = tx * TILE + 24;
      this.player.y = ty * TILE + 24;
      this.cam.x = clamp(this.player.x - VIEW_W / 2, 0, WORLD_PX_W - VIEW_W);
      this.cam.y = clamp(this.player.y - VIEW_H / 2, 0, WORLD_PX_H - VIEW_H);
    };
    if (name === 'cover') {
      this.phase = 'play';
      this.time = 0.32;
      place(40, 33);
      setLanterns(2);
      this.coins = 45;
    } else if (name === 'explore') {
      this.phase = 'play';
      this.time = 0.55;
      const boat = w.boats[0];
      this.player.inBoat = true;
      this.player.boatId = 0;
      // Open sea between Kuil and Gunung (tile 50,20 is deep water).
      this.player.x = 50 * TILE + 24;
      this.player.y = 20 * TILE + 24;
      this.player.angle = 0.5;
      boat.x = this.player.x;
      boat.y = this.player.y;
      boat.angle = 0.5;
      place(50, 20);
      setLanterns(3);
      this.coins = 80;
    } else if (name === 'quest') {
      this.phase = 'play';
      this.time = 0.3;
      place(62, 43);
      acceptQuest(this.quests, 'letter');
      const ibu = w.npcs.find((n) => n.id === 'ibusari');
      this.dialog = { npc: ibu, line: NPC_LINES.ibusari[1], step: 1, qid: 'letter' };
      setLanterns(1);
      this.coins = 25;
    } else if (name === 'night') {
      this.phase = 'play';
      this.time = 0.82;
      place(38, 32);
      setLanterns(7);
      this.coins = 120;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (this.phase === 'title') {
      drawWorld(ctx, this);
      drawTitle(ctx, this);
      return;
    }
    drawWorld(ctx, this);
    drawMinimap(ctx, this);
    drawHUD(ctx, this);
    if (this.dialog) drawDialog(ctx, this);
    if (this.phase === 'pause') drawPause(ctx);
    if (this.phase === 'win') drawWin(ctx, this);
  }
}
