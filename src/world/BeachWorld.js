import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, BEACH, COLORS, SUNBATHER_SPOTS, TOWER,
} from '../config.js';
import { DEPTH, pick } from '../ui/ui.js';

const W = GAME_WIDTH;
const H = GAME_HEIGHT;

// Builds the beach itself: water, waves, sand, props, and the little
// background life (boats, dolphins, crabs) that makes it feel alive.
// Used both behind the menus and in the game.
export default class BeachWorld {
  constructor(scene, { props = true, life = true } = {}) {
    this.scene = scene;
    this.player = null;          // set by the game so crabs can run away
    this.lifeTimers = { dolphin: 6, speedboat: 18, surfer: 10, crab: 4 };
    this.life = life;

    this.drawWater();
    this.drawSand();
    this.drawShore();
    this.drawBuoyLine();
    if (props) this.placeProps();
    this.addClouds();
    if (life) this.addBoat();

    // One shared particle emitter for splashes in the background.
    this.splash = scene.add.particles(0, 0, 'dot', {
      speed: { min: 30, max: 110 }, angle: { min: 200, max: 340 }, gravityY: 260,
      lifespan: 600, scale: { start: 0.7, end: 0 }, tint: 0xe8f9ff, emitting: false,
    }).setDepth(DEPTH.waterLife + 1);
  }

  // ------------------------------------------------------------- building

  drawWater() {
    const g = this.scene.add.graphics().setDepth(DEPTH.water);
    g.fillGradientStyle(COLORS.deepWater, COLORS.deepWater, COLORS.midWater, COLORS.midWater, 1)
      .fillRect(0, 0, W, BEACH.buoyLineY);
    g.fillGradientStyle(COLORS.midWater, COLORS.midWater, COLORS.shallowWater, COLORS.shallowWater, 1)
      .fillRect(0, BEACH.buoyLineY, W, BEACH.shoreY - BEACH.buoyLineY + 4);

    // Rows of waves sliding sideways at different speeds.
    this.waves = [];
    const rows = [[22, 0.14, 14], [52, 0.18, -10], [84, 0.2, 18], [140, 0.22, -14], [178, 0.24, 12], [212, 0.3, -18]];
    for (const [y, alpha, speed] of rows) {
      const t = this.scene.add.tileSprite(0, y, W, 16, 'waveline').setOrigin(0, 0.5)
        .setAlpha(alpha).setDepth(DEPTH.water + 1);
      t.tilePositionX = Math.random() * 256;
      this.waves.push({ t, speed });
    }

    // Sun glints twinkling on the water.
    for (let i = 0; i < 18; i++) {
      const s = this.scene.add.image(Phaser.Math.Between(10, W - 10), Phaser.Math.Between(8, BEACH.shoreY - 20), 'spark')
        .setDepth(DEPTH.water + 2).setAlpha(0).setScale(Phaser.Math.FloatBetween(0.5, 1));
      this.scene.tweens.add({
        targets: s, alpha: 0.9, duration: 500, yoyo: true, repeat: -1,
        delay: Phaser.Math.Between(0, 3000), repeatDelay: Phaser.Math.Between(1500, 4000),
      });
    }
  }

  drawSand() {
    const g = this.scene.add.graphics().setDepth(DEPTH.ground);
    g.fillStyle(COLORS.sand).fillRect(0, BEACH.shoreY, W, H - BEACH.shoreY);
    g.fillGradientStyle(COLORS.wetSand, COLORS.wetSand, COLORS.sand, COLORS.sand, 1)
      .fillRect(0, BEACH.shoreY, W, 40);

    // Gentle dunes and grain, placed the same way every time.
    const rnd = new Phaser.Math.RandomDataGenerator(['lifeguard-rush-sand']);
    for (let i = 0; i < 14; i++) {
      g.fillStyle(rnd.pick([COLORS.sandDark, COLORS.sandLight]), 0.35)
        .fillEllipse(rnd.between(0, W), rnd.between(BEACH.shoreY + 50, H), rnd.between(120, 260), rnd.between(20, 44));
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle(rnd.pick([COLORS.sandDark, COLORS.sandLight, 0xd9b26e]), rnd.realInRange(0.4, 0.9))
        .fillCircle(rnd.between(0, W), rnd.between(BEACH.shoreY + 6, H), rnd.realInRange(0.8, 2));
    }
  }

