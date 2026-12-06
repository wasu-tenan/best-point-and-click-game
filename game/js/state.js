// state.js — the single source of truth for "The Lantern Keeper's Last Night".
// Every flag the story cares about lives here, including the three kindnesses
// Pak Daru remembers (teaGiven, catFed, chartRead). Nothing else in the game
// keeps its own copy of progress.

export const SCENES = {
  COTTAGE: 'cottage',
  LANTERN: 'lantern',
};

export const ITEMS = {
  MATCHES: 'matches',
  BRASS_KEY: 'brass-key',
  OIL_CAN: 'oil-can',
  RAG: 'rag',
  DAMP_RAG: 'damp-rag',
  DRIED_FISH: 'dried-fish',
  TIDE_CHART: 'tide-chart',
  SIGNAL_FLAG: 'signal-flag',
};

export const ITEM_NAMES = {
  [ITEMS.MATCHES]: 'Matches',
  [ITEMS.BRASS_KEY]: 'Brass Key',
  [ITEMS.OIL_CAN]: 'Oil Can',
  [ITEMS.RAG]: 'Rag',
  [ITEMS.DAMP_RAG]: 'Damp Rag',
  [ITEMS.DRIED_FISH]: 'Dried Fish',
  [ITEMS.TIDE_CHART]: 'Tide Chart',
  [ITEMS.SIGNAL_FLAG]: 'Signal Flag',
};

export const MAX_INVENTORY = 3;

// The floor line Mira walks on in each scene (canvas y of her feet).
export const FLOOR_Y = {
  [SCENES.COTTAGE]: 556,
  [SCENES.LANTERN]: 556,
};

// Where Mira stands when a scene is first entered.
export const SCENE_ENTRY_X = {
  [SCENES.COTTAGE]: 115,
  [SCENES.LANTERN]: 210,
};

function freshFlags() {
  return {
    // Kindnesses Pak Daru remembers — they change his dialogue and the ending.
    teaGiven: false,
    catFed: false,
    chartRead: false,
    // Puzzle chain.
    keyFound: false,
    chestOpen: false,
    lensClean: false,
    shutterShut: false,
    oilPoured: false,
    lampLit: false,
    beamAimed: false,
    // Pickups along the way.
    fishTaken: false,
    ragTaken: false,
    matchboxTaken: false,
    flagTaken: false,
    // One-time scene beats.
    windowLooked: false,
    stoveLit: false,
  };
}

export function freshState() {
  return {
    scene: SCENES.COTTAGE,
    started: false,
    win: false,
    // Mira's position on the 1280-wide stage.
    miraX: SCENE_ENTRY_X[SCENES.COTTAGE],
    walkTargetX: null,
    walking: false,
    walkBob: 0,
    // What happens when Mira arrives at her walk target.
    pendingAction: null,
    // Inventory + selection. Mira starts with one box of matches.
    inventory: [ITEMS.MATCHES],
    selectedItem: null,
    flags: freshFlags(),
    // Dialogue bar: who is speaking and what they say. Always populated.
    dialogue: { speaker: 'Pak Daru', line: '' },
    dialogueQueue: [],
    // Keyboard focus: index into the current scene's hotspot list, -1 = none.
    focusIndex: -1,
    // Seconds since the game booted; drives pulse, bob and rain animation.
    time: 0,
    // How many seconds the win took (shown on the win banner).
    winSeconds: 0,
    playStartedAt: 0,
  };
}

export const gameState = freshState();

export function resetGame() {
  const fresh = freshState();
  for (const key of Object.keys(gameState)) delete gameState[key];
  Object.assign(gameState, fresh);
}

// Storm stage for the window: 0 = heavy rain, 1 = drizzle, 2 = clearing,
// 3 = clear with boat lights. The sky visibly changes as puzzles are solved.
export function stormStage() {
  if (gameState.flags.beamAimed) return 3;
  if (gameState.flags.lampLit) return 2;
  if (gameState.flags.lensClean) return 1;
  return 0;
}

export function kindnessCount() {
  const f = gameState.flags;
  return (f.teaGiven ? 1 : 0) + (f.catFed ? 1 : 0) + (f.chartRead ? 1 : 0);
}
