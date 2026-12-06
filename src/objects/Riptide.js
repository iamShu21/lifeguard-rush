import Phaser from 'phaser';
import { BEACH, EVENTS } from '../config.js';
import { DEPTH } from '../ui/ui.js';
import Marker from './Marker.js';

// A dangerous current in the swimming area. Stand on the sand in front of
// it and press SPACE to plant a warning flag. If time runs out, it drags
// the nearest swimmer out to sea.
//
// state: 'active' -> 'flagged' or 'raging' -> gone
export default class Riptide {
  constructor(scene, x, timeScale) {
    this.scene = scene;
    this.x = x;
    this.y = Phaser.Math.Between(BEACH.buoyLineY + 40, BEACH.shoreY - 40);
    this.flagSpot = new Phaser.Math.Vector2(x, BEACH.shoreY + 24);
    this.total = EVENTS.riptide.time * timeScale;
    this.timeLeft = this.total;
    this.state = 'active';

    this.pool = scene.add.ellipse(x, this.y, 110, 60, 0x0a3d5e, 0.35).setDepth(DEPTH.water + 2).setScale(0);
    this.swirl = scene.add.image(x, this.y, 'riptide').setDisplaySize(64, 64).setAlpha(0.55)
      .setDepth(DEPTH.water + 2);
    this.swirlScale = this.swirl.scaleX;
    this.swirl.setScale(0);
    scene.tweens.add({ targets: this.pool, scale: 1, duration: 700, ease: 'Sine.Out' });
    scene.tweens.add({ targets: this.swirl, scale: this.swirlScale, duration: 700, ease: 'Back.Out' });
    // A dotted line from the water to the spot on the sand where the flag goes.
    this.guide = scene.add.graphics().setDepth(DEPTH.ground + 5);
    this.guide.lineStyle(3, 0xffffff, 0.5);
    for (let yy = this.y + 30; yy < this.flagSpot.y - 8; yy += 12) this.guide.lineBetween(x, yy, x, yy + 6);
    this.spot = scene.add.ellipse(x, this.flagSpot.y + 6, 40, 14).setStrokeStyle(3, 0xffffff, 0.8).setDepth(DEPTH.ground + 5);
    scene.tweens.add({ targets: this.spot, scale: 1.2, alpha: 0.5, duration: 500, yoyo: true, repeat: -1 });

    this.marker = new Marker(scene);
    this.marker.show('flag');
  }

  get active() {
    return this.state === 'active';
  }

  tick(dt) {
    this.swirl.angle -= 160 * dt;
    if (this.state !== 'active') return null;
    this.timeLeft -= dt;
    // The timer bubble floats over the swirl, away from the people on the sand.
    this.marker.draw(this.x, this.y - 30, this.timeLeft / this.total);
    if (this.timeLeft <= 0) {
      this.state = 'raging';
      this.cleanupGuides();
      this.fade(EVENTS.riptide.catchTime * 1000);
      return 'expired';
    }
    return null;
  }

  plantFlag() {
    this.state = 'flagged';
    this.cleanupGuides();
    const flag = this.scene.add.image(this.flagSpot.x, this.flagSpot.y + 8, 'flag').setOrigin(0.3, 0.95)
      .setDisplaySize(34, 34).setDepth(DEPTH.world + this.flagSpot.y);
    const s = flag.scaleX;
    flag.setScale(s, 0);
    this.scene.tweens.add({ targets: flag, scaleY: s, duration: 250, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: flag, angle: 4, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.flag = flag;
    this.fade(2500, () => this.scene.tweens.add({ targets: flag, alpha: 0, delay: 2000, duration: 600, onComplete: () => flag.destroy() }));
  }

  cleanupGuides() {
    this.marker.hide();
    this.guide.destroy();
    this.spot.destroy();
  }

  fade(delay, then) {
    this.scene.tweens.add({
      targets: [this.swirl, this.pool], alpha: 0, scale: 0.4, delay, duration: 800,
      onComplete: () => { this.swirl.destroy(); this.pool.destroy(); this.marker.destroy(); this.state = 'gone'; then?.(); },
    });
  }
}
