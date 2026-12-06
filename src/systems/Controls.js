import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { DEPTH, icon, text } from '../ui/ui.js';

// Reads the player's input from the keyboard and, on phones and tablets,
// from on-screen touch controls. The rest of the game only asks questions
// like "which way to move?" or "was the action button just pressed?".
export default class Controls {
  constructor(scene) {
    this.scene = scene;
    this.keys = scene.input.keyboard.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT',
      w: 'W', a: 'A', s: 'S', d: 'D',
      action: 'SPACE', dash: 'SHIFT', whistle: 'Q', pause: 'ESC', pause2: 'P',
    });
    this.touch = new TouchPad(scene);

    // Remember key presses as they happen, so a very quick tap still counts
    // even if the key is let go before the next frame (on slow devices).
    this.tapped = {};
    const names = ['action', 'dash', 'whistle', 'pause', 'pause2'];
    this.onKey = (event) => {
      for (const n of names) if (event.keyCode === this.keys[n].keyCode && !event.repeat) this.tapped[n] = true;
    };
    scene.input.keyboard.on('keydown', this.onKey);
    scene.events.once('shutdown', () => scene.input.keyboard?.off('keydown', this.onKey));
  }

  // True once for each press of the named key.
  took(name) {
    const was = !!this.tapped[name];
    this.tapped[name] = false;
    return was;
  }

  // Direction to move, as a vector of length 0 to 1.
  move() {
    const k = this.keys;
    const v = new Phaser.Math.Vector2(
      (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0),
      (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0),
    );
    if (v.lengthSq() > 0) return v.normalize();
    return this.touch.vec.clone();
  }

  actionPressed() {
    return this.took('action') || this.touch.consume('action');
  }

  dashPressed() {
    return this.took('dash') || this.touch.consume('dash');
  }

  whistlePressed() {
    return this.took('whistle') || this.touch.consume('whistle');
  }

  pausePressed() {
    const a = this.took('pause');
    const b = this.took('pause2');
    return a || b;
  }

  // Forget any presses that happened while a menu was open.
  clear() {
    Object.values(this.keys).forEach((k) => k.reset());
    this.tapped = {};
    this.touch.pressed = {};
  }

  setWhistleVisible(v) {
    this.touch.setWhistleVisible(v);
  }
}

// On-screen joystick (drag anywhere on the left side) and buttons on the
// right. Hidden until the first touch, so mouse and keyboard players never
// see them.
class TouchPad {
  constructor(scene) {
    this.scene = scene;
    this.vec = new Phaser.Math.Vector2();
    this.pressed = {};
    this.stick = null;
    this.whistleAllowed = true;
    this.active = false;
    scene.input.addPointer(2);

    this.base = scene.add.circle(0, 0, 52, 0xffffff, 0.16).setStrokeStyle(4, 0xffffff, 0.5)
      .setDepth(DEPTH.hud + 50).setVisible(false);
    this.knob = scene.add.circle(0, 0, 24, 0xffffff, 0.55).setDepth(DEPTH.hud + 51).setVisible(false);

    this.buttons = [
      this.makeButton('action', GAME_WIDTH - 82, GAME_HEIGHT - 92, 50, 'ringbuoy', 'HELP'),
      this.makeButton('dash', GAME_WIDTH - 190, GAME_HEIGHT - 62, 34, 'dash', 'DASH'),
      this.makeButton('whistle', GAME_WIDTH - 70, GAME_HEIGHT - 200, 32, 'gull', 'WHISTLE'),
    ];

    scene.input.on('pointerdown', (p, over) => {
      if (!p.wasTouch) return;
      this.show();
      if (over.length || this.stick || p.x > GAME_WIDTH * 0.6) return;
      this.stick = p;
      this.base.setPosition(p.x, p.y).setVisible(true);
      this.knob.setPosition(p.x, p.y).setVisible(true);
    });
    scene.input.on('pointermove', (p) => {
      if (p !== this.stick) return;
      const dx = p.x - this.base.x;
      const dy = p.y - this.base.y;
      const len = Math.min(52, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx);
      this.knob.setPosition(this.base.x + Math.cos(a) * len, this.base.y + Math.sin(a) * len);
      this.vec.set(Math.cos(a), Math.sin(a)).scale(len < 10 ? 0 : Math.min(1, len / 40));
    });
    const release = (p) => {
      if (p !== this.stick) return;
      this.stick = null;
      this.vec.set(0, 0);
      this.base.setVisible(false);
      this.knob.setVisible(false);
    };
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
  }

  makeButton(name, x, y, r, iconKey, label) {
    const c = this.scene.add.container(x, y).setDepth(DEPTH.hud + 50).setVisible(false);
    const ring = this.scene.add.circle(0, 0, r, 0xffffff, 0.3).setStrokeStyle(4, 0xffffff, 0.8);
    c.add([ring, icon(this.scene, 0, -4, iconKey, r * 0.9),
      text(this.scene, 0, r * 0.55, label, 'small', { fontSize: '12px', color: '#ffffff', stroke: '#123047', strokeThickness: 3 }).setOrigin(0.5)]);
    c.setSize(r * 2, r * 2).setInteractive();
    c.on('pointerdown', () => { this.pressed[name] = true; ring.setFillStyle(0xffffff, 0.6); });
    c.on('pointerup', () => ring.setFillStyle(0xffffff, 0.3));
    c.on('pointerout', () => ring.setFillStyle(0xffffff, 0.3));
    c.name = name;
    return c;
  }

  show() {
    if (this.active) return;
    this.active = true;
    this.buttons.forEach((b) => b.setVisible(b.name !== 'whistle' || this.whistleAllowed));
  }

  setWhistleVisible(v) {
    this.whistleAllowed = v;
    if (this.active) this.buttons[2].setVisible(v);
  }

  consume(name) {
    const was = !!this.pressed[name];
    this.pressed[name] = false;
    return was;
  }
}
