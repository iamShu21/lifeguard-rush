import Phaser from 'phaser';
import { GAME_WIDTH, EVENTS } from '../config.js';
import { DEPTH } from '../ui/ui.js';
import Marker from './Marker.js';

// A seagull flies in, lands next to a sunbather and tries to steal their
// snack. Run into it (or blow the whistle) to scare it away.
//
// state: 'incoming' -> 'stealing' -> 'leaving'
export default class Seagull extends Phaser.GameObjects.Image {
  constructor(scene, target, timeScale) {
    const fromLeft = target.x > GAME_WIDTH / 2;
    super(scene, fromLeft ? -30 : GAME_WIDTH + 30, Phaser.Math.Between(40, 140), 'gull');
    scene.add.existing(this);
    this.setDisplaySize(36, 36).setFlipX(fromLeft).setDepth(DEPTH.effects - 5);
    this.baseScale = this.scaleX;

    this.target = target;
    target.gull = this;
    this.landAt = new Phaser.Math.Vector2(target.x + 26, target.y + 2);
    this.state = 'incoming';
    this.total = EVENTS.gull.time * timeScale;
    this.timeLeft = this.total;
    this.flap = 0;
    this.shadow = scene.add.image(this.x, this.landAt.y + 10, 'shadow').setDisplaySize(26, 9).setAlpha(0.6)
      .setDepth(DEPTH.world + this.landAt.y);
    this.marker = new Marker(scene);
  }

  get canBeShooed() {
    return this.state === 'incoming' || this.state === 'stealing';
  }

  // Runs every frame. Returns 'stole' on the frame the snack is taken.
  tick(dt) {
    this.flap += dt * 16;
    if (this.state === 'incoming') {
      const step = EVENTS.gull.flySpeed * dt;
      const d = Phaser.Math.Distance.Between(this.x, this.y, this.landAt.x, this.landAt.y);
      this.setScale(this.baseScale, this.baseScale * (0.75 + Math.abs(Math.sin(this.flap)) * 0.35));
      if (d <= step) {
        this.setPosition(this.landAt.x, this.landAt.y).setScale(this.baseScale);
        this.state = 'stealing';
        this.setDepth(DEPTH.world + this.y + 5);
        this.target.flashFace('face-scream', 999);
        this.marker.show(this.target.snack.texture.key);
      } else {
        const a = Phaser.Math.Angle.Between(this.x, this.y, this.landAt.x, this.landAt.y);
        this.x += Math.cos(a) * step;
        this.y += Math.sin(a) * step;
      }
      this.shadow.x = this.x;
    } else if (this.state === 'stealing') {
      this.timeLeft -= dt;
      this.y = this.landAt.y - Math.abs(Math.sin(this.flap * 0.5)) * 5;   // pecking hops
      this.marker.draw(this.landAt.x, this.landAt.y - 18, this.timeLeft / this.total);
      if (this.timeLeft <= 0) {
        this.flyAway(true);
        return 'stole';
      }
    } else if (this.state === 'leaving') {
      this.setScale(this.baseScale, this.baseScale * (0.75 + Math.abs(Math.sin(this.flap)) * 0.35));
      this.y -= 240 * dt;
      this.x += (this.flipX ? 1 : -1) * 150 * dt;
      this.shadow.setAlpha(Math.max(0, this.shadow.alpha - dt * 2));
      this.loot?.setPosition(this.x, this.y + 12);
      if (this.y < -50) this.destroy();
    }
    return null;
  }

  // stole: true if it got away with the snack.
  flyAway(stole = false) {
    if (this.state === 'leaving') return;
    const wasStealing = this.state === 'stealing';
    this.state = 'leaving';
    this.setFlipX(this.x < GAME_WIDTH / 2 ? false : true);
    this.setDepth(DEPTH.effects - 5);
    this.marker.hide();
    if (this.target.gull === this) this.target.gull = null;
    if (stole) {
      this.target.loseSnack();
      // Fly off holding the snack.
      this.loot = this.scene.add.image(this.x, this.y + 10, this.target.snack.texture.key)
        .setDisplaySize(16, 16).setDepth(this.depth);
    } else if (wasStealing || this.target.moodTimer > 100) {
      this.target.flashFace('face-relieved', 1.4);
    }
  }

  destroy(fromScene) {
    this.marker?.destroy();
    this.shadow?.destroy();
    this.loot?.destroy();
    super.destroy(fromScene);
  }
}
