import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, BEACH, SPECIALS, TOWER,
} from '../config.js';
import { DEPTH, popText } from '../ui/ui.js';
import Marker from './Marker.js';

const dist = (a, b) => Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);

// Special events: one-off moments in the middle of a day that play
// differently from the usual problems. Each one has the same shape:
//
//   title, subtitle, icon   shown in the banner and the HUD
//   tick(dt)                runs every frame
//   helpOptions()           things the lifeguard can do right now:
//                           [{ x, y, prompt, act }]
//   status()                short text for the HUD, e.g. "2 / 4 found  0:09"
//   done                    true once the event is over
//   cleanup()               removes everything it made
export function createSpecial(scene, type) {
  const Make = { treasure: TreasureHunt, icecream: IceCreamTruck, shark: SharkAlert, boat: BoatInTrouble }[type];
  return new Make(scene);
}

const clock = (s) => `0:${String(Math.max(0, Math.ceil(s))).padStart(2, '0')}`;

// ---------------------------------------------------------------- treasure
// Sparkly spots appear on the sand. Dig them up before time runs out.
class TreasureHunt {
  constructor(scene) {
    this.scene = scene;
    this.title = 'TREASURE HUNT!';
    this.subtitle = 'Dig up the sparkly spots for bonus points';
    this.icon = 'gem';
    this.cfg = SPECIALS.treasure;
    this.timeLeft = this.cfg.time;
    this.done = false;
    this.found = 0;
    this.spots = [];

    const avoid = [...scene.sunbathers, { x: TOWER.x, y: TOWER.y }];
    for (let i = 0; i < this.cfg.spots; i++) {
      let x;
      let y;
      let tries = 0;
      do {
        x = Phaser.Math.Between(70, GAME_WIDTH - 70);
        y = Phaser.Math.Between(BEACH.shoreY + 50, GAME_HEIGHT - 80);
        tries += 1;
      } while (tries < 40 && [...avoid, ...this.spots].some((o) => dist(o, { x, y }) < 80));
      const mound = scene.add.ellipse(x, y + 8, 34, 12, 0xc9a465, 0.8).setDepth(DEPTH.ground + 3);
      const glint = scene.add.image(x, y - 4, 'sparkles').setDisplaySize(30, 30).setDepth(DEPTH.world + y);
      scene.tweens.add({ targets: glint, scale: glint.scale * 1.25, alpha: 0.6, duration: 450, yoyo: true, repeat: -1 });
      this.spots.push({ x, y, mound, glint, dug: false });
    }
  }

  tick(dt) {
    this.timeLeft -= dt;
    if (this.timeLeft <= 0 && !this.done) {
      this.done = true;
      popText(this.scene, GAME_WIDTH / 2, 120, `Treasure found: ${this.found} / ${this.spots.length}`, '#ffd23f', 26);
    }
  }

  helpOptions() {
    const key = this.scene.actionWord;
    return this.spots.filter((s) => !s.dug).map((s) => ({
      x: s.x, y: s.y, prompt: `${key}: dig for treasure`, act: () => this.dig(s),
    }));
  }

  dig(spot) {
    const { scene } = this;
    spot.dug = true;
    this.found += 1;
    scene.tweens.killTweensOf(spot.glint);
    spot.glint.destroy();
    scene.world.splash.explode(8, spot.x, spot.y + 6);
    const shovel = scene.add.image(spot.x + 16, spot.y - 10, 'shovel').setDisplaySize(30, 30).setDepth(DEPTH.effects);
    scene.tweens.add({ targets: shovel, angle: -50, duration: 120, yoyo: true, repeat: 1, onComplete: () => shovel.destroy() });

    const prize = Math.random() < 0.3 ? { key: 'gem', extra: 200, label: 'A gem!' }
      : Math.random() < 0.6 ? { key: 'coin', extra: 100, label: 'Gold coin!' }
        : { key: 'shell', extra: 50, label: 'Pretty shell!' };
    const item = scene.add.image(spot.x, spot.y, prize.key).setDisplaySize(34, 34).setDepth(DEPTH.effects);
    scene.tweens.add({ targets: item, y: spot.y - 46, duration: 420, ease: 'Back.Out' });
    scene.tweens.add({ targets: item, alpha: 0, delay: 900, duration: 300, onComplete: () => item.destroy() });
    scene.reward(spot.x, spot.y - 60, 1, prize.extra);
    popText(scene, spot.x, spot.y - 88, prize.label, '#ffffff', 17);

    if (this.found === this.spots.length) {
      this.done = true;
      scene.score += 300;
      popText(scene, GAME_WIDTH / 2, 120, 'ALL TREASURE FOUND!  +300', '#ffd23f', 30);
    }
  }

