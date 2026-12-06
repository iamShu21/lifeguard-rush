import Phaser from 'phaser';
import { PLAYER, BEACH } from '../config.js';
import { DEPTH } from '../ui/ui.js';

const SIZE = 46;

// The lifeguard the player controls.
// It is an Arcade Physics sprite, so Phaser handles movement and keeps it
// on screen. Each frame we set its velocity from the controls, swap the
// picture between running and swimming, and add little touches: a shadow,
// a red ring so it stands out, footprints and splashes.
export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, controls) {
    super(scene, x, y, 'lifeguard-run');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.controls = controls;
    this.setDisplaySize(SIZE, SIZE).setCollideWorldBounds(true);
    this.body.setSize(this.width * 0.5, this.width * 0.4).setOffset(this.width * 0.25, this.width * 0.55);
    this.baseScale = this.scaleX;

    this.shadow = scene.add.image(x, y, 'shadow').setDisplaySize(36, 12);
    this.ringOuter = scene.add.ellipse(x, y, 48, 19).setStrokeStyle(6, 0xffffff, 0.8);
    this.ring = scene.add.ellipse(x, y, 48, 19).setStrokeStyle(3, 0xff5a36, 1);
    this.buoy = scene.add.image(x, y, 'ringbuoy').setDisplaySize(18, 18).setVisible(false);

    this.facing = new Phaser.Math.Vector2(-1, 0);
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.trailTimer = 0;
    this.stepTimer = 0;
    this.wasInWater = false;
    this.frozen = false;
    // Upgrades can change these.
    this.sandSpeed = PLAYER.sandSpeed;
    this.waterSpeed = PLAYER.waterSpeed;
    this.dashCooldownTime = PLAYER.dashCooldown;
    this.onSplash = null;      // the scene sets this to make a splash effect
    this.onDash = null;
  }

  // True when the lifeguard is in the water (above the shoreline).
  get inWater() {
    return this.y < BEACH.shoreY;
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  // Called every frame by the scene. dt is in seconds.
  update(dt) {
    this.dashCooldown -= dt;
    const dir = this.frozen ? new Phaser.Math.Vector2() : this.controls.move();
    const moving = dir.lengthSq() > 0.01;
    if (moving) this.facing.copy(dir).normalize();

    if (!this.frozen && this.controls.dashPressed() && this.dashReady) {
      this.dashTimer = PLAYER.dashTime;
      this.dashCooldown = this.dashCooldownTime;
      this.onDash?.();
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const speed = PLAYER.dashSpeed * (this.inWater ? 0.6 : 1);
      this.setVelocity(this.facing.x * speed, this.facing.y * speed);
      this.leaveTrail(dt);
    } else {
      const speed = this.inWater ? this.waterSpeed : this.sandSpeed;
      this.setVelocity(dir.x * speed, dir.y * speed);
    }

    // Running or swimming picture, facing the way we move.
    const water = this.inWater;
    if (water !== this.wasInWater) {
      this.setTexture(water ? 'lifeguard-swim' : 'lifeguard-run');
      this.setDisplaySize(SIZE + (water ? 6 : 0), SIZE + (water ? 6 : 0));
      this.baseScale = this.scaleX;
      this.onSplash?.(this.x, BEACH.shoreY);
      this.wasInWater = water;
    }
    if (Math.abs(this.facing.x) > 0.1) this.setFlipX(this.facing.x > 0);

    // A little bounce while running, a gentle bob while swimming.
    const t = this.scene.time.now;
    if (moving && !water) {
      this.setScale(this.baseScale, this.baseScale * (1 + Math.abs(Math.sin(t * 0.02)) * 0.08));
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) { this.stepTimer = 0.14; this.footprint(); }
    } else {
      this.setScale(this.baseScale, this.baseScale * (water ? 1 + Math.sin(t * 0.008) * 0.04 : 1));
    }

    this.setDepth(DEPTH.world + this.y + 1);
    this.shadow.setPosition(this.x, this.y + 18).setVisible(!water).setDepth(DEPTH.world + this.y - 2);
    this.ringOuter.setPosition(this.x, this.y + 18).setDepth(DEPTH.world + this.y - 1);
    this.ring.setPosition(this.x, this.y + 18).setDepth(DEPTH.world + this.y - 1);
    this.buoy.setVisible(water).setPosition(this.x + (this.flipX ? -20 : 20), this.y + 10 + Math.sin(t * 0.006) * 2)
      .setDepth(DEPTH.world + this.y + 2);
  }

  footprint() {
    const f = this.scene.add.image(this.x + Phaser.Math.Between(-4, 4), this.y + 18, 'footprint')
      .setDepth(DEPTH.ground + 4).setAngle(Phaser.Math.RadToDeg(Math.atan2(this.facing.y, this.facing.x)) + 90);
    this.scene.tweens.add({ targets: f, alpha: 0, delay: 1200, duration: 1500, onComplete: () => f.destroy() });
  }

  // Fading copies of the lifeguard left behind during a dash.
  leaveTrail(dt) {
    this.trailTimer -= dt;
    if (this.trailTimer > 0) return;
    this.trailTimer = 0.03;
    const ghost = this.scene.add.image(this.x, this.y, this.texture.key)
      .setScale(this.scaleX, this.scaleY).setFlipX(this.flipX).setAlpha(0.45).setTint(0xffd2c4)
      .setDepth(this.depth - 1);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 240, onComplete: () => ghost.destroy() });
  }
}
