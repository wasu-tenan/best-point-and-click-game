// dialogue.js — everything anyone says in "The Lantern Keeper's Last Night".
// Pak Daru remembers: his lines are picked from the flags in state.js, so the
// same click can say a different thing depending on what the player has done.

import { gameState, kindnessCount } from './state.js';

const dialogueBar = () => document.getElementById('dialogue-bar');
const speakerEl = () => document.getElementById('dialogue-speaker');
const lineEl = () => document.getElementById('dialogue-line');

function renderDialogue() {
  const bar = dialogueBar();
  if (!bar) return;
  speakerEl().textContent = gameState.dialogue.speaker;
  lineEl().textContent = gameState.dialogue.line;
}

// Put one line in the dialogue bar right now (replacing whatever was there).
export function speakAs(speaker, line) {
  gameState.dialogue = { speaker, line };
  renderDialogue();
}

export function sayMira(line) {
  speakAs('Mira', line);
}

export function sayPakDaru(line) {
  speakAs('Pak Daru', line);
}

// Queue extra lines behind the current one; the player advances with a click,
// Enter or Space. Never auto-advances.
export function queueLine(speaker, line) {
  gameState.dialogueQueue.push({ speaker, line });
}

export function advanceDialogue() {
  const next = gameState.dialogueQueue.shift();
  if (next) {
    gameState.dialogue = next;
    renderDialogue();
    return true;
  }
  return false;
}

// The line the bar falls back to when the player dismisses dialogue (Esc).
export function idleLine() {
  const f = gameState.flags;
  if (gameState.win) {
    sayPakDaru(winLine());
    return;
  }
  if (gameState.scene === 'lantern') {
    if (!f.lensClean) sayPakDaru('Fog on the lens, girl — wet the rag at the barrel.');
    else if (!f.lampLit) sayMira('Lens is clear. Now the lamp — oil, then a match.');
    else if (!f.beamAimed) sayMira('It burns. Now where is she? The chart, the chart…');
    else sayMira('The beam is out there. Home, Kala Senja. Home.');
    return;
  }
  if (!f.keyFound) sayPakDaru('The lamp’s dark, Mira — and the Kala Senja is still out there.');
  else if (!f.chestOpen) sayMira('Key in hand. The sea-chest, then the oil.');
  else sayPakDaru('Oil for the lamp, girl. The stairs are behind you.');
}

// Pak Daru's line when Mira talks to him in the cottage. Flag-aware: his
// first hint is the rug, his standing worry is the intro line, and once the
// lamp is lit he answers from what he remembers of the player's kindnesses.
export function lineForPakDaruTalk() {
  const f = gameState.flags;
  if (!f.keyFound) {
    return 'Key’s where I always lose things — under the rug, girl.';
  }
  if (!f.chestOpen) {
    return 'The lamp’s dark, Mira — and the Kala Senja is still out there.';
  }
  if (!f.lampLit) {
    if (f.teaGiven && f.catFed) return 'Tea in me, cat fed — you’re already keeping this house.';
    if (f.teaGiven) return 'You remembered my tea. Good hands make a good keeper.';
    if (f.catFed) return 'Even the cat trusts you now. Up the stairs, girl — the lamp.';
    return 'Oil for the lamp, girl. The stairs are behind you.';
  }
  return 'Go on, then. Light it proper and bring her home.';
}

// What Pak Daru shouts up the speaking tube from the cottage. This is the
// memory line the lantern-room screenshot shows: the tea line only appears
// if the player actually gave him tea.
export function lineForSpeakingTube() {
  const f = gameState.flags;
  if (f.lampLit && !f.beamAimed) {
    return 'It burns, girl! Now read the chart before you touch that crank.';
  }
  if (f.teaGiven) {
    return 'You remembered my tea. Good hands make a good keeper.';
  }
  if (f.catFed) {
    return 'Even the cat trusts you now. Mind the lens, girl.';
  }
  if (!f.lensClean) {
    return 'Fog on the lens, girl — wet the rag at the barrel.';
  }
  return 'I’m here, girl. Shout if the wind fights you.';
}

// The win line, assembled from the flags: a base line plus one clause per
// kindness the player actually did (0–3 clauses). Real state, not a script.
export function winLine() {
  const f = gameState.flags;
  const clauses = [];
  if (f.teaGiven) clauses.push('You remembered my tea.');
  if (f.catFed) clauses.push('Even the cat trusts you now.');
  if (f.chartRead) clauses.push('You read the sea before you lit it. That’s a keeper.');
  const tail = clauses.length ? ' ' + clauses.join(' ') : '';
  return `There — she sees us. You lit the last light, keeper.${tail}`;
}

// One-line summary of the kindnesses for the win banner.
export function kindnessSummary() {
  const n = kindnessCount();
  if (n === 0) return 'No kindnesses remembered — the lamp still burns.';
  if (n === 3) return 'All three kindnesses remembered: tea, the cat, and the chart.';
  return `${n} of 3 kindnesses remembered.`;
}