  status() {
    return `${this.found} / ${this.spots.length} found   ${clock(this.timeLeft)}`;
  }

  cleanup() {
    for (const s of this.spots) {
      this.scene.tweens.add({ targets: s.mound, alpha: 0, duration: 600, onComplete: () => s.mound.destroy() });
      if (!s.dug) {
        this.scene.tweens.killTweensOf(s.glint);
        s.glint.destroy();
      }
    }
  }
}

// --------------------------------------------------------------- ice cream
// A truck parks on the beach. Grab an ice cream and bring it to each
// sunbather who asks, one at a time.
class IceCreamTruck {
  constructor(scene) {
    this.scene = scene;
    this.title = 'ICE CREAM TRUCK!';
    this.subtitle = 'Bring an ice cream to everyone who asks';
    this.icon = 'truck';
    this.cfg = SPECIALS.icecream;
    this.done = false;
    this.served = 0;
    this.holding = false;

    this.spot = { x: GAME_WIDTH - 62, y: 410 };
    this.truck = scene.add.image(GAME_WIDTH + 80, this.spot.y, 'truck').setDisplaySize(84, 84)
      .setDepth(DEPTH.world + this.spot.y);
    scene.tweens.add({ targets: this.truck, x: this.spot.x, duration: 900, ease: 'Cubic.Out' });
    this.truckMarker = new Marker(scene);
    this.truckMarker.show('snack-icecream');
    this.cone = scene.add.image(0, 0, 'snack-icecream').setDisplaySize(26, 26).setVisible(false).setDepth(DEPTH.effects);

    const time = this.cfg.time * scene.timeScale;
    const people = Phaser.Utils.Array.Shuffle(scene.sunbathers.filter((s) => s.calm)).slice(0, this.cfg.orders);
    this.orders = people.map((person) => {
      person.order = true;
      person.setFace('face-yum');
      const marker = new Marker(scene);
      marker.show('snack-icecream');
      return { person, marker, timeLeft: time, total: time, state: 'waiting' };
    });
    if (!this.orders.length) this.done = true;
  }

  tick(dt) {
    const { scene } = this;
    this.truckMarker.draw(this.spot.x, this.spot.y - 30, null);
    if (this.holding) {
      const p = scene.player;
      this.cone.setVisible(true).setPosition(p.x + 18, p.y - 30 + Math.sin(scene.time.now * 0.01) * 2);
    }
    for (const o of this.orders) {
      if (o.state !== 'waiting') continue;
      o.timeLeft -= dt;
      o.marker.draw(o.person.x, o.person.y - 20, o.timeLeft / o.total);
      if (o.timeLeft <= 0) {
        this.finish(o);
        o.person.flashFace('face-angry', 2);
        scene.miss(o.person.x, o.person.y - 30, 4, 'No ice cream!');
      }
    }
    if (this.orders.every((o) => o.state !== 'waiting')) this.done = true;
  }

  finish(order) {
    order.state = 'done';
    order.marker.destroy();
    order.person.order = false;
    order.person.setFace(order.person.calmFace);
  }

