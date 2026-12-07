// Midnight Pantry — fixed layout and copy. All coordinates are in the
// 1280x720 canvas space; render.js draws from these same numbers, and
// input.js hit-tests against them, so change them in one place only.
export const CANVAS = { width: 1280, height: 720 };

// Hotspots the player can click. Each one looks usable in the painting:
// the jar glints, the cat breathes, the fridge hums with a cold light.
export const HOTSPOTS = {
  jar: { x: 900, y: 88, w: 150, h: 176, label: 'Cookie jar' },
  cat: { x: 470, y: 420, w: 280, h: 112, label: 'Sleeping cat' },
  fridge: { x: 56, y: 118, w: 196, h: 386, label: 'Fridge' },
};

// Where the jar hangs once the line hooks it down: render.js paints it
// here and input.js hit-tests it here, so the two can never disagree.
export const JAR_LOWERED = { x: 922, y: 366, w: 108, h: 180 };

// Where Pip stands, and where he walks to when a hotspot is clicked.
export const PIP_HOME = { x: 380, y: 505 };

// Inventory strip geometry (drawn by render.js, hit-tested by input.js).
export const INVENTORY = { x: 40, y: 628, slot: 76, gap: 12, h: 64 };

// Dialogue bar geometry.
export const DIALOGUE = { x: 40, y: 552, w: 1200, h: 60 };

export const LINES = {
  intro:
    'Midnight. The Moon Cookie glows in its jar, high on the shelf. Mabel the cat is asleep — and I am very, very hungry.',
  jarHigh: 'Too high! The Moon Cookie sits up there, laughing at me. If only I could reach it…',
  jarSpoon: "The spoon's too short on its own. I need more reach…",
  jarString: "String alone won't lift a jar. I need something to hook with…",
  jarHooked:
    'Got it! The jar wobbles… down it comes. Steady… steady… Mabel must not wake!',
  jarWon: 'The Moon Cookie! Mine at last! Warm, crumbly, and all mine!',
  cat: "Shh… Mabel's dreaming of chasing me. One wrong move and it's over.",
  fridge: "Leftovers. Cold pizza, yesterday's fish… nothing for a mouse with a mission.",
  combine: 'A fishing line! Spoon for a hook, string for the line. Now… the jar.',
  selectSpoon: 'A bent spoon. Sturdy. Hook-shaped, if you squint.',
  selectString: 'A ball of string. Strong enough, if I tie it right.',
  selectLine: 'My fishing line. Time to go jar-fishing.',
  win: 'Pip the mouse, Moon Cookie in paw, slips away into the night. Breakfast is saved!',
};