  drawShore() {
    // Two layers of foam that wash up and down the sand.
    this.foam = [];
    [[0.95, 2400, 6], [0.55, 3100, 10]].forEach(([alpha, duration, reach], i) => {
      const f = this.scene.add.tileSprite(0, BEACH.shoreY - 8, W, 20, 'foam').setOrigin(0, 0)
        .setAlpha(alpha).setDepth(DEPTH.ground + 2);
      f.tilePositionX = i * 90;
      this.scene.tweens.add({
        targets: f, y: BEACH.shoreY - 8 + reach, duration, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: i * 700,
      });
      this.foam.push(f);
    });
  }

  drawBuoyLine() {
    const g = this.scene.add.graphics().setDepth(DEPTH.water + 3);
    g.lineStyle(2, COLORS.rope, 0.7);
    for (let x = 0; x < W; x += 14) g.lineBetween(x, BEACH.buoyLineY, x + 8, BEACH.buoyLineY);
    for (let x = 18; x < W; x += 48) {
      const f = this.scene.add.image(x, BEACH.buoyLineY, 'float').setDepth(DEPTH.water + 4);
      this.scene.tweens.add({
        targets: f, y: BEACH.buoyLineY - 3, duration: 900, yoyo: true, repeat: -1, delay: x * 4, ease: 'Sine.InOut',
      });
    }
  }

