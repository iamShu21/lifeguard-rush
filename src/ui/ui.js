import Phaser from 'phaser';
import { FONT } from '../config.js';
import { Sound } from '../systems/Sound.js';

// Shared look for text, panels and buttons, so every screen matches.

// Drawing order. Bigger numbers are drawn on top.
export const DEPTH = {
  water: 0,
  waterLife: 5,
  ground: 20,
  world: 100,      // objects on the sand use 100 + their y, so lower ones overlap higher ones
  effects: 1500,
  marker: 1600,
  hud: 2000,
  overlay: 3000,
};

export const UI_COLORS = {
  ink: '#123047',        // dark blue-grey for text on light panels
  inkHex: 0x123047,
  panel: 0xfffaf0,       // warm white panels
  panelEdge: 0x123047,
  primary: 0xff5a36,     // lifeguard red-orange
  primaryDark: 0xc93b1d,
  secondary: 0x1d8fc2,   // ocean blue
  secondaryDark: 0x0c5a8c,
  good: 0x2ec27e,
  warn: 0xffb627,
  bad: 0xef3b3b,
  gold: '#ffd23f',
};

const STYLES = {
  logo: { fontFamily: FONT.display, fontSize: '76px', color: '#ffffff', stroke: '#c93b1d', strokeThickness: 12 },
  h1: { fontFamily: FONT.display, fontSize: '44px', color: UI_COLORS.ink },
  h2: { fontFamily: FONT.display, fontSize: '28px', color: UI_COLORS.ink },
  body: { fontFamily: FONT.body, fontSize: '20px', color: UI_COLORS.ink, fontStyle: '500' },
  small: { fontFamily: FONT.body, fontSize: '16px', color: UI_COLORS.ink, fontStyle: '500' },
  hud: { fontFamily: FONT.display, fontSize: '22px', color: '#ffffff', stroke: '#123047', strokeThickness: 5 },
  button: { fontFamily: FONT.display, fontSize: '24px', color: '#ffffff' },
  pop: { fontFamily: FONT.display, fontSize: '22px', color: '#ffffff', stroke: '#123047', strokeThickness: 5 },
};

// Text with one of the preset styles. extra overrides any style values.
export function text(scene, x, y, str, style = 'body', extra = {}) {
  return scene.add.text(x, y, str, { ...STYLES[style], resolution: 2, ...extra });
}

// An emoji image shown at a given size in pixels.
export function icon(scene, x, y, key, size) {
  return scene.add.image(x, y, key).setDisplaySize(size, size);
}

// A rounded panel with a soft shadow, drawn centered on (x, y).
export function panel(scene, x, y, w, h, opts = {}) {
  const g = scene.add.graphics();
  const r = opts.radius ?? 22;
  g.fillStyle(0x000000, 0.22).fillRoundedRect(x - w / 2 + 5, y - h / 2 + 8, w, h, r);
  g.fillStyle(opts.color ?? UI_COLORS.panel, opts.alpha ?? 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, r);
  g.lineStyle(opts.lineWidth ?? 4, opts.edge ?? UI_COLORS.panelEdge, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, r);
  return g;
}

// A dark see-through layer behind menus that also blocks clicks underneath.
export function dimmer(scene, alpha = 0.55) {
  const { width, height } = scene.scale;
  return scene.add.rectangle(0, 0, width, height, 0x0a1f30, alpha).setOrigin(0, 0).setInteractive();
}