  helpOptions() {
    const key = this.scene.actionWord;
    if (!this.holding) {
      return [{ x: this.spot.x - 20, y: this.spot.y + 10, prompt: `${key}: grab an ice cream`, act: () => this.grab() }];
    }
    return this.orders.filter((o) => o.state === 'waiting').map((o) => ({
      x: o.person.x, y: o.person.y, prompt: `${key}: hand over the ice cream`, act: () => this.serve(o),
    }));
  }

  grab() {
    this.holding = true;
    this.scene.tweens.add({ targets: this.truck, scaleY: this.truck.scaleY * 1.08, duration: 90, yoyo: true });
    popText(this.scene, this.spot.x, this.spot.y - 70, 'One cone!', '#ffffff', 17);
  }

  serve(order) {
    const { scene } = this;
    const q = order.timeLeft / order.total;
    this.holding = false;
    this.cone.setVisible(false);
    this.finish(order);
    this.served += 1;
    order.person.flashFace('face-yum', 2.5);
    scene.hearts.explode(6, order.person.x, order.person.y - 20);
    scene.reward(order.person.x, order.person.y - 40, q, this.cfg.points - 100);
  }

  status() {
    const waiting = this.orders.filter((o) => o.state === 'waiting');
    const left = waiting.length ? Math.min(...waiting.map((o) => o.timeLeft)) : 0;
    return `${this.served} / ${this.orders.length} served   ${clock(left)}`;
  }

  cleanup() {
    const { scene } = this;
    this.orders.forEach((o) => { if (o.state === 'waiting') this.finish(o); });
    this.truckMarker.destroy();
    this.cone.destroy();
    scene.tweens.add({ targets: this.truck, x: GAME_WIDTH + 100, duration: 1000, ease: 'Cubic.In', onComplete: () => this.truck.destroy() });
  }
}

// ------------------------------------------------------------------- shark
// A shark circles past the buoys. Send every swimmer to the sand before it
// comes in close.
class SharkAlert {
  constructor(scene) {
    this.scene = scene;
    this.title = 'SHARK ALERT!';
    this.subtitle = 'Get every swimmer out of the water';
    this.icon = 'shark';
    this.cfg = SPECIALS.shark;
    this.total = this.cfg.time * scene.timeScale;
    this.timeLeft = this.total;
    this.done = false;
    this.phase = 'circling';    // 'circling' -> 'charging' -> 'leaving'
    this.safe = [];

    this.shark = scene.add.image(-60, 96, 'shark').setDisplaySize(70, 70).setDepth(DEPTH.waterLife + 2);
    this.wake = scene.add.ellipse(-60, 108, 80, 18).setStrokeStyle(3, 0xffffff, 0.6).setDepth(DEPTH.waterLife + 1);
    this.dir = 1;
    this.shark.setFlipX(true);

    this.swimmers = scene.swimmers.filter((s) => s.state === 'swim' && !s.problem);
    this.swimmers.forEach((s) => {
      s.alert = true;
      s.marker.show('warning');
    });
    scene.cameras.main.flash(250, 255, 80, 80);
  }

  tick(dt) {
    const { scene } = this;
    const t = scene.time.now;
    if (this.phase === 'circling') {
      this.shark.x += this.dir * 150 * dt;
      if (this.shark.x > GAME_WIDTH - 60) { this.dir = -1; this.shark.setFlipX(false); }
      if (this.shark.x < 60 && this.dir < 0) { this.dir = 1; this.shark.setFlipX(true); }
      this.shark.y = 96 + Math.sin(t * 0.004) * 6;
      this.timeLeft -= dt;
      const left = this.timeLeft / this.total;
      for (const s of this.swimmers) if (s.alert) s.marker.draw(s.x, s.y - 14, left);
      if (this.swimmers.every((s) => !s.alert)) this.allClear();
      else if (this.timeLeft <= 0) this.charge();
    } else if (this.phase === 'leaving') {
      this.shark.x += this.dir * 220 * dt;
      if (this.shark.x < -80 || this.shark.x > GAME_WIDTH + 80) this.done = true;
    }
    this.wake.setPosition(this.shark.x, this.shark.y + 12);
  }

