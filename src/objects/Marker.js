import { DEPTH } from '../ui/ui.js';

const ICON = 24;

// The speech-bubble countdown shown above anything that needs help.
// The colored ring empties as time runs out: green, then yellow, then red.
// The icon inside shows what the lifeguard needs to do or bring.
export default class Marker {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(DEPTH.marker);
    this.icon = scene.add.image(0, 0, 'lotion').setDepth(DEPTH.marker + 1).setVisible(false);
    this.visible = false;
    this.pop = 1;
  }

  show(iconKey) {
    this.icon.setTexture(iconKey).setVisible(true);
    this.visible = true;
    this.pop = 0;
    this.scene.tweens.add({ targets: this, pop: 1, duration: 260, ease: 'Back.Out' });
  }

  hide() {
    this.visible = false;
    this.g.clear();
    this.icon.setVisible(false);
  }

  // x, y: the point the bubble's tail touches. left: 1 = full time, 0 = none.
  // Pass left = null for a bubble without a countdown.
  draw(x, y, left) {
    if (!this.visible) return;
    const t = this.scene.time.now;
    const danger = left !== null && left < 0.3;
    const pulse = danger ? 1 + Math.sin(t * 0.025) * 0.1 : 1;
    const r = 19 * pulse * this.pop;
    const cy = y - 26;

    this.g.clear();
    if (r <= 0.5) return;
    // Shadow, bubble and tail.
    this.g.fillStyle(0x000000, 0.2).fillCircle(x + 2, cy + 3, r + 4);
    this.g.fillStyle(0xffffff, 1).fillCircle(x, cy, r + 4);
    this.g.fillTriangle(x - 6, cy + r, x + 6, cy + r, x, cy + r + 10);
    if (left !== null) {
      const color = left > 0.6 ? 0x2ec27e : left > 0.3 ? 0xffb627 : 0xef3b3b;
      this.g.lineStyle(5, 0xe3e9ee, 1).strokeCircle(x, cy, r);
      this.g.lineStyle(5, color, 1).beginPath()
        .arc(x, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left), false)
        .strokePath();
    } else {
      this.g.lineStyle(3, 0x123047, 0.5).strokeCircle(x, cy, r + 3);
    }
    const shake = danger ? Math.sin(t * 0.06) * 1.5 : 0;
    const s = (ICON / this.icon.width) * this.pop;
    this.icon.setPosition(x + shake, cy).setScale(s);
  }

  destroy() {
    this.g.destroy();
    this.icon.destroy();
  }
}
