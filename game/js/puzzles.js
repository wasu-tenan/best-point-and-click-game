// puzzles.js — the four-puzzle chain, solved from the story. Each puzzle has
// exactly one story-logical solution, taught in-scene or by Pak Daru. Every
// wrong combination answers with an in-character line; nothing is ever silent
// and there is no dead end.

import { gameState, ITEMS } from './state.js';
import { sayMira, sayPakDaru, queueLine, lineForSpeakingTube, winLine } from './dialogue.js';
import { addToInventory, removeFromInventory, replaceInInventory, hasItem } from './inventory.js';
import { playChime, playClick, playThud, playLampHum, setRainLevel } from './audio.js';

// --- Puzzle 1: the dark lamp needs oil. The key is under the rug. ---

export function solveFindTheKey() {
  const f = gameState.flags;
  if (f.keyFound) {
    sayMira('Nothing else under there but dust and one very old biscuit.');
    return;
  }
  f.keyFound = true;
  playChime();
  addToInventory(ITEMS.BRASS_KEY);
  sayMira('Under the rug — the brass key, just where Daru said.');
  queueLine('Pak Daru', 'Told you. I lose it the way the sea loses boats.');
}

// --- Puzzle 1 (continued): open the sea-chest with the key. ---
// Mira strikes a match to see into the dark chest; the matchbox is spent,
// and the key stays in the lock. The oil can is inside.

export function solveOpenSeaChest() {
  const f = gameState.flags;
  if (f.chestOpen) {
    sayMira('Empty now, except the smell of oil and old rope.');
    return;
  }
  if (!hasItem(ITEMS.BRASS_KEY)) {
    playClick();
    sayMira('Locked. Daru loses the key the way the sea loses boats.');
    return;
  }
  f.chestOpen = true;
  playThud();
  removeFromInventory(ITEMS.BRASS_KEY);
  removeFromInventory(ITEMS.MATCHES);
  addToInventory(ITEMS.OIL_CAN);
  sayMira('Dark as a hold in there — one struck match, and there it is. The oil can, right where Daru left it.');
  queueLine('Pak Daru', 'Careful with that. It’s the last of the good oil.');
}

// --- Kindness 1: tea for Pak Daru. ---

export function solveGiveTea() {
  const f = gameState.flags;
  if (f.teaGiven) {
    sayPakDaru('One cup’s enough, girl. My knee’s bad, not my thirst.');
    return;
  }
  f.teaGiven = true;
  playChime();
  sayPakDaru('Ah — you remembered my tea. Good hands make a good keeper.');
}

// --- Kindness 2: feed Kucing the cat with the dried fish from the shelf. ---

export function solveTakeDriedFish() {
  const f = gameState.flags;
  if (f.fishTaken) {
    sayMira('The shelf is bare now. Kucing ate well tonight.');
    return;
  }
  f.fishTaken = true;
  playChime();
  addToInventory(ITEMS.DRIED_FISH);
  sayMira('Dried fish, from the shelf. Kucing will smell this a mile off.');
}

export function solveFeedTheCat() {
  const f = gameState.flags;
  if (f.catFed) {
    sayMira('Kucing is asleep again, full and warm. Best-fed cat on the island.');
    return;
  }
  if (!hasItem(ITEMS.DRIED_FISH)) {
    sayMira('Kucing, asleep by the stove. She’d wake for dried fish — there’s some on the shelf.');
    return;
  }
  f.catFed = true;
  removeFromInventory(ITEMS.DRIED_FISH);
  playChime();
  sayMira('There you go, Kucing. Eat up — storm’s nearly over.');
  queueLine('Pak Daru', 'Even the cat trusts you now.');
}

// --- Puzzle 2: the lens is fogged. A dry rag smears; the rain barrel wets it. ---

export function solveTakeRag() {
  const f = gameState.flags;
  if (f.ragTaken) {
    sayMira('The hook is empty. The rag’s already doing its work.');
    return;
  }
  f.ragTaken = true;
  playChime();
  addToInventory(ITEMS.RAG);
  sayMira('A rag, off the hook. Dry as bone — it’ll only smear the salt.');
}