  helpOptions() {
    if (this.phase !== 'circling') return [];
    const key = this.scene.actionWord;
    return this.swimmers.filter((s) => s.alert).map((s) => ({
      x: s.x, y: s.y, prompt: `${key}: get out of the water!`, act: () => this.sendToShore(s, true),
    }));
  }

  sendToShore(s, helped) {
    const { scene } = this;
    s.alert = false;
    s.marker.hide();
    s.state = 'away';
    this.safe.push(s);
    scene.world.splash.explode(8, s.x, s.y);
    scene.tweens.add({
      targets: s, y: BEACH.shoreY + 6, duration: 700, ease: 'Sine.In',
      onComplete: () => scene.tweens.add({ targets: s, alpha: 0, duration: 300, onComplete: () => s.setVisible(false) }),
    });
    if (helped) {
      scene.reward(s.x, s.y - 30, this.timeLeft / this.total, this.cfg.points - 100);
      popText(scene, s.x, s.y - 58, 'Safe!', '#7ee0ff', 18);
    }
  }

  allClear() {
    this.scene.score += 200;
    popText(this.scene, GAME_WIDTH / 2, 120, 'EVERYONE IS SAFE!  +200', '#7ee0ff', 30);
    this.leave();
  }

  // Time is up: the shark rushes in and scares off anyone still swimming.
  charge() {
    const { scene } = this;
    this.phase = 'charging';
    const left = this.swimmers.filter((s) => s.alert);
    const target = left[0];
    scene.tweens.add({
      targets: this.shark, x: target.x, y: target.y, duration: 500, ease: 'Cubic.In',
      onComplete: () => {
        if (scene.state !== 'play') return;
        left.forEach((s) => {
          scene.miss(s.x, s.y - 30, this.cfg.penalty, 'Shark scare!');
          this.sendToShore(s, false);
        });
        if (scene.state === 'play') this.leave();
      },
    });
  }

  leave() {
    this.phase = 'leaving';
    this.dir = this.shark.x > GAME_WIDTH / 2 ? 1 : -1;
    this.shark.setFlipX(this.dir > 0);
    this.scene.tweens.add({ targets: this.shark, y: 70, duration: 600 });
  }

  status() {
    const n = this.swimmers.filter((s) => s.alert).length;
    return this.phase === 'circling' ? `${n} still swimming   ${clock(this.timeLeft)}` : 'All clear';
  }

  cleanup() {
    this.shark.destroy();
    this.wake.destroy();
    this.swimmers.forEach((s) => { if (s.alert) { s.alert = false; s.marker.hide(); } });
    // Swimmers head back into the water once the shark is gone.
    this.safe.forEach((s, i) => s.rest(1 + i * 0.5));
  }
}

// -------------------------------------------------------------------- boat
// A sailboat tips over past the buoys. Swim close, throw the rope with a
// well-timed press, then tow the sailor back to the sand.
class BoatInTrouble {
  constructor(scene) {
    this.scene = scene;
    this.title = 'BOAT IN TROUBLE!';
    this.subtitle = 'Swim out and throw the rope to the sailor';
    this.icon = 'sailboat';
    this.cfg = SPECIALS.boat;
    this.total = this.cfg.time * scene.timeScale;
    this.timeLeft = this.total;
    this.done = false;
    this.state = 'waiting';   // 'waiting' -> 'towing' -> done

    const x = Phaser.Math.Between(140, GAME_WIDTH - 140);
    this.boat = scene.add.image(x, 94, 'sailboat').setDisplaySize(62, 62).setAngle(150).setAlpha(0)
      .setDepth(DEPTH.waterLife + 2);
    scene.tweens.add({ targets: this.boat, alpha: 1, duration: 500 });
    this.sailor = scene.add.image(x + 34, 102, `swimmer-${Phaser.Math.Between(0, 9)}`).setDisplaySize(36, 36)
      .setDepth(DEPTH.world + 96);
    this.rope = scene.add.graphics().setDepth(DEPTH.world + 90);
    this.marker = new Marker(scene);
    this.marker.show('sos');
    this.splashT = 0;
  }

