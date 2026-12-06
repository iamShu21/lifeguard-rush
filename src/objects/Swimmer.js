import Phaser from 'phaser';
import { BEACH, EVENTS } from '../config.js';
import { DEPTH } from '../ui/ui.js';
import Marker from './Marker.js';

// A swimmer enjoying the water. Sometimes the current pulls them out past
// the buoys and they need rescuing.
//
// state: 'swim' -> 'drift' -> 'carried' -> 'away' (resting) -> 'swim'
export default class Swimmer extends Phaser.GameObjects.Container {
  constructor(scene, x, y, look) {
    super(scene, x, y);
    scene.add.existing(this);
    this.home = new Phaser.Math.Vector2(x, y);
    this.sprite = scene.add.image(0, 0, `swimmer-${look}`).setDisplaySize(40, 40);
    this.ripple = scene.add.ellipse(0, 10, 46, 16).setStrokeStyle(2, 0xffffff, 0.6);
    this.add([this.ripple, this.sprite]);
    this.setDepth(DEPTH.world + y);

    this.state = 'swim';
    this.problem = null;
    this.t = Math.random() * 10;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.sprite.setFlipX(this.dir > 0);
    this.marker = new Marker(scene);
    this.splashTimer = 0;
  }

  get inTrouble() {
    return this.problem !== null;
  }

  // Free for a new problem (alert: being warned about a shark).
  get calm() {
    return this.state === 'swim' && !this.problem && !this.alert;
  }

  get texture() {
    return this.sprite.texture.key;
  }

  // fast: caught in a riptide, drifts quicker with less time.
  startDrift(timeScale, fast = false) {
    const time = EVENTS.drift.time * timeScale * (fast ? 0.7 : 1);
    this.problem = { type: 'drift', timeLeft: time, total: time, fast };
    this.state = 'drift';
    this.marker.show('sos');
  }

  // Picked up by the lifeguard.
  carry() {
    this.state = 'carried';
    this.marker.hide();
    this.ripple.setVisible(false);
  }

  // Leaves the water for a rest, then comes back to swim.
  rest(seconds) {
    this.problem = null;
    this.state = 'away';
    this.marker.hide();
    this.setVisible(false);
    this.scene.time.delayedCall(seconds * 1000, () => {
      this.setPosition(this.home.x, this.home.y).setVisible(true).setAlpha(0).setAngle(0);
      this.ripple.setVisible(true);
      this.scene.tweens.add({ targets: this, alpha: 1, duration: 600 });
      this.state = 'swim';
    });
  }

  tick(dt) {
    this.t += dt;
    if (this.state === 'swim') {
      // Paddle back and forth around home, bobbing on the waves.
      this.x += this.dir * 10 * dt;
      if (Math.abs(this.x - this.home.x) > 34) { this.dir *= -1; this.sprite.setFlipX(this.dir > 0); }
      this.y = this.home.y + Math.sin(this.t * 2.5) * 3;
      this.setAngle(Math.sin(this.t * 2) * 4);
    } else if (this.state === 'drift') {
      const speed = EVENTS.drift.driftSpeed * (this.problem.fast ? 2.2 : 1);
      this.y = Math.max(BEACH.driftLimitY, this.y - speed * dt);
      this.setAngle(Math.sin(this.t * 9) * 10);
      this.splashTimer -= dt;
      if (this.splashTimer <= 0) {
        this.splashTimer = 0.35;
        this.scene.world?.splash.explode(4, this.x + Phaser.Math.Between(-12, 12), this.y + 6);
      }
    }
    this.ripple.setScale(1 + Math.sin(this.t * 3) * 0.08);
    this.setDepth(DEPTH.world + this.y);

    if (this.state !== 'drift') return null;
    this.problem.timeLeft -= dt;
    this.marker.draw(this.x, this.y - 14, this.problem.timeLeft / this.problem.total);
    return this.problem.timeLeft <= 0 ? 'expired' : null;
  }
}
