// inventory.js — Mira's pockets. At most 3 objects; every puzzle consumes or
// transforms one, so the strip shows exactly the right objects for the stage.

import { gameState, ITEM_NAMES, MAX_INVENTORY } from './state.js';

// Tiny painted icons (inline SVG, drawn shapes — no image files, no emoji).
const ICONS = {
  'matches': '<svg viewBox="0 0 40 40"><rect x="8" y="18" width="24" height="5" rx="2" fill="#f5e9d0"/><circle cx="32" cy="20" r="4" fill="#e2725b"/><rect x="8" y="26" width="24" height="4" rx="2" fill="#d9a441"/></svg>',
  'brass-key': '<svg viewBox="0 0 40 40"><circle cx="13" cy="20" r="7" fill="none" stroke="#f2a541" stroke-width="4"/><rect x="19" y="18" width="16" height="4" fill="#f2a541"/><rect x="30" y="22" width="3" height="6" fill="#f2a541"/><rect x="26" y="22" width="3" height="5" fill="#f2a541"/></svg>',
  'oil-can': '<svg viewBox="0 0 40 40"><rect x="10" y="16" width="18" height="16" rx="3" fill="#5b7a7a"/><rect x="26" y="12" width="8" height="5" fill="#5b7a7a"/><path d="M28 12 L36 8" stroke="#5b7a7a" stroke-width="4" stroke-linecap="round"/><rect x="14" y="8" width="6" height="6" rx="2" fill="#f2a541"/></svg>',
  'rag': '<svg viewBox="0 0 40 40"><path d="M8 12 L32 10 L30 30 L10 32 Z" fill="#f5e9d0"/><path d="M12 16 L28 15 M11 24 L29 23" stroke="#5b7a7a" stroke-width="2"/></svg>',
  'damp-rag': '<svg viewBox="0 0 40 40"><path d="M8 12 L32 10 L30 30 L10 32 Z" fill="#5b7a7a"/><path d="M12 16 L28 15 M11 24 L29 23" stroke="#f5e9d0" stroke-width="2"/><circle cx="30" cy="32" r="3" fill="#0e3a3f"/></svg>',
  'dried-fish': '<svg viewBox="0 0 40 40"><ellipse cx="19" cy="20" rx="12" ry="6" fill="#d9a441"/><path d="M31 20 L38 14 L38 26 Z" fill="#d9a441"/><circle cx="12" cy="18" r="1.6" fill="#082226"/></svg>',
  'tide-chart': '<svg viewBox="0 0 40 40"><rect x="9" y="7" width="22" height="26" rx="2" fill="#f5e9d0"/><path d="M13 15 Q20 11 27 15 M13 22 Q20 18 27 22 M13 28 L27 28" stroke="#0e3a3f" stroke-width="2" fill="none"/></svg>',
  'signal-flag': '<svg viewBox="0 0 40 40"><rect x="11" y="6" width="3" height="28" fill="#f5e9d0"/><path d="M14 8 L34 8 L28 15 L34 22 L14 22 Z" fill="#e2725b"/></svg>',
};

export function hasItem(id) {
  return gameState.inventory.includes(id);
}

export function addToInventory(id) {
  if (hasItem(id)) return false;
  if (gameState.inventory.length >= MAX_INVENTORY) return false;
  gameState.inventory.push(id);
  renderInventoryStrip();
  return true;
}

export function removeFromInventory(id) {
  const i = gameState.inventory.indexOf(id);
  if (i === -1) return false;
  gameState.inventory.splice(i, 1);
  if (gameState.selectedItem === id) gameState.selectedItem = null;
  renderInventoryStrip();
  return true;
}

// Swap one held object for another (the rag gets wet, the key stays in the
// lock): keeps the strip at the right count without a free-slot shuffle.
export function replaceInInventory(oldId, newId) {
  const i = gameState.inventory.indexOf(oldId);
  if (i === -1) return addToInventory(newId);
  gameState.inventory[i] = newId;
  if (gameState.selectedItem === oldId) gameState.selectedItem = newId;
  renderInventoryStrip();
  return true;
}

export function selectedItem() {
  return gameState.selectedItem;
}

export function selectItem(id) {
  gameState.selectedItem = gameState.selectedItem === id ? null : id;
  renderInventoryStrip();
}

export function clearSelection() {
  gameState.selectedItem = null;
  renderInventoryStrip();
}

// Draw the strip: one slot per held object (with its painted icon + name),
// then empty slot outlines up to the 3-object maximum.
export function renderInventoryStrip() {
  const strip = document.getElementById('inventory-strip');
  if (!strip) return;
  strip.innerHTML = '';
  for (const id of gameState.inventory) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot' + (gameState.selectedItem === id ? ' selected' : '');
    slot.dataset.item = id;
    slot.tabIndex = 0;
    slot.setAttribute('role', 'button');
    slot.setAttribute('aria-label', ITEM_NAMES[id]);
    slot.innerHTML = `<span class="inv-icon">${ICONS[id] || ''}</span><span class="inv-name">${ITEM_NAMES[id]}</span>`;
    slot.addEventListener('click', () => selectItem(id));
    strip.appendChild(slot);
  }
  for (let i = gameState.inventory.length; i < MAX_INVENTORY; i++) {
    const empty = document.createElement('div');
    empty.className = 'inv-slot empty';
    empty.setAttribute('aria-label', 'Empty pocket');
    strip.appendChild(empty);
  }
}