export function solveWetTheRag() {
  const f = gameState.flags;
  if (!hasItem(ITEMS.RAG)) {
    if (hasItem(ITEMS.DAMP_RAG)) {
      sayMira('The rag’s already wet. The lens is waiting.');
    } else {
      sayMira('Rainwater, full to the brim. A rag would drink this up — there’s one on the hook downstairs.');
    }
    return;
  }
  playClick();
  replaceInInventory(ITEMS.RAG, ITEMS.DAMP_RAG);
  sayMira('Soaked through. Now the lens — wipe slow, like Daru taught me.');
}

export function solveCleanTheLens() {
  const f = gameState.flags;
  if (f.lensClean) {
    sayMira('Clear as a bell now. I can see the rope, the crank, the whole dark sea.');
    return;
  }
  if (hasItem(ITEMS.RAG)) {
    sayMira('Dry rag, salt fog — it just smears. The barrel on the balcony is full of rain.');
    return;
  }
  if (!hasItem(ITEMS.DAMP_RAG)) {
    sayMira('Salt fog, thick as milk. I need a wet rag — there’s one on the hook downstairs, and rain in the barrel.');
    return;
  }
  f.lensClean = true;
  removeFromInventory(ITEMS.DAMP_RAG);
  playChime();
  setRainLevel(1);
  sayMira('There. The lens is clear — and look, the shutter rope, hanging right where the light falls.');
}

// --- Puzzle 3: the wind kills the flame. Shut the shutter first. ---

export function solveShutTheShutter() {
  const f = gameState.flags;
  if (f.shutterShut) {
    sayMira('Shutter’s shut tight. The wind can knock all it likes.');
    return;
  }
  if (!f.lensClean) {
    sayMira('Something bangs up there in the dark — a shutter, I think. I can’t see the rope through the fog.');
    return;
  }
  f.shutterShut = true;
  playThud();
  sayMira('Got it — the rope, pulled, shutter shut. The room goes still.');
}

export function solvePourTheOil() {
  const f = gameState.flags;
  if (f.oilPoured) {
    sayMira('Oil’s in. Now a match — if I still had one handy.');
    return;
  }
  if (!hasItem(ITEMS.OIL_CAN)) {
    sayMira('Empty. The lamp drinks oil, not wishes.');
    return;
  }
  f.oilPoured = true;
  playClick();
  sayMira('Oil in the lamp, glug by glug. Now — a match.');
}

// The lamp takes oil, then a match. The matchbox lives on the workbench in
// the lantern room (the keeper's matches always did).
export function solveTakeMatchbox() {
  const f = gameState.flags;
  if (f.matchboxTaken) {
    sayMira('The matchbox is in my pocket already.');
    return;
  }
  f.matchboxTaken = true;
  playChime();
  addToInventory(ITEMS.MATCHES);
  sayMira('Matches, by the lamp where they belong. Daru keeps them here for a reason.');
}

export function solveLightTheLamp() {
  const f = gameState.flags;
  if (f.lampLit) {
    sayMira('It’s lit — now where is she? The chart, the chart…');
    return;
  }
  if (!f.oilPoured) {
    sayMira('Empty. The lamp drinks oil, not wishes.');
    return;
  }
  if (!f.shutterShut) {
    sayMira('No use — the wind through that broken shutter would kill it before it caught. The rope first.');
    return;
  }
  if (!hasItem(ITEMS.MATCHES)) {
    sayMira('Oil’s in, shutter’s shut — but I need a match. There’s a box on the workbench.');
    return;
  }
  f.lampLit = true;
  removeFromInventory(ITEMS.MATCHES);
  playLampHum();
  setRainLevel(2);
  sayMira('It’s lit — now where is she? The chart, the chart…');
  queueLine('Pak Daru', 'It burns, girl! Now read the chart before you touch that crank.');
}

// --- Puzzle 4: aim the beam. Read the tide chart first. ---

