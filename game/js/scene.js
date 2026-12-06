// scene.js — everything the player sees is painted here on one canvas.
// Flat vector shapes with soft edges, a light grain overlay and a warm radial
// glow around every light source. Palette (exact, per the art direction):
// dusk teal #0e3a3f, deep sea #082226, warm amber #f2a541, cream #f5e9d0,
// coral #e2725b, mustard #d9a441, slate #5b7a7a. No other hues.

import { gameState, stormStage } from './state.js';

export const W = 1280;
export const H = 720;

const TEAL = '#0e3a3f';
const SEA = '#082226';
const AMBER = '#f2a541';
const CREAM = '#f5e9d0';
const CORAL = '#e2725b';
const MUSTARD = '#d9a441';
const SLATE = '#5b7a7a';

// Where every paintable object sits, in canvas coordinates. hotspots.js
// reads these same rects, so a click always lands on the thing drawn there.
export const LAYOUT = {
  cottage: {
    window: { x: 60, y: 70, w: 240, h: 250 },
    door: { x: 40, y: 330, w: 120, h: 226 },
    rug: { x: 180, y: 470, w: 260, h: 86 },
    chest: { x: 560, y: 430, w: 200, h: 126 },
    kettle: { x: 905, y: 295, w: 80, h: 62 },
    stove: { x: 850, y: 350, w: 170, h: 206 },
    pakdaru: { x: 770, y: 360, w: 150, h: 196 },
    cat: { x: 745, y: 505, w: 115, h: 51 },
    shelf: { x: 600, y: 140, w: 190, h: 80 },
    photo: { x: 330, y: 120, w: 100, h: 90 },
    bottle: { x: 320, y: 350, w: 110, h: 60 },
    logbook: { x: 1045, y: 420, w: 135, h: 70 },
    ragHook: { x: 190, y: 340, w: 100, h: 120 },
    stairs: { x: 1195, y: 200, w: 80, h: 356 },
  },
  lantern: {
    lens: { x: 490, y: 80, w: 300, h: 300 },
    lamp: { x: 580, y: 380, w: 120, h: 90 },
    crank: { x: 820, y: 380, w: 90, h: 90 },
    chart: { x: 120, y: 120, w: 140, h: 160 },
    barrel: { x: 1000, y: 380, w: 160, h: 176 },
    shutter: { x: 950, y: 80, w: 290, h: 280 },
    shutterRope: { x: 960, y: 200, w: 50, h: 160 },
    tube: { x: 300, y: 300, w: 80, h: 120 },
    flag: { x: 280, y: 120, w: 80, h: 100 },
    matchbox: { x: 700, y: 470, w: 80, h: 40 },
    stairsDown: { x: 40, y: 400, w: 140, h: 156 },
    window: { x: 950, y: 80, w: 290, h: 280 },
  },
};

let grainPattern = null;

