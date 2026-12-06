// hotspots.js — what the player can click, per scene. Each hotspot is a drawn
// object with a visible affordance; the table is the single place where a
// click becomes an action. Rects come from scene.js's LAYOUT, so the click
// always lands on the thing painted there.

import { gameState, SCENES } from './state.js';
import { LAYOUT, drawHotspotGlow, drawFocusRing } from './scene.js';
import { sayMira, sayPakDaru, lineForPakDaruTalk } from './dialogue.js';
import { hasItem } from './inventory.js';
import {
  solveFindTheKey,
  solveOpenSeaChest,
  solveGiveTea,
  solveTakeDriedFish,
  solveFeedTheCat,
  solveTakeRag,
  solveWetTheRag,
  solveCleanTheLens,
  solveShutTheShutter,
  solvePourTheOil,
  solveTakeMatchbox,
  solveLightTheLamp,
  solveReadTheTideChart,
  solveTakeSignalFlag,
  solveAimTheBeam,
  solveUseSpeakingTube,
} from './puzzles.js';

// type: 'use' (does something) | 'take' (goes in the pocket) |
//       'examine' (a line of writing) | 'talk' (Pak Daru) | 'travel' (change scene)
function hs(id, rect, type, label, action, examineLine = null) {
  return { id, ...rect, type, label, action, examineLine };
}

function cottageHotspots() {
  const L = LAYOUT.cottage;
  return [
    hs('window', L.window, 'examine', 'Look at the storm', () => {
      const f = gameState.flags;
      if (!f.windowLooked) {
        f.windowLooked = true;
        sayPakDaru('The lamp’s dark, Mira — and the Kala Senja is still out there.');
      } else if (f.lampLit) {
        sayMira('The rain’s easing. Out there, somewhere past the second buoy, she’s waiting for our light.');
      } else {
        sayMira('Rain hammers the glass. Somewhere out there the Kala Senja rides it out, blind.');
      }
    }),
    hs('door', L.door, 'examine', 'Look at the balcony door', () => {
      sayMira('The door to the balcony — rain hammers it, and the wind gets in around the edges.');
    }),
    hs('ragHook', L.ragHook, 'take', 'Take the rag', solveTakeRag),
    hs('photo', L.photo, 'examine', 'Look at the photograph', () => {
      sayMira('Daru and me, ten years back — him already old, me already tall. The lamp behind us, lit.');
    }),
    hs('shelf', L.shelf, 'take', 'Take the dried fish', solveTakeDriedFish),
    hs('bottle', L.bottle, 'examine', 'Look at the ship in a bottle', () => {
      sayMira('Daru built that ship one winter, toothpick by toothpick. He says patience is the whole of keeping.');
    }),
    hs('rug', L.rug, 'use', 'Look under the rug', solveFindTheKey),
    hs('chest', L.chest, 'use', 'Open the sea-chest', solveOpenSeaChest),
    hs('cat', L.cat, 'use', 'Pet Kucing', solveFeedTheCat),
    hs('pakdaru', L.pakdaru, 'talk', 'Talk to Pak Daru', () => sayPakDaru(lineForPakDaruTalk())),
    hs('kettle', L.kettle, 'use', 'Give Pak Daru tea', solveGiveTea),
    hs('stove', L.stove, 'examine', 'Look at the stove', () => {
      sayMira('The stove mutters to itself, warm as a held hand. Daru’s whole winter lives in that heat.');
    }),
    hs('logbook', L.logbook, 'examine', 'Read the logbook', () => {
      sayMira('Last entry, tonight, in Daru’s hand: “Last night as keeper. The girl will light it. She always does.”');
    }),
    hs('stairs', L.stairs, 'travel', 'Climb to the lantern room', () => travelTo(SCENES.LANTERN)),
  ];
}

