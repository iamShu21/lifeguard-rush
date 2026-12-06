// All the numbers that tune the game live here, so they are easy to tweak
// without digging through the scene code.

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

// The beach is split into horizontal bands, top to bottom:
// deep water (past the buoys), swimming water, then sand.
export const BEACH = {
  buoyLineY: 118,   // swimmers past this line are in danger
  shoreY: 238,      // water above this line, sand below it
  driftLimitY: 78,  // drifting swimmers never float higher than this
};

export const PLAYER = {
  sandSpeed: 235,   // pixels per second when running on sand
  waterSpeed: 120,  // about half speed while swimming, so rescues cost time
  dashSpeed: 600,   // short burst of speed with SHIFT
  dashTime: 0.16,   // seconds a dash lasts
  dashCooldown: 0.8,
};

// Where people sit or swim at the start of each day.
export const SUNBATHER_SPOTS = [
  [110, 318], [250, 372], [392, 306], [566, 352], [706, 302], [850, 352],
  [150, 452], [318, 470], [650, 462], [806, 466],
];
export const SWIMMER_SPOTS = [[150, 182], [330, 168], [515, 192], [690, 172], [860, 186]];
export const TOWER = { x: 482, y: 430 };

// How each kind of beach problem behaves. "time" is seconds before it goes
// wrong (scaled per day), "penalty" is the Fun lost if it does.
export const EVENTS = {
  reach: 46,        // how close (pixels) the lifeguard must be to help
  fixPoints: 100,   // points for every problem fixed
  speedBonus: 50,   // extra points, the faster you fix it the more you get
  fixFun: 3,        // Fun gained for every fix
  sunburn: { time: 8, penalty: 5 },
  drift: { time: 11, penalty: 16, taps: 6, driftSpeed: 9 },
  gull: { time: 5, penalty: 7, flySpeed: 95 },
  kid: { time: 15, penalty: 12, wanderSpeed: 14, bonus: 150 },
  riptide: { time: 10, penalty: 10, catchTime: 4 },
  whistleCooldown: 15,
};

// Special events, one or more per day (see src/objects/Specials.js).
export const SPECIALS = {
  treasure: { time: 16, spots: 4, points: 150 },
  icecream: { time: 20, orders: 3, points: 200 },
  shark: { time: 11, points: 80, penalty: 8 },
  boat: { time: 24, points: 400, penalty: 15 },
};

// Timing meter: a needle swings across a bar; press in the green zone.
export const METER = {
  reviveBonus: 100,  // extra points for a perfect revive after a rescue
  speed: 1.5,        // full sweeps per second
};

// Upgrades the player picks between days. Each can be picked once a summer.
export const PERKS = [
  { id: 'goggles', icon: 'perk-goggles', name: 'Swim Goggles', text: 'Swim 40% faster.' },
  { id: 'shoes', icon: 'perk-shoes', name: 'Running Shoes', text: 'Run 20% faster on the sand.' },
  { id: 'coffee', icon: 'perk-coffee', name: 'Iced Coffee', text: 'Dash twice as often.' },
  { id: 'megaphone', icon: 'perk-megaphone', name: 'Megaphone', text: 'Your whistle recharges twice as fast.' },
  { id: 'muscle', icon: 'perk-muscle', name: 'Strong Arms', text: 'Grab drifting swimmers with half the taps.' },
  { id: 'clock', icon: 'perk-clock', name: 'Early Warning', text: 'Every problem gives you 20% more time.' },
  { id: 'handshake', icon: 'perk-handshake', name: 'Team Spirit', text: 'Combos last 2 seconds longer.' },
  { id: 'sunglasses', icon: 'perk-sunglasses', name: 'Good Vibes', text: 'Every fix adds twice as much Fun.' },
  { id: 'clover', icon: 'perk-clover', name: 'Lucky Clover', text: 'Wider green zone on timing meters, and bigger speed bonuses.' },
];

export const COMBO = {
  window: 4,        // seconds to fix the next problem and keep the combo going
  maxMultiplier: 5,
};