// A clickable button. Returns a container with focus() / blur() / press().
// opts: { w, h, color, darkColor, iconKey, fontSize, disabled }
export function button(scene, x, y, label, onPress, opts = {}) {
  const w = opts.w ?? 240;
  const h = opts.h ?? 58;
  const color = opts.color ?? UI_COLORS.primary;
  const dark = opts.darkColor ?? UI_COLORS.primaryDark;
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  c.add(g);

  const draw = (state) => {
    const lift = state === 'down' ? 0 : 5;
    g.clear();
    g.fillStyle(0x000000, 0.2).fillRoundedRect(-w / 2 + 3, -h / 2 + 8, w, h, 16);
    g.fillStyle(opts.disabled ? 0x8a9aa8 : dark, 1).fillRoundedRect(-w / 2, -h / 2 + 5 - lift + 5, w, h - 5, 16);
    g.fillStyle(opts.disabled ? 0xb7c3cc : color, 1).fillRoundedRect(-w / 2, -h / 2 + 5 - lift, w, h - 5, 16);
    g.lineStyle(3, state === 'focus' ? 0xffffff : 0x123047, state === 'focus' ? 1 : 0.6)
      .strokeRoundedRect(-w / 2, -h / 2 + 5 - lift, w, h - 5, 16);
    labelText.y = 3 - lift;
    if (img) img.y = 3 - lift;
  };

  let img = null;
  let tx = 0;
  if (opts.iconKey) {
    img = icon(scene, 0, 0, opts.iconKey, h * 0.52);
    tx = h * 0.3;
  }
  const labelText = text(scene, tx, 0, label, 'button', {
    fontSize: `${opts.fontSize ?? 24}px`, stroke: '#123047', strokeThickness: 4,
  }).setOrigin(0.5);
  if (img) {
    img.x = tx - labelText.width / 2 - h * 0.34;
    c.add(img);
  }
  c.add(labelText);

  c.setSize(w, h);
  c.focused = false;
  c.label = labelText;
  c.focus = () => { c.focused = true; draw('focus'); scene.tweens.add({ targets: c, scale: 1.05, duration: 90 }); };
  c.blur = () => { c.focused = false; draw('up'); scene.tweens.add({ targets: c, scale: 1, duration: 90 }); };
  c.press = () => {
    if (opts.disabled) return;
    Sound.play(scene, 'click');
    draw('down');
    scene.time.delayedCall(90, () => { draw(c.focused ? 'focus' : 'up'); onPress(); });
  };
  c.setLabel = (s) => labelText.setText(s);

  if (!opts.disabled) {
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => { if (c.group) c.group.setFocus(c); else c.focus(); });
    c.on('pointerout', () => { if (!c.group) c.blur(); });
    c.on('pointerdown', () => c.press());
  }
  draw('up');
  return c;
}

// Lets the player move between buttons with the arrow keys and press the
// focused one with ENTER or SPACE, as well as clicking them.
export class ButtonGroup {
  constructor(scene, buttons, { columns = 1, start = 0 } = {}) {
    this.scene = scene;
    this.buttons = buttons.filter((b) => b.input);
    this.columns = columns;
    this.index = -1;
    this.buttons.forEach((b) => { b.group = this; });
    this.setFocus(this.buttons[Math.min(start, this.buttons.length - 1)]);

    const kb = scene.input.keyboard;
    this.handler = (event) => {
      if (!this.enabled) return;
      const k = event.code;
      if (k === 'ArrowDown' || k === 'KeyS') this.move(this.columns);
      else if (k === 'ArrowUp' || k === 'KeyW') this.move(-this.columns);
      else if (k === 'ArrowRight' || k === 'KeyD') this.move(1);
      else if (k === 'ArrowLeft' || k === 'KeyA') this.move(-1);
      else if (k === 'Enter' || k === 'Space') this.buttons[this.index]?.press();
    };
    this.enabled = true;
    kb.on('keydown', this.handler);
    scene.events.once('shutdown', () => this.destroy());
  }

  move(step) {
    const n = this.buttons.length;
    this.setFocus(this.buttons[(this.index + step + n) % n]);
  }

  setFocus(b) {
    const i = this.buttons.indexOf(b);
    if (i < 0 || i === this.index) return;
    this.buttons[this.index]?.blur();
    this.index = i;
    b.focus();
  }

  destroy() {
    this.enabled = false;
    this.scene.input.keyboard?.off('keydown', this.handler);
  }
}

// Floating "+150" style text that rises and fades.
export function popText(scene, x, y, str, color = '#ffffff', size = 22) {
  const t = text(scene, x, y, str, 'pop', { fontSize: `${size}px`, color })
    .setOrigin(0.5).setDepth(DEPTH.effects + 50).setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.Out' });
  scene.tweens.add({
    targets: t, y: y - 40, alpha: 0, delay: 450, duration: 550, onComplete: () => t.destroy(),
  });
  return t;
}

// Shuffle helper used for random picks.
export const pick = (arr) => Phaser.Utils.Array.GetRandom(arr);
