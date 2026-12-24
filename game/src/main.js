// Bootstrap for Kepulauan Senja: wire the canvas to the Game and run the loop.
// Reads ?shot= and ?seed= so screenshots can stage a fixed scene.

import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Staged screenshot: hide the hint bar and pin the canvas to exactly
  // 1280x720 so a headless screenshot is the game frame, edge to edge.
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  const wrap = document.getElementById('wrap');
  if (wrap) {
    wrap.style.minHeight = '0';
    wrap.style.justifyContent = 'flex-start';
  }
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  game.applyShot(shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
