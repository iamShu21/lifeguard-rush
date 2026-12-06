import Phaser from 'phaser';
import { BEACH, EVENTS } from '../config.js';
import { DEPTH } from '../ui/ui.js';
import Marker from './Marker.js';

// A lost kid wandering toward the water. Press SPACE next to them and
// they follow you. Walk them to their worried parent to reunite them.
//
// state: 'lost' -> 'following' -> 'home' (or 'gone' if time runs out)
export default class Kid extends Phaser.GameObjects.Container {
  constructor(scene, x, y, look, parent, timeScale) {
    super(scene, x, y);
    scene.add.existing(this);
    this.look = `kid-${look}`;
    this.shadow = scene.add.image(0, 13, 'shadow').setDisplaySize(26, 9);
    this.sprite = scene.add.image(0, 0, this.look).setDisplaySize(30, 30);
    this.tear = scene.add.image(14, -12, 'face-cry').setDisplaySize(16, 16);
    this.add([this.shadow, this.sprite, this.tear]);
    this.setDepth(DEPTH.world + y);

    this.parentPerson = parent;
    parent.setLostKid(this);
    this.state = 'lost';
    this.total = EVENTS.kid.time * timeScale;
    this.timeLeft = this.total;
    this.t = 0;
    this.target = new Phaser.Math.Vector2(x + Phaser.Math.Between(-120, 120), BEACH.shoreY + 16);
    this.marker = new Marker(scene);
    this.marker.show('face-cry');
    this.setScale(0);
    scene.tweens.add({ targets: this, scale: 1, duration: 300, ease: 'Back.Out' });
  }

  get texture() {
    return this.look;
  }

  get timeLeftRatio() {
    return this.timeLeft / this.total;
  }

  follow() {
    this.state = 'following';
    this.marker.hide();
    this.tear.setTexture('face-relieved').setDisplaySize(16, 16);
  }

  // Runs every frame. Returns 'expired' when time runs out while lost.
  tick(dt, player) {
    this.t += dt;
    if (this.state === 'lost') {
      // Wander slowly toward the water, sobbing.
      const d = Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y);
      if (d > 2) {
        const a = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
        this.x += Math.cos(a) * EVENTS.kid.wanderSpeed * dt;
        this.y += Math.sin(a) * EVENTS.kid.wanderSpeed * dt;
      }
      this.sprite.y = -Math.abs(Math.sin(this.t * 6)) * 2;
      this.timeLeft -= dt;
      this.marker.draw(this.x, this.y - 12, this.timeLeftRatio);
      if (this.timeLeft <= 0) return 'expired';
    } else if (this.state === 'following') {
      // Trot along behind the lifeguard.
      const behind = new Phaser.Math.Vector2(player.x - player.facing.x * 34, player.y - player.facing.y * 20 + 6);
      this.x = Phaser.Math.Linear(this.x, behind.x, Math.min(1, dt * 6));
      this.y = Phaser.Math.Linear(this.y, Math.max(BEACH.shoreY + 10, behind.y), Math.min(1, dt * 6));
      this.sprite.y = -Math.abs(Math.sin(this.t * 12)) * 4;
    }
    this.setDepth(DEPTH.world + this.y);
    return null;
  }

  // Run into the parent's arms, then both are happy.
  reunite(onDone) {
    this.state = 'home';
    const p = this.parentPerson;
    this.scene.tweens.add({
      targets: this, x: p.x + 18, y: p.y + 6, duration: 350, ease: 'Sine.Out',
      onComplete: () => {
        p.setLostKid(null);
        p.flashFace('face-love', 2.5);
        this.tear.setTexture('face-love').setDisplaySize(16, 16);
        onDone?.();
        this.scene.tweens.add({ targets: this, alpha: 0, delay: 1800, duration: 600, onComplete: () => this.destroy() });
      },
    });
  }

  // Another lifeguard took over: fade away.
  leave() {
    this.state = 'gone';
    this.marker.hide();
    this.parentPerson.setLostKid(null);
    this.parentPerson.flashFace('face-angry', 2);
    this.scene.tweens.add({ targets: this, alpha: 0, y: this.y + 20, duration: 600, onComplete: () => this.destroy() });
  }

  destroy(fromScene) {
    this.marker?.destroy();
    super.destroy(fromScene);
  }
}
