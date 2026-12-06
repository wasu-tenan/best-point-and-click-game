// main.js — boot: startGame wires the canvas, the input and the render loop.
// Nothing else lives here; scenes paint in scene.js, clicks resolve in
// hotspots.js, puzzles solve in puzzles.js.

import { gameState, resetGame, ITEM_NAMES } from './state.js';
import { paintCottageScene, paintLanternRoomScene, W, H } from './scene.js';
import {
  hotspotsForScene,
  findHotspotAt,
  drawHotspotAffordances,
  hotspotCursorFor,
  hotspotLabel,
} from './hotspots.js';
import { speakAs, sayPakDaru, advanceDialogue, idleLine, kindnessSummary } from './dialogue.js';
import { renderInventoryStrip, selectedItem, clearSelection, hasItem, selectItem } from './inventory.js';
import { tryUseItemOn } from './puzzles.js';
import { ensureAudio, playClick, playRainAmbience } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const labelEl = document.getElementById('hotspot-label');
const titleCard = document.getElementById('title-card');
const winBanner = document.getElementById('win-banner');

const WALK_SPEED = 1500; // px per second: even a full-room walk stays short.

// --- Walking: click a hotspot and Mira walks there at once; the use fires
// on arrival. No separate "walk, then click again" step. ---

function walkTo(x, onArrive) {
  gameState.walkTargetX = Math.max(40, Math.min(W - 40, x));
  gameState.pendingAction = onArrive || null;
  gameState.walking = true;
}

function updateWalking(dt) {
  if (!gameState.walking || gameState.walkTargetX === null) return;
  const dx = gameState.walkTargetX - gameState.miraX;
  const step = WALK_SPEED * dt;
  if (Math.abs(dx) <= step) {
    gameState.miraX = gameState.walkTargetX;
    gameState.walking = false;
    gameState.walkTargetX = null;
    const action = gameState.pendingAction;
    gameState.pendingAction = null;
    if (action) action();
  } else {
    gameState.miraX += Math.sign(dx) * step;
  }
}

// --- Input: mouse + touch on the canvas, keyboard everywhere. ---

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function activateHotspot(hotspot) {
  if (!hotspot) return;
  playClick();
  const item = selectedItem();
  const targetX = hotspot.x + hotspot.w / 2;
  if (item) {
    walkTo(targetX, () => {
      tryUseItemOn(item, hotspot.id);
      clearSelection();
    });
    return;
  }
  if (hotspot.type === 'travel') {
    walkTo(targetX, () => hotspot.action());
    return;
  }
  walkTo(targetX, () => hotspot.action());
}

canvas.addEventListener('click', (event) => {
  ensureAudio();
  playRainAmbience();
  const p = canvasPoint(event);
  const hotspot = findHotspotAt(p.x, p.y);
  if (hotspot) {
    activateHotspot(hotspot);
  } else {
    // Empty floor: Mira just walks there.
    clearSelection();
    walkTo(p.x, null);
  }
});

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  const hotspot = findHotspotAt(p.x, p.y);
  canvas.style.cursor = hotspotCursorFor(hotspot);
  if (hotspot) {
    const itemName = selectedItem() ? ITEM_NAMES[selectedItem()] : null;
    labelEl.textContent = hotspotLabel(hotspot, itemName);
    labelEl.style.display = 'block';
    labelEl.style.left = `${event.clientX + 14}px`;
    labelEl.style.top = `${event.clientY + 10}px`;
  } else {
    labelEl.style.display = 'none';
  }
});

canvas.addEventListener('mouseleave', () => {
  labelEl.style.display = 'none';
});

document.getElementById('dialogue-bar').addEventListener('click', () => {
  ensureAudio();
  if (!advanceDialogue()) idleLine();
});

document.addEventListener('keydown', (event) => {
  if (!gameState.started) return;
  if (event.key === 'Tab') {
    event.preventDefault();
    const list = hotspotsForScene(gameState.scene);
    gameState.focusIndex = (gameState.focusIndex + 1) % list.length;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const list = hotspotsForScene(gameState.scene);
    if (gameState.focusIndex >= 0 && list[gameState.focusIndex]) {
      activateHotspot(list[gameState.focusIndex]);
    } else if (!advanceDialogue()) {
      idleLine();
    }
  } else if (event.key === ' ' && document.activeElement === document.body) {
    event.preventDefault();
    advanceDialogue();
  } else if (event.key === 'i' || event.key === 'I') {
    // I focuses the inventory: cycle the selection through held objects.
    const inv = gameState.inventory;
    if (inv.length === 0) return;
    const current = inv.indexOf(selectedItem());
    const next = inv[(current + 1) % inv.length];
    selectItem(next);
  } else if (event.key === 'Escape') {
    clearSelection();
    gameState.focusIndex = -1;
    idleLine();
  }
});

// --- Win banner: the beam finds the boat; the ending line is assembled
// from the kindnesses Pak Daru remembers. ---

function showWinBanner() {
  document.getElementById('win-title').textContent = 'YOU LIT THE LAST LIGHT';
  // The banner keeps the short line; the full assembled win line (with the
  // kindness clauses) lives in the dialogue bar below it.
  document.getElementById('win-line').textContent = 'The boats are coming home.';
  document.getElementById('win-kindness').textContent = kindnessSummary();
  const mins = Math.floor(gameState.winSeconds / 60);
  const secs = gameState.winSeconds % 60;
  document.getElementById('win-time').textContent =
    `The boats are coming home — finished in ${mins}:${String(secs).padStart(2, '0')}.`;
  winBanner.classList.remove('hidden');
}

document.getElementById('play-again').addEventListener('click', () => {
  resetGame();
  winBanner.classList.add('hidden');
  startGame();
});

// --- Boot + render loop. ---

function render(t) {
  ctx.clearRect(0, 0, W, H);
  if (gameState.scene === 'lantern') paintLanternRoomScene(ctx, t);
  else paintCottageScene(ctx, t);
  drawHotspotAffordances(ctx, t);
}

let lastNow = 0;
let winShown = false;

function loop(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000 || 0);
  lastNow = now;
  gameState.time = now / 1000;
  updateWalking(dt);
  render(gameState.time);
  if (gameState.win && !winShown) {
    winShown = true;
    showWinBanner();
  }
  requestAnimationFrame(loop);
}

export function startGame() {
  winShown = false;
  gameState.started = true;
  gameState.playStartedAt = Date.now();
  renderInventoryStrip();
  sayPakDaru('The lamp’s dark, Mira — and the Kala Senja is still out there.');
  // The render loop is already running from boot; starting a second one
  // would double-draw every frame.
}

document.getElementById('begin-button').addEventListener('click', () => {
  ensureAudio();
  playRainAmbience();
  titleCard.classList.add('hidden');
  startGame();
});

// The game boots to the title card; the loop runs behind it so the painted
// cottage is already alive when the player begins.
renderInventoryStrip();
speakAs('Pak Daru', 'The lamp’s dark, Mira — and the Kala Senja is still out there.');
requestAnimationFrame(loop);

// Test handle: the play-test driver reads state and drives clicks through
// this, so screenshots are taken of the real game, not a staged copy.
window.__game = {
  state: gameState,
  start: startGame,
  reset: resetGame,
  hotspots: () => hotspotsForScene(gameState.scene).map((h) => ({ id: h.id, x: h.x, y: h.y, w: h.w, h: h.h, type: h.type, label: h.label })),
  dialogue: () => ({ ...gameState.dialogue }),
  inventory: () => [...gameState.inventory],
  win: () => gameState.win,
};