function getGrain(ctx) {
  if (grainPattern) return grainPattern;
  const g = document.createElement('canvas');
  g.width = 128;
  g.height = 128;
  const gc = g.getContext('2d');
  const img = gc.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.floor(Math.random() * 55);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 14;
  }
  gc.putImageData(img, 0, 0);
  grainPattern = ctx.createPattern(g, 'repeat');
  return grainPattern;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function radialGlow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(242,165,65,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

function paintGrain(ctx) {
  const p = getGrain(ctx);
  if (!p) return;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = p;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// --- The window: the storm eases as puzzles are solved. ---
// Stage 0 heavy rain, 1 drizzle, 2 clearing sky, 3 clear + boat lights.

export function paintWindowWeather(ctx, rect, stage, t) {
  const { x, y, w, h } = rect;
  const skies = ['#123c44', '#17505a', '#2a6b74', '#3d8a94'];
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, skies[stage]);
  sky.addColorStop(1, SEA);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Sea at the bottom of the window.
  ctx.fillStyle = stage >= 2 ? '#1d5a66' : '#0a2e35';
  ctx.fillRect(x, y + h * 0.68, w, h * 0.32);
  // Rain streaks, animated; fewer and slower as the storm breaks.
  const streaks = [46, 22, 6, 0][stage];
  ctx.save();
  ctx.strokeStyle = 'rgba(245,233,208,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < streaks; i++) {
    const sx = x + ((i * 53 + 17) % w);
    const sy = y + (((i * 97 + t * (120 + i * 6)) % (h + 40)) - 20);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 6, sy + 22);
    ctx.stroke();
  }
  ctx.restore();
  // At the end, the boat's lights answer from the sea.
  if (stage === 3) {
    ctx.fillStyle = AMBER;
    for (const [bx, by] of [[0.62, 0.78], [0.68, 0.82], [0.74, 0.78]]) {
      ctx.beginPath();
      ctx.arc(x + w * bx, y + h * by, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('Kala Senja', x + w * 0.55, y + h * 0.72);
  }
  // Window frame.
  ctx.strokeStyle = '#5b4a33';
  ctx.lineWidth = 8;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

// --- Characters: readable by silhouette at 100 px tall. ---

export function drawMira(ctx, x, feetY, t, walking) {
  const bob = walking ? Math.abs(Math.sin(t * 14)) * 3 : Math.sin(t * 2) * 1.2;
  const y = feetY - bob;
  ctx.save();
  ctx.translate(x, y);
  // Legs (dark, stepping when walking).
  ctx.fillStyle = SEA;
  const step = walking ? Math.sin(t * 14) * 7 : 0;
  ctx.fillRect(-11, -26, 9, 26 + (walking ? 2 : 0));
  ctx.fillRect(2, -26, 9, 26);
  ctx.save();
  ctx.translate(0, 0);
  ctx.fillRect(-11 + step * 0.4, -26, 9, 26);
  ctx.fillRect(2 - step * 0.4, -26, 9, 26);
  ctx.restore();
  // Mustard raincoat: the triangle silhouette.
  ctx.fillStyle = MUSTARD;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(-30, -22);
  ctx.lineTo(30, -22);
  ctx.closePath();
  ctx.fill();
  // Coat buttons.
  ctx.fillStyle = SEA;
  ctx.beginPath();
  ctx.arc(0, -72, 2.5, 0, Math.PI * 2);
  ctx.arc(0, -56, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf.
  ctx.fillStyle = CORAL;
  ctx.fillRect(-13, -100, 26, 9);
  ctx.fillRect(8, -94, 7, 22);
  // Head + braid.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -114, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2019';
  ctx.beginPath();
  ctx.arc(0, -117, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -118, 5, 26);
  // Face: two dots, one line.
  ctx.fillStyle = SEA;
  ctx.beginPath();
  ctx.arc(-4.5, -113, 1.4, 0, Math.PI * 2);
  ctx.arc(4.5, -113, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = SEA;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3, -106);
  ctx.lineTo(3, -106);
  ctx.stroke();
  ctx.restore();
}

export function drawPakDaru(ctx, x, feetY, t) {
  ctx.save();
  ctx.translate(x, feetY);
  // Chair.
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(-34, -78, 10, 78);
  ctx.fillRect(-34, -78, 68, 10);
  // Round shoulders, navy sweater.
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(0, -58, 34, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-34, -58, 68, 40);
  // Blanket over the knees, coral.
  ctx.fillStyle = CORAL;
  rr(ctx, -30, -34, 66, 34, 8);
  ctx.fill();
  // Head: white beard, navy cap.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -96, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-11, -90);
  ctx.quadraticCurveTo(0, -66, 11, -90);
  ctx.quadraticCurveTo(0, -84, -11, -90);
  ctx.fill();
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(0, -101, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-14, -104, 28, 5);
  // Face: two dots, one line.
  ctx.fillStyle = SEA;
  ctx.beginPath();
  ctx.arc(-5, -97, 1.5, 0, Math.PI * 2);
  ctx.arc(5, -97, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCat(ctx, x, feetY, t) {
  ctx.save();
  ctx.translate(x, feetY);
  const breathe = Math.sin(t * 1.6) * 1.5;
  // Curled sleeping cat, slate with cream belly.
  ctx.fillStyle = SLATE;
  ctx.beginPath();
  ctx.ellipse(0, -12, 26, 12 + breathe * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-20, -18, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-27, -26);
  ctx.lineTo(-24, -33);
  ctx.lineTo(-20, -26);
  ctx.moveTo(-16, -27);
  ctx.lineTo(-14, -34);
  ctx.lineTo(-10, -26);
  ctx.fill();
  // Tail curled round.
  ctx.strokeStyle = SLATE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(14, -8, 10, -0.4, 2.4);
  ctx.stroke();
  // Cream belly patch.
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(2, -9, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- Hotspot affordance: a soft pulse ring, and a bobbing pointer on the
// most important hotspot in the scene, so hotspots read as clickable
// without hovering. ---

export function drawHotspotGlow(ctx, hs, t, primary) {
  const pulse = 0.45 + 0.3 * Math.sin(t * 3 + hs.x * 0.01);
  ctx.save();
  ctx.strokeStyle = AMBER;
  ctx.globalAlpha = primary ? pulse + 0.25 : pulse * 0.55;
  ctx.lineWidth = primary ? 3 : 2;
  rr(ctx, hs.x - 6, hs.y - 6, hs.w + 12, hs.h + 12, 10);
  ctx.stroke();
  ctx.restore();
  if (primary) {
    const bobY = hs.y - 18 + Math.sin(t * 3.5) * 4;
    ctx.save();
    ctx.fillStyle = AMBER;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(hs.x + hs.w / 2 - 8, bobY);
    ctx.lineTo(hs.x + hs.w / 2 + 8, bobY);
    ctx.lineTo(hs.x + hs.w / 2, bobY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawFocusRing(ctx, hs) {
  ctx.save();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  rr(ctx, hs.x - 10, hs.y - 10, hs.w + 20, hs.h + 20, 12);
  ctx.stroke();
  ctx.restore();
}

// --- Scene A: the cottage. Focal point = stove + Pak Daru, warm amber
// pool against teal dusk. ---

export function paintCottageScene(ctx, t) {
  const f = gameState.flags;
  const stage = stormStage();
  const L = LAYOUT.cottage;

  // Walls: cream in lamplight above, teal dusk below the wainscot.
  ctx.fillStyle = '#d9c39a';
  ctx.fillRect(0, 0, W, 340);
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 340, W, 220);
  // Wainscot line.
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(0, 334, W, 10);
  // Floor: warm boards.
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(0, 556, W, 164);
  ctx.strokeStyle = 'rgba(8,34,38,0.35)';
  ctx.lineWidth = 2;
  for (let y = 580; y < 720; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Window with the storm easing as the game progresses.
  paintWindowWeather(ctx, L.window, stage, t);

  // Door to the balcony.
  ctx.fillStyle = '#4a3220';
  rr(ctx, L.door.x, L.door.y, L.door.w, L.door.h, 6);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(L.door.x + 14, L.door.y + 16, L.door.w - 28, 90);
  ctx.fillRect(L.door.x + 14, L.door.y + 122, L.door.w - 28, 86);
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(L.door.x + L.door.w - 22, L.door.y + 118, 5, 0, Math.PI * 2);
  ctx.fill();

  // Coat hook with the rag (until Mira takes it).
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(L.ragHook.x + 50, L.ragHook.y, 8, 26);
  ctx.beginPath();
  ctx.arc(L.ragHook.x + 54, L.ragHook.y + 26, 8, 0, Math.PI * 2);
  ctx.fill();
  if (!f.ragTaken) {
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.moveTo(L.ragHook.x + 20, L.ragHook.y + 30);
    ctx.lineTo(L.ragHook.x + 90, L.ragHook.y + 26);
    ctx.lineTo(L.ragHook.x + 84, L.ragHook.y + 120);
    ctx.lineTo(L.ragHook.x + 26, L.ragHook.y + 124);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = SLATE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.ragHook.x + 26, L.ragHook.y + 60);
    ctx.lineTo(L.ragHook.x + 86, L.ragHook.y + 56);
    ctx.stroke();
  }
  // Mustard coat on the hook.
  ctx.fillStyle = MUSTARD;
  ctx.beginPath();
  ctx.moveTo(L.ragHook.x + 8, L.ragHook.y + 34);
  ctx.lineTo(L.ragHook.x + 34, L.ragHook.y + 30);
  ctx.lineTo(L.ragHook.x + 40, L.ragHook.y + 128);
  ctx.lineTo(L.ragHook.x + 4, L.ragHook.y + 128);
  ctx.closePath();
  ctx.fill();

  // Photo on the wall: Daru and a young Mira by the lamp.
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(L.photo.x - 4, L.photo.y - 4, L.photo.w + 8, L.photo.h + 8);
  ctx.fillStyle = '#cfe0dd';
  ctx.fillRect(L.photo.x, L.photo.y, L.photo.w, L.photo.h);
  ctx.fillStyle = MUSTARD;
  ctx.fillRect(L.photo.x + 22, L.photo.y + 42, 18, 30);
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(L.photo.x + 62, L.photo.y + 46, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(L.photo.x + 50, L.photo.y + 22, 7, 0, Math.PI * 2);
  ctx.fill();

  // Shelf with the dried fish (until Mira takes it).
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(L.shelf.x, L.shelf.y + 66, L.shelf.w, 10);
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(L.shelf.x + 8, L.shelf.y, 8, 66);
  ctx.fillRect(L.shelf.x + L.shelf.w - 16, L.shelf.y, 8, 66);
  if (!f.fishTaken) {
    ctx.fillStyle = MUSTARD;
    ctx.beginPath();
    ctx.ellipse(L.shelf.x + 60, L.shelf.y + 52, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L.shelf.x + 84, L.shelf.y + 52);
    ctx.lineTo(L.shelf.x + 98, L.shelf.y + 42);
    ctx.lineTo(L.shelf.x + 98, L.shelf.y + 62);
    ctx.closePath();
    ctx.fill();
  }
  // Jars on the shelf.
  ctx.fillStyle = SLATE;
  rr(ctx, L.shelf.x + 120, L.shelf.y + 30, 26, 36, 4);
  ctx.fill();
  ctx.fillStyle = CORAL;
  rr(ctx, L.shelf.x + 152, L.shelf.y + 38, 22, 28, 4);
  ctx.fill();

  // Rug.
  ctx.fillStyle = CORAL;
  rr(ctx, L.rug.x, L.rug.y, L.rug.w, L.rug.h, 10);
  ctx.fill();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 3;
  rr(ctx, L.rug.x + 12, L.rug.y + 10, L.rug.w - 24, L.rug.h - 20, 8);
  ctx.stroke();
  ctx.strokeStyle = MUSTARD;
  ctx.lineWidth = 2;
  rr(ctx, L.rug.x + 26, L.rug.y + 22, L.rug.w - 52, L.rug.h - 44, 6);
  ctx.stroke();

  // Sea-chest (lid opens once the key turns).
  ctx.fillStyle = '#4a3220';
  rr(ctx, L.chest.x, L.chest.y + 34, L.chest.w, L.chest.h - 34, 6);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  if (f.chestOpen) {
    ctx.save();
    ctx.translate(L.chest.x, L.chest.y + 34);
    ctx.rotate(-0.7);
    rr(ctx, 0, -34, L.chest.w, 36, 6);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = SEA;
    ctx.fillRect(L.chest.x + 10, L.chest.y + 38, L.chest.w - 20, 22);
  } else {
    rr(ctx, L.chest.x, L.chest.y, L.chest.w, 36, 6);
    ctx.fill();
  }
  ctx.fillStyle = AMBER;
  ctx.fillRect(L.chest.x + L.chest.w / 2 - 8, L.chest.y + 30, 16, 22);
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(L.chest.x + 12, L.chest.y + 66);
  ctx.lineTo(L.chest.x + L.chest.w - 12, L.chest.y + 66);
  ctx.stroke();

  // Ship-in-a-bottle on the side table.
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(L.bottle.x, L.bottle.y + 46, L.bottle.w, 8);
  ctx.fillRect(L.bottle.x + 14, L.bottle.y + 54, 8, 6);
  ctx.fillRect(L.bottle.x + L.bottle.w - 22, L.bottle.y + 54, 8, 6);
  ctx.fillStyle = 'rgba(207,224,221,0.85)';
  rr(ctx, L.bottle.x + 16, L.bottle.y + 12, 78, 32, 12);
  ctx.fill();
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.moveTo(L.bottle.x + 30, L.bottle.y + 38);
  ctx.lineTo(L.bottle.x + 52, L.bottle.y + 18);
  ctx.lineTo(L.bottle.x + 52, L.bottle.y + 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.bottle.x + 52, L.bottle.y + 18);
  ctx.lineTo(L.bottle.x + 52, L.bottle.y + 10);
  ctx.stroke();

  // Stove + warm light pool (the focal point).
  radialGlow(ctx, L.stove.x + L.stove.w / 2, L.stove.y + 40, 260, AMBER, 0.5);
  ctx.fillStyle = '#2e2a26';
  rr(ctx, L.stove.x, L.stove.y, L.stove.w, L.stove.h, 10);
  ctx.fill();
  ctx.fillStyle = '#3d3833';
  rr(ctx, L.stove.x + 14, L.stove.y + 14, L.stove.w - 28, 60, 6);
  ctx.fill();
  // Fire in the stove door.
  ctx.fillStyle = AMBER;
  rr(ctx, L.stove.x + 60, L.stove.y + 110, 50, 44, 6);
  ctx.fill();
  ctx.fillStyle = CORAL;
  rr(ctx, L.stove.x + 68, L.stove.y + 122, 34, 30, 5);
  ctx.fill();
  // Kettle on top.
  ctx.fillStyle = SLATE;
  ctx.beginPath();
  ctx.arc(L.kettle.x + 40, L.kettle.y + 34, 34, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(L.kettle.x + 6, L.kettle.y + 30, 68, 14);
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(L.kettle.x + 30, L.kettle.y - 6, 20, 12);
  ctx.strokeStyle = SLATE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(L.kettle.x + 66, L.kettle.y + 22);
  ctx.quadraticCurveTo(L.kettle.x + 92, L.kettle.y + 10, L.kettle.x + 78, L.kettle.y - 2);
  ctx.stroke();
  // Steam curls when the tea is on.
  if (f.teaGiven) {
    ctx.strokeStyle = 'rgba(245,233,208,0.8)';
    ctx.lineWidth = 3;
    const wob = Math.sin(t * 2.4) * 4;
    ctx.beginPath();
    ctx.moveTo(L.kettle.x + 40, L.kettle.y - 8);
    ctx.quadraticCurveTo(L.kettle.x + 40 + wob, L.kettle.y - 34, L.kettle.x + 40 - wob, L.kettle.y - 52);
    ctx.stroke();
  }

  // Logbook on the small table.
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(L.logbook.x, L.logbook.y + 52, L.logbook.w, 8);
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(L.logbook.x + 10, L.logbook.y + 60, 10, 10);
  ctx.fillRect(L.logbook.x + L.logbook.w - 20, L.logbook.y + 60, 10, 10);
  ctx.fillStyle = CREAM;
  rr(ctx, L.logbook.x + 22, L.logbook.y + 8, 90, 44, 3);
  ctx.fill();
  ctx.strokeStyle = '#5b7a7a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(L.logbook.x + 30, L.logbook.y + 18 + i * 10);
    ctx.lineTo(L.logbook.x + 104, L.logbook.y + 18 + i * 10);
    ctx.stroke();
  }

  // Stair doorway, right edge.
  ctx.fillStyle = SEA;
  rr(ctx, L.stairs.x, L.stairs.y, L.stairs.w, L.stairs.h, 30);
  ctx.fill();
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 6;
  rr(ctx, L.stairs.x, L.stairs.y, L.stairs.w, L.stairs.h, 30);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  for (let i = 0; i < 6; i++) {
    const sy = L.stairs.y + 40 + i * 52;
    ctx.fillRect(L.stairs.x + 8, sy, L.stairs.w - 16, 10);
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(L.stairs.x + L.stairs.w / 2, L.stairs.y + 24, 6, 0, Math.PI * 2);
  ctx.fill();

  // Pak Daru by the stove, then the cat, then Mira.
  drawPakDaru(ctx, L.pakdaru.x + 70, L.pakdaru.y + 186, t);
  drawCat(ctx, L.cat.x + 55, L.cat.y + 48, t);
  if (gameState.scene === 'cottage') {
    drawMira(ctx, gameState.miraX, 556, t, gameState.walking);
  }

  paintGrain(ctx);
}

// --- Scene B: the lantern room. Focal point = the great lens, amber glow
// against dark glass. ---

export function paintLanternRoomScene(ctx, t) {
  const f = gameState.flags;
  const stage = stormStage();
  const L = LAYOUT.lantern;

  // Walls: deep teal, darker up here; floor boards.
  ctx.fillStyle = '#0b2f34';
  ctx.fillRect(0, 0, W, 340);
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 340, W, 216);
  ctx.fillStyle = '#5b3a22';
  ctx.fillRect(0, 556, W, 164);
  ctx.strokeStyle = 'rgba(8,34,38,0.4)';
  ctx.lineWidth = 2;
  for (let y = 580; y < 720; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Balcony opening with the shutter: the sea beyond, rain while it bangs.
  // Once the beam is aimed the shutter stands open again, so the light can
  // reach the sea and the boat's lights answer from the clearing sky.
  const shutterOpen = !f.shutterShut || f.beamAimed;
  paintWindowWeather(ctx, L.shutter, f.beamAimed ? 3 : (f.shutterShut ? 2 : stage), t);
  if (!shutterOpen) {
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(L.shutter.x, L.shutter.y, L.shutter.w, L.shutter.h);
    ctx.strokeStyle = '#2a1c10';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(L.shutter.x, L.shutter.y + 40 + i * 55);
      ctx.lineTo(L.shutter.x + L.shutter.w, L.shutter.y + 40 + i * 55);
      ctx.stroke();
    }
  } else {
    // The broken shutter, hanging open — banging in the wind until the beam
    // is aimed, then standing still in the lit room.
    const swing = f.beamAimed ? 0 : Math.sin(t * 5) * 8;
    ctx.save();
    ctx.translate(L.shutter.x + 8, L.shutter.y + 10);
    ctx.rotate(0.12 + swing * 0.004);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, 0, 120, 260);
    ctx.strokeStyle = '#2a1c10';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 40 + i * 60);
      ctx.lineTo(120, 40 + i * 60);
      ctx.stroke();
    }
    ctx.restore();
    // The rope, within reach once the lens is clear (pulled up at the win).
    if (!f.beamAimed) {
      ctx.strokeStyle = '#c9b18a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(L.shutterRope.x + 25, L.shutterRope.y);
      ctx.lineTo(L.shutterRope.x + 25 + Math.sin(t * 5) * 3, L.shutterRope.y + 150);
      ctx.stroke();
    }
  }

  // Tide chart pinned to the wall.
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(L.chart.x - 4, L.chart.y - 4, L.chart.w + 8, L.chart.h + 8);
  ctx.fillStyle = CREAM;
  ctx.fillRect(L.chart.x, L.chart.y, L.chart.w, L.chart.h);
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.chart.x + 14, L.chart.y + 40);
  ctx.quadraticCurveTo(L.chart.x + 70, L.chart.y + 10, L.chart.x + 126, L.chart.y + 44);
  ctx.moveTo(L.chart.x + 14, L.chart.y + 90);
  ctx.quadraticCurveTo(L.chart.x + 70, L.chart.y + 60, L.chart.x + 126, L.chart.y + 94);
  ctx.stroke();
  ctx.fillStyle = CORAL;
  ctx.beginPath();
  ctx.arc(L.chart.x + 96, L.chart.y + 52, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('TONIGHT: NE', L.chart.x + 14, L.chart.y + 132);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('past 2nd buoy', L.chart.x + 14, L.chart.y + 150);

  // Signal flag on its hook.
  if (!f.flagTaken) {
    ctx.fillStyle = '#5b4a33';
    ctx.fillRect(L.flag.x + 36, L.flag.y, 6, 20);
    ctx.fillStyle = CORAL;
    ctx.beginPath();
    ctx.moveTo(L.flag.x + 8, L.flag.y + 20);
    ctx.lineTo(L.flag.x + 72, L.flag.y + 20);
    ctx.lineTo(L.flag.x + 60, L.flag.y + 44);
    ctx.lineTo(L.flag.x + 72, L.flag.y + 68);
    ctx.lineTo(L.flag.x + 8, L.flag.y + 68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.fillRect(L.flag.x + 8, L.flag.y + 20, 4, 48);
  }

  // Speaking tube on the wall.
  ctx.fillStyle = AMBER;
  rr(ctx, L.tube.x + 22, L.tube.y, 36, 110, 14);
  ctx.fill();
  ctx.fillStyle = '#7a5c38';
  ctx.beginPath();
  ctx.arc(L.tube.x + 40, L.tube.y + 8, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SEA;
  ctx.beginPath();
  ctx.arc(L.tube.x + 40, L.tube.y + 8, 11, 0, Math.PI * 2);
  ctx.fill();

  // Stairs down, left edge.
  ctx.fillStyle = SEA;
  rr(ctx, L.stairsDown.x, L.stairsDown.y, L.stairsDown.w, L.stairsDown.h, 24);
  ctx.fill();
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 6;
  rr(ctx, L.stairsDown.x, L.stairsDown.y, L.stairsDown.w, L.stairsDown.h, 24);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(L.stairsDown.x + 10, L.stairsDown.y + 30 + i * 44, L.stairsDown.w - 20, 9);
  }

  // The great lens: amber glow when lit, fogged grey-white until cleaned.
  const lensCx = L.lens.x + L.lens.w / 2;
  const lensCy = L.lens.y + L.lens.h / 2;
  if (f.lampLit) radialGlow(ctx, lensCx, lensCy, 340, AMBER, 0.75);
  ctx.fillStyle = '#1a2e33';
  ctx.beginPath();
  ctx.arc(lensCx, lensCy, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(lensCx, lensCy, 150, 0, Math.PI * 2);
  ctx.stroke();
  // Lens glass: fogged, or clear with the lamp burning inside.
  if (!f.lensClean) {
    ctx.fillStyle = 'rgba(207,224,221,0.85)';
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245,233,208,0.5)';
    ctx.beginPath();
    ctx.arc(lensCx - 40, lensCy - 30, 46, 0, Math.PI * 2);
    ctx.arc(lensCx + 50, lensCy + 20, 56, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glass = ctx.createRadialGradient(lensCx, lensCy, 10, lensCx, lensCy, 138);
    glass.addColorStop(0, f.lampLit ? '#ffd98a' : '#9fc4c2');
    glass.addColorStop(0.6, f.lampLit ? '#f2a541' : '#5b8a8a');
    glass.addColorStop(1, '#1a2e33');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, 138, 0, Math.PI * 2);
    ctx.fill();
    // Fresnel rings.
    ctx.strokeStyle = 'rgba(245,233,208,0.35)';
    ctx.lineWidth = 2;
    for (const r of [46, 92]) {
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The beam, once aimed: a bright wedge from the lens out through the
  // open balcony to the boat. Strong enough to read at a glance.
  if (f.beamAimed) {
    ctx.save();
    const beam = ctx.createLinearGradient(lensCx, lensCy, 1240, 240);
    beam.addColorStop(0, 'rgba(242,165,65,0.95)');
    beam.addColorStop(1, 'rgba(242,165,65,0.45)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lensCx + 60, lensCy - 42);
    ctx.lineTo(1260, 168);
    ctx.lineTo(1260, 322);
    ctx.lineTo(lensCx + 60, lensCy + 42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Workbench under the lamp, with the matchbox on it.
  ctx.fillStyle = '#5b4a33';
  ctx.fillRect(560, 470, 360, 12);
  ctx.fillRect(580, 482, 12, 60);
  ctx.fillRect(888, 482, 12, 60);
  if (!f.matchboxTaken) {
    ctx.fillStyle = CORAL;
    rr(ctx, L.matchbox.x, L.matchbox.y, L.matchbox.w, L.matchbox.h, 4);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.fillRect(L.matchbox.x + 8, L.matchbox.y + 8, L.matchbox.w - 16, 10);
    ctx.fillStyle = SEA;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('MATCHES', L.matchbox.x + 12, L.matchbox.y + 32);
  }

  // The lamp itself, under the lens.
  ctx.fillStyle = '#2e2a26';
  rr(ctx, L.lamp.x + 20, L.lamp.y + 40, 80, 50, 8);
  ctx.fill();
  ctx.fillStyle = SLATE;
  ctx.beginPath();
  ctx.arc(L.lamp.x + 60, L.lamp.y + 40, 26, Math.PI, 0);
  ctx.fill();
  if (f.lampLit) {
    radialGlow(ctx, L.lamp.x + 60, L.lamp.y + 20, 130, AMBER, 0.8);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.ellipse(L.lamp.x + 60, L.lamp.y + 22, 14, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.ellipse(L.lamp.x + 60, L.lamp.y + 24, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#0a2e35';
    ctx.beginPath();
    ctx.ellipse(L.lamp.x + 60, L.lamp.y + 24, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The lamp crank.
  ctx.fillStyle = SLATE;
  ctx.beginPath();
  ctx.arc(L.crank.x + 45, L.crank.y + 45, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SEA;
  ctx.beginPath();
  ctx.arc(L.crank.x + 45, L.crank.y + 45, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(L.crank.x + 45, L.crank.y + 45);
  ctx.lineTo(L.crank.x + 78, L.crank.y + 18);
  ctx.stroke();
  ctx.fillStyle = CORAL;
  ctx.beginPath();
  ctx.arc(L.crank.x + 78, L.crank.y + 18, 8, 0, Math.PI * 2);
  ctx.fill();

  // Rain barrel on the balcony.
  ctx.fillStyle = '#4a3220';
  rr(ctx, L.barrel.x, L.barrel.y, L.barrel.w, L.barrel.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(L.barrel.x, L.barrel.y + 50);
  ctx.lineTo(L.barrel.x + L.barrel.w, L.barrel.y + 50);
  ctx.moveTo(L.barrel.x, L.barrel.y + 110);
  ctx.lineTo(L.barrel.x + L.barrel.w, L.barrel.y + 110);
  ctx.stroke();
  ctx.fillStyle = '#1d5a66';
  ctx.beginPath();
  ctx.ellipse(L.barrel.x + L.barrel.w / 2, L.barrel.y + 6, L.barrel.w / 2 - 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,233,208,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(L.barrel.x + L.barrel.w / 2, L.barrel.y + 6, L.barrel.w / 2 - 18, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pak Daru climbs up for the ending; otherwise Mira alone up here.
  if (gameState.win) {
    drawPakDaru(ctx, 150, 556, t);
  }
  if (gameState.scene === 'lantern') {
    drawMira(ctx, gameState.miraX, 556, t, gameState.walking);
  }

  paintGrain(ctx);
}
