// Copies the emoji images this game uses out of the Noto Emoji set
// (by Google, Apache License 2.0) into public/art/ as separate SVG files.
//
// Run it with:  npm run art
// Only needed again if you add a new image to the list below.

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const icons = JSON.parse(readFileSync(
  new URL('../node_modules/@iconify-json/noto/icons.json', import.meta.url),
));

const TONES = ['light', 'medium-light', 'medium', 'medium-dark', 'dark'];

// game key -> Noto emoji name
const ART = {
  // characters
  'lifeguard-run': 'man-running-medium-skin-tone',
  'lifeguard-swim': 'man-swimming-medium-skin-tone',
  // faces for sunbathers and kids
  'face-cool': 'smiling-face-with-sunglasses',
  'face-sleep': 'sleeping-face',
  'face-yum': 'face-savoring-food',
  'face-grin': 'grinning-face',
  'face-hot': 'hot-face',
  'face-angry': 'angry-face',
  'face-love': 'smiling-face-with-hearts',
  'face-worried': 'worried-face',
  'face-relieved': 'relieved-face',
  'face-scream': 'face-screaming-in-fear',
  'face-cry': 'loudly-crying-face',
  'face-party': 'partying-face',
  'face-dizzy': 'face-with-spiral-eyes',
  // snacks the seagulls want
  'snack-watermelon': 'watermelon',
  'snack-icecream': 'soft-ice-cream',
  'snack-burger': 'hamburger',
  'snack-fries': 'french-fries',
  'snack-drink': 'tropical-drink',
  // beach life and props
  gull: 'dove',
  crab: 'crab',
  dolphin: 'dolphin',
  fish: 'tropical-fish',
  sailboat: 'sailboat',
  speedboat: 'speedboat',
  surfer: 'person-surfing-medium-dark-skin-tone',
  palm: 'palm-tree',
  umbrella: 'umbrella-on-ground',
  rock: 'rock',
  shell: 'spiral-shell',
  volleyball: 'volleyball',
  coral: 'coral',
  // tools, icons and UI
  lotion: 'lotion-bottle',
  ringbuoy: 'ring-buoy',
  flag: 'triangular-flag',
  riptide: 'cyclone',
  sun: 'sun',
  cloud: 'cloud',
  star: 'star',
  heart: 'red-heart',
  sparkles: 'sparkles',
  trophy: 'trophy',
  warning: 'warning',
  sos: 'sos-button',
  sunrise: 'sunrise',
  sunset: 'sunset',
  beach: 'beach-with-umbrella',
  wave: 'water-wave',
  'icon-pause': 'pause-button',
  'icon-sound': 'speaker-high-volume',
  'icon-mute': 'muted-speaker',
  locked: 'locked',
  // Upgrades picked between days
  'perk-goggles': 'goggles',
  'perk-shoes': 'running-shoe',
  'perk-coffee': 'hot-beverage',
  'perk-megaphone': 'megaphone',
  'perk-muscle': 'flexed-biceps',
  'perk-clock': 'alarm-clock',
  'perk-handshake': 'handshake',
  'perk-sunglasses': 'sunglasses',
  'perk-clover': 'four-leaf-clover',
  // Special events
  shark: 'shark',
  gem: 'gem-stone',
  coin: 'coin',
  shovel: 'shovel',
  truck: 'delivery-truck',
  dash: 'dashing-away',
};

// Swimmers and kids come in every skin tone.
TONES.forEach((tone, i) => {
  ART[`swimmer-${i * 2}`] = `woman-swimming-${tone}-skin-tone`;
  ART[`swimmer-${i * 2 + 1}`] = `man-swimming-${tone}-skin-tone`;
  ART[`kid-${i}`] = `${i % 2 ? 'boy' : 'girl'}-${tone}-skin-tone`;
});

const out = new URL('../public/art/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const [key, name] of Object.entries(ART)) {
  const alias = icons.aliases?.[name];
  const icon = icons.icons[name] ?? (alias && { ...icons.icons[alias.parent], ...alias });
  if (!icon?.body) throw new Error(`Noto has no emoji named "${name}"`);
  const w = icon.width ?? icons.width ?? 16;
  const h = icon.height ?? icons.height ?? 16;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${w} ${h}">${icon.body}</svg>\n`;
  writeFileSync(new URL(`${key}.svg`, out), svg);
}

// The art list the game loads.
writeFileSync(new URL('../src/art-list.js', import.meta.url),
  `// Made by scripts/extract-art.mjs. Every key is a file in public/art/.\nexport const ART_KEYS = ${JSON.stringify(Object.keys(ART), null, 2)};\n`);

console.log(`Wrote ${Object.keys(ART).length} images to public/art/`);