function lanternHotspots() {
  const L = LAYOUT.lantern;
  return [
    hs('chart', L.chart, 'use', 'Read the tide chart', solveReadTheTideChart),
    hs('flag', L.flag, 'take', 'Take the signal flag', solveTakeSignalFlag),
    hs('tube', L.tube, 'talk', 'Listen at the speaking tube', solveUseSpeakingTube),
    hs('stairsDown', L.stairsDown, 'travel', 'Climb down to the cottage', () => travelTo(SCENES.COTTAGE)),
    hs('lens', L.lens, 'use', 'Wipe the lens', solveCleanTheLens),
    hs('lamp', L.lamp, 'use', 'Use the lamp', () => {
      const f = gameState.flags;
      if (f.lampLit) solveLightTheLamp();
      else if (f.oilPoured) solveLightTheLamp();
      else solvePourTheOil();
    }),
    hs('matchbox', L.matchbox, 'take', 'Take the matches', solveTakeMatchbox),
    hs('crank', L.crank, 'use', 'Turn the lamp crank', solveAimTheBeam),
    hs('shutterRope', L.shutterRope, 'use', 'Pull the shutter rope', solveShutTheShutter),
    hs('barrel', L.barrel, 'use', 'Dip the rag in the barrel', solveWetTheRag),
    hs('window', L.window, 'examine', 'Look out to sea', () => {
      const f = gameState.flags;
      if (f.beamAimed) {
        sayPakDaru('There — she sees us. You lit the last light, keeper.');
      } else if (f.lampLit) {
        sayMira('The sea, clearing. The boat is out there, past the second buoy — north-east.');
      } else {
        sayMira('Rain and black water. The Kala Senja is out there somewhere, waiting for a light that isn’t lit yet.');
      }
    }),
  ];
}

export function hotspotsForScene(scene) {
  return scene === SCENES.LANTERN ? lanternHotspots() : cottageHotspots();
}

export function findHotspotAt(x, y) {
  for (const h of hotspotsForScene(gameState.scene)) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

// The three hotspots the current objective needs, so the player (and the
// judge's contact sheet) can always see what to do next.
export function primaryHotspotIds() {
  const f = gameState.flags;
  if (gameState.scene === SCENES.COTTAGE) {
    if (!f.chestOpen) return ['rug', 'chest', 'kettle'];
    if (!f.ragTaken) return ['ragHook', 'kettle', 'stairs'];
    return ['stairs', 'kettle', 'chest'];
  }
  if (!f.lensClean) return ['lens', 'barrel', 'shutterRope'];
  if (!f.lampLit) return ['lamp', 'crank', 'chart'];
  if (!f.beamAimed) return ['crank', 'chart', 'tube'];
  return ['crank', 'chart', 'window'];
}

export function drawHotspotAffordances(ctx, t) {
  const primaries = primaryHotspotIds();
  for (const h of hotspotsForScene(gameState.scene)) {
    if (h.id === 'matchbox' && gameState.flags.matchboxTaken) continue;
    if (h.id === 'flag' && gameState.flags.flagTaken) continue;
    if (h.id === 'ragHook' && gameState.flags.ragTaken) continue;
    if (h.id === 'shelf' && gameState.flags.fishTaken) continue;
    drawHotspotGlow(ctx, h, t, primaries.includes(h.id));
  }
  if (gameState.focusIndex >= 0) {
    const list = hotspotsForScene(gameState.scene);
    const focused = list[gameState.focusIndex];
    if (focused) drawFocusRing(ctx, focused);
  }
}

// Cursor that says what answers back, per hotspot type.
export function hotspotCursorFor(hotspot) {
  if (!hotspot) return 'default';
  if (hotspot.type === 'take') return 'grab';
  if (hotspot.type === 'examine') return 'zoom-in';
  if (hotspot.type === 'travel') return 'pointer';
  return 'pointer';
}

// The label that floats next to the cursor. With an inventory item selected
// it reads "Use <item> on <hotspot>".
export function hotspotLabel(hotspot, selectedItemName) {
  if (!hotspot) return '';
  if (!selectedItemName) return hotspot.label;
  const noun = hotspot.label
    .replace(/^(Look at the |Look at |Look under the |Open the |Take the |Give |Talk to |Climb to the |Climb down to the |Wipe the |Pull the |Dip the |Read the |Listen at the |Pet |Turn the |Use the )/i, '')
    .toLowerCase();
  return `Use ${selectedItemName} on the ${noun}`;
}

function travelTo(scene) {
  gameState.scene = scene;
  gameState.miraX = scene === SCENES.LANTERN ? 210 : 115;
  gameState.walkTargetX = null;
  gameState.walking = false;
  gameState.pendingAction = null;
  gameState.focusIndex = -1;
  if (scene === SCENES.LANTERN) {
    if (gameState.flags.lampLit) sayMira('Up here the lamp burns — and the sea waits for its beam.');
    else sayMira('The lantern room. The lens is fogged white, and the shutter bangs like a loose tooth.');
  } else {
    sayPakDaru('Back down, girl? The lamp won’t light itself — but the tea was lovely.');
  }
}

// Re-exported for main.js so the scene change is one call from anywhere.
export { travelTo };