// The five days of summer. Each one adds something new.
// spawn: seconds between new problems (start of day -> end of day)
// maxActive: most sunburn/swimmer problems at once (start -> end)
// timeScale: multiplies every problem timer (below 1 = less time to react)
export const DAYS = [
  {
    name: 'Opening Day', length: 75, rush: 20,
    spawn: [3.0, 1.9], maxActive: [2, 4], timeScale: 1.15,
    gulls: null, kids: null, riptides: null,
    specials: [{ type: 'treasure', at: 0.35 }],
    news: [
      { icon: 'face-hot', text: 'Sunburned sunbathers: walk over and press SPACE to hand out sunscreen.' },
      { icon: 'swimmer-2', text: 'Swimmers drifting past the buoys: swim out, tap SPACE fast, carry them back to the sand.' },
      { icon: 'gem', text: 'Special event: Treasure Hunt! Dig up sparkly spots for bonus points.' },
    ],
  },
  {
    name: 'Snack Attack', length: 85, rush: 20,
    spawn: [2.8, 1.7], maxActive: [3, 5], timeScale: 1.05,
    gulls: [8, 4], kids: null, riptides: null,
    specials: [{ type: 'icecream', at: 0.35 }],
    news: [
      { icon: 'gull', text: 'Seagulls are after everyone\'s snacks! Run into them, or press Q to blow your whistle.' },
      { icon: 'truck', text: 'Special event: the Ice Cream Truck! Bring ice cream to everyone who asks.' },
    ],
  },
  {
    name: 'Family Day', length: 95, rush: 20,
    spawn: [2.7, 1.6], maxActive: [3, 5], timeScale: 1.0,
    gulls: [9, 5], kids: [16, 10], riptides: null,
    specials: [{ type: 'shark', at: 0.4 }],
    news: [
      { icon: 'face-cry', text: 'Lost kids wander toward the water. Press SPACE to pick them up, then walk them to the worried parent.' },
      { icon: 'shark', text: 'Special event: Shark Alert! Get every swimmer out of the water in time.' },
    ],
  },
  {
    name: 'Rough Waters', length: 100, rush: 20,
    spawn: [2.6, 1.5], maxActive: [3, 6], timeScale: 0.95,
    gulls: [9, 5], kids: [20, 13], riptides: [14, 8],
    specials: [{ type: 'boat', at: 0.35 }],
    news: [
      { icon: 'riptide', text: 'Riptides! Stand on the sand in front of one and press SPACE to plant a warning flag before swimmers get caught.' },
      { icon: 'sailboat', text: 'Special event: a boat tips over past the buoys. Throw the rope and tow the sailor in.' },
    ],
  },
  {
    name: 'Summer Festival', length: 110, rush: 30,
    spawn: [2.3, 1.2], maxActive: [4, 7], timeScale: 0.9,
    gulls: [7, 3.5], kids: [16, 10], riptides: [12, 7],
    specials: [{ type: 'icecream', at: 0.2 }, { type: 'shark', at: 0.42 }, { type: 'boat', at: 0.62 }],
    news: [
      { icon: 'face-party', text: 'The biggest beach party of the summer. Everything at once, three special events and a longer Rush Hour!' },
    ],
  },
];

export const COLORS = {
  deepWater: 0x0c5a8c,
  midWater: 0x1d8fc2,
  shallowWater: 0x45c9d9,
  foam: 0xf4fcff,
  wetSand: 0xdcb878,
  sand: 0xf4d9a2,
  sandDark: 0xe6c487,
  sandLight: 0xfbe8c0,
  buoy: 0xff5a36,
  rope: 0xfff4dc,
  towels: [
    [0x2ec4b6, 0xffffff], [0xff6b8b, 0xffe3ea], [0xffc43d, 0xff8c42],
    [0x7b6cf6, 0xc9c2ff], [0x3a86ff, 0xffffff], [0xef476f, 0xffd166],
  ],
};

// Fonts (loaded from the @fontsource packages in main.js).
export const FONT = {
  display: '"Lilita One", "Arial Black", sans-serif',
  body: '"Fredoka", "Trebuchet MS", sans-serif',
};