  // Palm trees, umbrellas, rocks, shells and the lifeguard tower.
  placeProps() {
    const s = this.scene;
    const prop = (key, x, y, size, opts = {}) => {
      if (opts.shadow !== false) {
        s.add.image(x, y, 'shadow').setDisplaySize(size * 0.8, size * 0.22).setDepth(DEPTH.world + y - 1).setAlpha(0.8);
      }
      const img = s.add.image(x, y, key).setOrigin(0.5, 0.92).setDepth(DEPTH.world + y);
      img.setDisplaySize(size, size * (img.height / img.width));
      if (opts.flip) img.setFlipX(true);
      return img;
    };

    // Palm trees sway a little in the breeze.
    [[34, 300, 110], [928, 286, 120], [22, 538, 130], [940, 536, 120]].forEach(([x, y, size], i) => {
      const palm = prop('palm', x, y, size, { flip: i % 2 === 1 });
      s.tweens.add({ targets: palm, angle: i % 2 ? -3 : 3, duration: 2200 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });

    // Umbrellas beside some of the towels.
    [0, 2, 4, 7, 9].forEach((i) => {
      const [x, y] = SUNBATHER_SPOTS[i];
      prop('umbrella', x - 34, y - 2, 58, { flip: i % 2 === 0 });
    });

    prop('rock', 70, 252, 46);
    prop('rock', 884, 256, 40);
    prop('volleyball', 560, 510, 22);
    const rnd = new Phaser.Math.RandomDataGenerator(['shells']);
    for (let i = 0; i < 7; i++) {
      s.add.image(rnd.between(30, W - 30), rnd.between(BEACH.shoreY + 12, H - 10), 'shell')
        .setDisplaySize(16, 16).setAngle(rnd.between(0, 360)).setDepth(DEPTH.ground + 3).setAlpha(0.9);
    }

    prop('tower', TOWER.x, TOWER.y, 72);
  }

  // Soft shadows of clouds drifting over the beach.
  addClouds() {
    this.clouds = [0, 1, 2].map((i) => this.scene.add.image(i * 380, Phaser.Math.Between(60, 460), 'glow')
      .setTint(0x0a2030).setAlpha(0.08).setScale(Phaser.Math.FloatBetween(5, 7), Phaser.Math.FloatBetween(2.5, 3.5))
      .setDepth(DEPTH.effects - 10));
  }

  addBoat() {
    this.boat = this.scene.add.image(Phaser.Math.Between(100, W - 100), 52, 'sailboat')
      .setDisplaySize(54, 54).setDepth(DEPTH.waterLife);
  }

  // --------------------------------------------------------------- update

  update(dt) {
    for (const { t, speed } of this.waves) t.tilePositionX += speed * dt;
    this.foam.forEach((f, i) => { f.tilePositionX += (i ? -6 : 4) * dt; });
    for (const c of this.clouds) {
      c.x += 9 * dt;
      if (c.x > W + 220) { c.x = -220; c.y = Phaser.Math.Between(60, 460); }
    }
    if (!this.life) return;

    this.boat.x += 7 * dt;
    this.boat.y = 52 + Math.sin(this.scene.time.now / 900) * 2;
    if (this.boat.x > W + 40) this.boat.x = -40;

    for (const key of Object.keys(this.lifeTimers)) {
      this.lifeTimers[key] -= dt;
      if (this.lifeTimers[key] <= 0) this.spawnLife(key);
    }
  }

  spawnLife(kind) {
    const s = this.scene;
    if (kind === 'dolphin') {
      this.lifeTimers.dolphin = Phaser.Math.Between(9, 16);
      const x = Phaser.Math.Between(80, W - 80);
      const y = Phaser.Math.Between(70, 96);
      const dir = pick([-1, 1]);
      const d = s.add.image(x, y, 'dolphin').setDisplaySize(40, 40).setFlipX(dir > 0)
        .setDepth(DEPTH.waterLife).setAngle(dir * -30);
      this.splash.explode(8, x, y);
      s.tweens.add({ targets: d, x: x + dir * 90, duration: 900, ease: 'Linear' });
      s.tweens.add({
        targets: d, y: y - 34, duration: 450, yoyo: true, ease: 'Sine.Out',
        onComplete: () => { this.splash.explode(10, d.x, y); d.destroy(); },
      });
      s.tweens.add({ targets: d, angle: dir * 30, duration: 900 });
    } else if (kind === 'speedboat') {
      this.lifeTimers.speedboat = Phaser.Math.Between(22, 34);
      const dir = pick([-1, 1]);
      const y = Phaser.Math.Between(26, 40);
      const b = s.add.image(dir > 0 ? -40 : W + 40, y, 'speedboat').setDisplaySize(46, 46)
        .setFlipX(dir > 0).setDepth(DEPTH.waterLife);
      const wake = s.time.addEvent({ delay: 60, loop: true, callback: () => this.splash.explode(2, b.x - dir * 20, b.y + 8) });
      s.tweens.add({
        targets: b, x: dir > 0 ? W + 40 : -40, duration: 4200,
        onComplete: () => { wake.remove(); b.destroy(); },
      });
    } else if (kind === 'surfer') {
      this.lifeTimers.surfer = Phaser.Math.Between(16, 26);
      const dir = pick([-1, 1]);
      const y = Phaser.Math.Between(78, 100);
      const sf = s.add.image(dir > 0 ? -30 : W + 30, y, 'surfer').setDisplaySize(38, 38)
        .setFlipX(dir < 0).setDepth(DEPTH.waterLife);
      s.tweens.add({ targets: sf, y: y - 6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      s.tweens.add({ targets: sf, x: dir > 0 ? W + 30 : -30, duration: 9000, onComplete: () => sf.destroy() });
    } else if (kind === 'crab') {
      this.lifeTimers.crab = Phaser.Math.Between(8, 14);
      this.spawnCrab();
    }
  }

  // A crab scuttles sideways across the sand, and hurries if the
  // lifeguard gets close.
  spawnCrab() {
    const s = this.scene;
    const dir = pick([-1, 1]);
    const y = Phaser.Math.Between(BEACH.shoreY + 30, H - 20);
    const crab = s.add.image(dir > 0 ? -20 : W + 20, y, 'crab').setDisplaySize(26, 26).setDepth(DEPTH.world + y);
    let speed = 38;
    const ev = s.time.addEvent({
      delay: 16, loop: true,
      callback: () => {
        const p = this.player;
        if (p && Phaser.Math.Distance.Between(p.x, p.y, crab.x, crab.y) < 60) speed = 150;
        crab.x += dir * speed * 0.016;
        crab.y = y + Math.sin(crab.x * 0.3) * 1.5;
        crab.angle = Math.sin(crab.x * 0.5) * 8;
        if (crab.x < -30 || crab.x > W + 30) { ev.remove(); crab.destroy(); }
      },
    });
  }
}