  tick(dt) {
    const { scene } = this;
    const t = scene.time.now;
    this.boat.y = 94 + Math.sin(t * 0.003) * 3;
    this.boat.angle = 150 + Math.sin(t * 0.002) * 5;
    this.rope.clear();

    if (this.state === 'waiting') {
      this.timeLeft -= dt;
      this.sailor.setAngle(Math.sin(t * 0.012) * 12);
      this.marker.draw(this.sailor.x, this.sailor.y - 14, this.timeLeft / this.total);
      this.splashT -= dt;
      if (this.splashT <= 0) { this.splashT = 0.4; scene.world.splash.explode(3, this.sailor.x, this.sailor.y + 8); }
      if (this.timeLeft <= 0) {
        this.state = 'lost';
        this.marker.hide();
        scene.miss(this.sailor.x, this.sailor.y + 30, this.cfg.penalty, 'Rescue boat needed!');
        scene.tweens.add({ targets: [this.sailor, this.boat], alpha: 0, duration: 800, onComplete: () => { this.done = true; } });
      }
    } else if (this.state === 'towing') {
      const p = scene.player;
      // The sailor holds the rope and is pulled along behind the lifeguard.
      const tx = p.x - 34;
      const ty = p.y - 30;
      this.sailor.x += (tx - this.sailor.x) * Math.min(1, dt * 4);
      this.sailor.y += (ty - this.sailor.y) * Math.min(1, dt * 4);
      this.sailor.setDepth(DEPTH.world + this.sailor.y);
      this.rope.lineStyle(3, 0xfff4dc, 1).lineBetween(p.x, p.y - 6, this.sailor.x, this.sailor.y + 4);
      if (!p.inWater && p.y > BEACH.shoreY + 18) this.saved();
    }
  }

  helpOptions() {
    if (this.state !== 'waiting' || !this.scene.player.inWater) return [];
    // The rope reaches further than a hand, so this counts from farther away.
    const p = this.scene.player;
    const d = dist(p, this.sailor);
    if (d > 110) return [];
    return [{
      x: p.x, y: p.y, prompt: `${this.scene.actionWord}: throw the rope`, act: () => this.throwRope(),
    }];
  }

  throwRope() {
    const { scene } = this;
    scene.startMeter('Throw the rope!', 0.2, (hit) => {
      if (this.state !== 'waiting') return;
      if (hit) {
        this.state = 'towing';
        this.marker.hide();
        scene.world.splash.explode(12, this.sailor.x, this.sailor.y);
        popText(scene, this.sailor.x, this.sailor.y - 30, 'Got it! Tow them in!', '#7ee0ff', 18);
      } else {
        popText(scene, scene.player.x, scene.player.y - 50, 'Missed! Try again', '#ffb4b4', 18);
      }
    });
  }

  saved() {
    const { scene } = this;
    this.state = 'saved';
    scene.hearts.explode(10, this.sailor.x, this.sailor.y);
    scene.reward(this.sailor.x, this.sailor.y - 30, this.timeLeft / this.total, this.cfg.points - 100);
    popText(scene, this.sailor.x, this.sailor.y - 60, 'Sailor saved!', '#7ee0ff', 22);
    scene.tweens.add({ targets: [this.sailor, this.boat], alpha: 0, duration: 700, onComplete: () => { this.done = true; } });
  }

  status() {
    if (this.state === 'towing') return 'Tow the sailor to the sand';
    if (this.state === 'saved') return 'Sailor saved!';
    if (this.state === 'lost') return 'The rescue boat is on its way';
    return `Save the sailor   ${clock(this.timeLeft)}`;
  }

  cleanup() {
    this.marker.destroy();
    this.rope.destroy();
    this.sailor.destroy();
    this.boat.destroy();
  }
}