export function solveReadTheTideChart() {
  const f = gameState.flags;
  if (f.chartRead) {
    sayMira('North-east mark, tonight’s tide. The Kala Senja is out past the second buoy.');
    return;
  }
  f.chartRead = true;
  playChime();
  addToInventory(ITEMS.TIDE_CHART);
  sayMira('The chart — tonight’s bearing, north-east, past the second buoy. I’ve got it now.');
  queueLine('Pak Daru', 'You read the sea before you lit it. That’s a keeper.');
}

export function solveTakeSignalFlag() {
  const f = gameState.flags;
  if (f.flagTaken) {
    sayMira('The flag’s in my hand already.');
    return;
  }
  f.flagTaken = true;
  playChime();
  addToInventory(ITEMS.SIGNAL_FLAG);
  sayMira('The signal flag, off its hook. If the beam fails, I’ll wave her home myself.');
}

export function solveAimTheBeam() {
  const f = gameState.flags;
  if (f.beamAimed) {
    sayMira('The beam is right on her. Steady now.');
    return;
  }
  if (!f.lampLit) {
    sayMira('The crank turns nothing — the lamp isn’t lit yet.');
    return;
  }
  if (!f.chartRead) {
    sayPakDaru('Not blind, girl — read the chart first.');
    return;
  }
  // The crank is stiff with salt. A drop of oil from the can frees it —
  // the can is spent, and the beam swings to the boat.
  if (hasItem(ITEMS.OIL_CAN)) {
    removeFromInventory(ITEMS.OIL_CAN);
    sayMira('Stiff with salt — one drop of oil, and the crank turns free…');
    queueLine('Mira', 'North-east, past the second buoy. There she is!');
  }
  f.beamAimed = true;
  gameState.win = true;
  gameState.winSeconds = Math.max(1, Math.round((Date.now() - gameState.playStartedAt) / 1000));
  playLampHum();
  setRainLevel(3);
  sayPakDaru(winLine());
}

// The speaking tube: Pak Daru shouts up from the cottage, remembering.
export function solveUseSpeakingTube() {
  sayPakDaru(lineForSpeakingTube());
}

// --- Using a selected inventory item on a hotspot. ---
// Returns true when the combination did something (so the click is "used").

export function tryUseItemOn(itemId, hotspotId) {
  const f = gameState.flags;
  if (itemId === ITEMS.BRASS_KEY && hotspotId === 'chest') {
    solveOpenSeaChest();
    return true;
  }
  if (itemId === ITEMS.RAG && hotspotId === 'barrel') {
    solveWetTheRag();
    return true;
  }
  if (itemId === ITEMS.DAMP_RAG && hotspotId === 'lens') {
    solveCleanTheLens();
    return true;
  }
  if (itemId === ITEMS.OIL_CAN && hotspotId === 'lamp') {
    solvePourTheOil();
    return true;
  }
  if (itemId === ITEMS.MATCHES && hotspotId === 'lamp') {
    solveLightTheLamp();
    return true;
  }
  if (itemId === ITEMS.DRIED_FISH && hotspotId === 'cat') {
    solveFeedTheCat();
    return true;
  }
  if (itemId === ITEMS.TIDE_CHART && hotspotId === 'crank') {
    solveAimTheBeam();
    return true;
  }
  // Wrong combinations still answer, in character — never silent.
  if (itemId === ITEMS.MATCHES && hotspotId === 'lens') {
    sayMira('A match won’t cut fog. It needs a wet rag.');
    return true;
  }
  if (itemId === ITEMS.OIL_CAN && hotspotId === 'lens') {
    sayMira('Oil on the lens? That would fog it worse. The rag, Mira.');
    return true;
  }
  if (itemId === ITEMS.BRASS_KEY) {
    sayMira('The brass key fits one lock in this house, and it isn’t that.');
    return true;
  }
  if (itemId === ITEMS.DAMP_RAG && hotspotId !== 'lens') {
    sayMira('A damp rag’s for wiping, not for that.');
    return true;
  }
  if (itemId === ITEMS.SIGNAL_FLAG) {
    sayMira('The flag’s for waving at the boat, not for that.');
    return true;
  }
  sayMira('That won’t work. Think, Mira — what does the story need?');
  return true;
}
