import Phaser from 'phaser';
import { METER } from '../config.js';
import { DEPTH, text } from './ui.js';

const W = 132;
const H = 16;

// A quick skill check: a needle swings back and forth along a bar, and the
// player presses the action button while it is inside the green zone.
// Used to revive rescued swimmers and to throw a rope to a sailor.
//
//   const m = new TimingMeter(scene, x, y, { zone: 0.22, label: 'Breathe!' });
//   m.update(dt);            // every frame, returns 'timeout' when out of time
//   m.press();               // returns true for a hit, false for a miss
//   m.destroy();
export default class TimingMeter {
  constructor(scene, x, y, { zone = 0.22, label = '', timeout = 2.2, speed = METER.speed } = {}) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.zone = zone;
    this.zoneStart = Phaser.Math.FloatBetween(0.25, 0.95 - zone);
    this.t = 0;
    this.speed = speed;
    this.timeLeft = timeout;
    this.g = scene.add.graphics().setDepth(DEPTH.marker + 5);
    this.label = text(scene, x, y - 22, label, 'hud', { fontSize: '17px' }).setOrigin(0.5).setDepth(DEPTH.marker + 5);
    this.label.setScale(0.4);
    scene.tweens.add({ targets: this.label, scale: 1, duration: 200, ease: 'Back.Out' });
    this.draw();
  }

  // 0..1 position of the needle along the bar (ping-pong).
  get needle() {
    const p = (this.t * this.speed) % 2;
    return p < 1 ? p : 2 - p;
  }

  get inZone() {
    const n = this.needle;
    return n >= this.zoneStart && n <= this.zoneStart + this.zone;
  }

  update(dt) {
    this.t += dt;
    this.timeLeft -= dt;
    this.draw();
    return this.timeLeft <= 0 ? 'timeout' : null;
  }

  press() {
    const hit = this.inZone;
    // Flash the bar green or red.
    this.flash = hit ? 0x2ec27e : 0xef3b3b;
    this.draw();
    return hit;
  }

  draw() {
    const { g } = this;
    const left = this.x - W / 2;
    const top = this.y - H / 2;
    g.clear();
    g.fillStyle(0x0a1f30, 0.75).fillRoundedRect(left - 5, top - 5, W + 10, H + 10, 10);
    g.fillStyle(this.flash ?? 0xffffff, 1).fillRoundedRect(left, top, W, H, 6);
    if (!this.flash) {
      g.fillStyle(0xffd23f, 1).fillRect(left + W * (this.zoneStart - 0.06), top, W * (this.zone + 0.12), H);
      g.fillStyle(0x2ec27e, 1).fillRect(left + W * this.zoneStart, top, W * this.zone, H);
    }
    const nx = left + W * this.needle;
    g.fillStyle(0x123047, 1).fillRect(nx - 2, top - 6, 4, H + 12);
    g.fillTriangle(nx - 6, top - 9, nx + 6, top - 9, nx, top - 2);
  }

  destroy() {
    this.g.destroy();
    this.scene.tweens.add({ targets: this.label, alpha: 0, y: this.label.y - 10, duration: 200, onComplete: () => this.label.destroy() });
  }
}
