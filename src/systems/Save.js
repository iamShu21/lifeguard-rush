// Remembers the best score, unlocked days and settings in the browser.
// Every read and write is wrapped in try/catch because some browsers
// (private windows, blocked cookies) refuse storage. The game still works,
// it just forgets things when closed.

const KEY = 'lifeguard-rush-save-v1';

const DEFAULTS = {
  best: 0,            // best total score for a full summer (5 days)
  unlocked: 1,        // highest day the player may pick from the menu
  dayStars: [0, 0, 0, 0, 0],
  sfx: 0.8,           // sound effect volume, 0 to 1
  music: 0.5,         // music volume, 0 to 1
  shake: true,        // screen shake on mistakes
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

let data = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage blocked: keep the values for this visit only.
  }
}

export const Save = {
  get: (key) => data[key],
  set(key, value) {
    data[key] = value;
    persist();
  },
  // Clears progress but keeps the sound and shake settings.
  resetProgress() {
    data = { ...DEFAULTS, sfx: data.sfx, music: data.music, shake: data.shake };
    persist();
  },
};
