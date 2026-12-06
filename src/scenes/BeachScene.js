import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, BEACH, DAYS, EVENTS, COMBO, METER, PERKS, SUNBATHER_SPOTS, SWIMMER_SPOTS, TOWER,
} from '../config.js';
import BeachWorld from '../world/BeachWorld.js';
import Player from '../objects/Player.js';
import Sunbather from '../objects/Sunbather.js';
import Swimmer from '../objects/Swimmer.js';
import Seagull from '../objects/Seagull.js';
import Kid from '../objects/Kid.js';
import Riptide from '../objects/Riptide.js';
import { createSpecial } from '../objects/Specials.js';
import Controls from '../systems/Controls.js';
import { Save } from '../systems/Save.js';
import { Sound } from '../systems/Sound.js';
import Hud from '../ui/Hud.js';
import { DEPTH, popText, pick, text } from '../ui/ui.js';
import { showIntro, showResults, showGameOver, showPerkPick } from '../ui/DayScreens.js';
import TimingMeter from '../ui/TimingMeter.js';

// Slide between [start, end] as the day goes on (t: 0 to 1).
const ramp = ([start, end], t) => Phaser.Math.Linear(start, end, t);
const dist = (a, b) => Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);

// One summer day at the beach: the main gameplay scene.
// Started with { day: 0..4 }. The running total score for the summer is
// kept in the game registry under 'run'.
export default class BeachScene extends Phaser.Scene {
  constructor() {
    super('Beach');
  }

  init(data) {
    this.dayIndex = data.day ?? 0;
    this.day = DAYS[this.dayIndex];
  }

  create() {
    const day = this.day;
    this.run = this.registry.get('run') ?? { total: 0, startDay: this.dayIndex };
    this.run.perks ??= [];
    this.registry.set('run', this.run);
    this.startTotal = this.run.total;

    // Upgrades picked on earlier days.
    const has = (id) => this.run.perks.includes(id);
    this.timeScale = day.timeScale * (has('clock') ? 1.2 : 1);
    this.whistleTotal = EVENTS.whistleCooldown * (has('megaphone') ? 0.5 : 1);
    this.comboWindow = COMBO.window + (has('handshake') ? 2 : 0);
    this.fixFun = EVENTS.fixFun * (has('sunglasses') ? 2 : 1);
    this.speedBonus = EVENTS.speedBonus * (has('clover') ? 2 : 1);
    this.meterZone = has('clover') ? 1.4 : 1;
    this.tapsNeeded = has('muscle') ? Math.ceil(EVENTS.drift.taps / 2) : EVENTS.drift.taps;
    this.cameras.main.fadeIn(400, 10, 31, 48);

    this.world = new BeachWorld(this);
    this.controls = new Controls(this);

    // Game state for this day.
    this.state = 'intro';            // 'intro' -> 'play' -> 'end'
    this.fun = 70;
    this.score = 0;
    this.timeLeft = day.length;
    this.spawnTimer = 1.2;
    this.gullTimer = day.gulls ? 6 : Infinity;
    this.kidTimer = day.kids ? 7 : Infinity;
    this.ripTimer = day.riptides ? 6 : Infinity;
    this.whistleCooldown = 0;
    this.taps = 0;
    this.tapTarget = null;
    this.carrying = null;            // swimmer being carried back to shore
    this.follower = null;            // lost kid holding the lifeguard's hand
    this.combo = 0;
    this.comboTimer = 0;
    this.rushHour = false;
    this.stats = { fixed: 0, missed: 0, bestCombo: 0 };
    this.specials = (day.specials ?? []).map((sp) => ({ ...sp }));
    this.special = null;             // the special event happening now
    this.meter = null;               // timing meter on screen, if any

    // The beachgoers.
    this.sunbathers = SUNBATHER_SPOTS.map(([x, y]) => new Sunbather(this, x, y));
    const looks = Phaser.Utils.Array.Shuffle([...Array(10).keys()]);
    this.swimmers = SWIMMER_SPOTS.map(([x, y], i) => new Swimmer(this, x, y, looks[i]));
    this.gulls = [];
    this.kids = [];
    this.riptides = [];

    this.player = new Player(this, TOWER.x, TOWER.y + 52, this.controls);
    this.player.onSplash = (x, y) => { this.world.splash.explode(16, x, y); Sound.play(this, 'splash'); };
    this.player.onDash = () => Sound.play(this, 'dash', { volume: 0.6 });
    this.world.player = this.player;
    if (has('shoes')) this.player.sandSpeed *= 1.2;
    if (has('goggles')) this.player.waterSpeed *= 1.4;
    if (has('coffee')) this.player.dashCooldownTime *= 0.5;

    // Effects.
    this.burst = this.add.particles(0, 0, 'spark', {
      speed: { min: 90, max: 260 }, lifespan: 650, scale: { start: 1.3, end: 0 }, rotate: { min: 0, max: 360 },
      tint: [0xffd23f, 0xffffff, 0xff8fab, 0x7ee0ff], emitting: false,
    }).setDepth(DEPTH.effects);
    this.hearts = this.add.particles(0, 0, 'heart', {
      speedY: { min: -70, max: -30 }, speedX: { min: -35, max: 35 }, lifespan: 1100,
      scale: { start: 0.2, end: 0.06 }, alpha: { start: 1, end: 0 }, emitting: false,
    }).setDepth(DEPTH.effects);
    this.heatFx = this.add.particles(0, 0, 'dot', {
      speedY: { min: -45, max: -20 }, speedX: { min: -8, max: 8 }, lifespan: 700,
      scale: { start: 0.7, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: [0xff7a3d, 0xffb627], emitting: false,
    }).setDepth(DEPTH.effects);

    // Warm light that turns orange toward sunset, and a frame for Rush Hour.
    this.light = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xff7b39, 0).setOrigin(0, 0).setDepth(DEPTH.effects - 20);
    this.rushFrame = this.add.graphics().setDepth(DEPTH.hud - 1);

    this.hud = new Hud(this, {
      dayIndex: this.dayIndex, dayLength: day.length, rush: day.rush, whistle: !!day.gulls,
      onPause: () => this.openPause(),
    });
    this.hud.setPerks(this.run.perks.map((id) => PERKS.find((p) => p.id === id)).filter(Boolean));
    this.controls.setWhistleVisible(!!day.gulls);
    this.hud.update(this.hudState(), 1);

    Sound.loop(this, 'music');
    Sound.loop(this, 'waves', 0.6);

    // Pause automatically if the player switches to another window or tab.
    const onBlur = () => { if (this.state === 'play') this.openPause(); };
    this.game.events.on('blur', onBlur);
    this.events.once('shutdown', () => this.game.events.off('blur', onBlur));
    this.events.on('resume', () => this.controls.clear());

    showIntro(this, () => this.countdown());
  }

  // 3, 2, 1, GO!
  countdown() {
    const steps = ['3', '2', '1', 'GO!'];
    steps.forEach((label, i) => {
      this.time.delayedCall(i * 650, () => {
        const t = text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, label, 'logo', { fontSize: label === 'GO!' ? '110px' : '96px' })
          .setOrigin(0.5).setDepth(DEPTH.overlay).setScale(0.3);
        Sound.play(this, label === 'GO!' ? 'go' : 'countdown');
        this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
        this.tweens.add({ targets: t, alpha: 0, scale: 1.4, delay: 420, duration: 220, onComplete: () => t.destroy() });
        if (label === 'GO!') {
          this.state = 'play';
          this.controls.clear();
        }
      });
    });
  }

  update(time, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05); // avoid huge jumps after a lag spike
    this.world.update(dt);
    if (this.state !== 'play') return;
    if (this.controls.pausePressed()) { this.openPause(); return; }

    this.player.update(dt);
    this.updateClock(dt);
    this.updateSpawning(dt);
    this.updatePeople(dt);
    this.updateGulls(dt);
    this.updateKids(dt);
    this.updateRiptides(dt);
    this.updateSpecials(dt);
    if (this.state !== 'play') return;   // the day may have just ended
    this.updateHelping(dt);
    this.updateCombo(dt);
    this.updateLight();
    this.hud.update(this.hudState(), dt);
  }

  hudState() {
    return {
      fun: this.fun, score: this.score, dayProgress: this.dayProgress,
      combo: this.combo, comboLeft: this.comboTimer, comboWindow: this.comboWindow,
      dashLeft: this.player.dashCooldown, whistleLeft: this.whistleCooldown,
      dashTotal: this.player.dashCooldownTime, whistleTotal: this.whistleTotal,
    };
  }

  // How far through the day we are: 0 at sunrise, 1 at sunset.
  get dayProgress() {
    return 1 - this.timeLeft / this.day.length;
  }

  get actionWord() {
    return this.controls.touch.active ? 'HELP' : 'SPACE';
  }

  openPause() {
    if (this.state !== 'play') return;
    this.player.setVelocity(0, 0);
    this.scene.launch('Pause', { day: this.dayIndex });
    this.scene.pause();
  }

  // ---------------------------------------------------------------- clock

  updateClock(dt) {
    this.timeLeft -= dt;
    if (!this.rushHour && this.timeLeft <= this.day.rush) this.startRushHour();
    if (this.timeLeft <= 0) this.endDay(true);
  }

  startRushHour() {
    this.rushHour = true;
    this.cameras.main.flash(300, 255, 210, 90);
    Sound.play(this, 'rush');
    this.banner('RUSH HOUR!', 'Double points until sunset', '#ffd23f');
  }

  // A big title in the middle of the screen with a line under it.
  banner(title, subtitle, color) {
    const banner = text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, title, 'logo', { fontSize: '72px', color })
      .setOrigin(0.5).setDepth(DEPTH.overlay).setScale(0.2);
    const sub = text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, subtitle, 'hud', { fontSize: '26px' })
      .setOrigin(0.5).setDepth(DEPTH.overlay).setAlpha(0);
    this.tweens.add({ targets: banner, scale: 1, duration: 380, ease: 'Back.Out' });
    this.tweens.add({ targets: sub, alpha: 1, delay: 200, duration: 300 });
    this.tweens.add({
      targets: [banner, sub], alpha: 0, delay: 1700, duration: 400,
      onComplete: () => { banner.destroy(); sub.destroy(); },
    });
  }

  updateLight() {
    const t = this.dayProgress;
    this.light.fillAlpha = Math.max(0, t - 0.55) * 0.42;
    this.rushFrame.clear();
    if (this.rushHour) {
      const a = 0.35 + Math.sin(this.time.now * 0.008) * 0.2;
      this.rushFrame.lineStyle(10, 0xff5a36, a).strokeRect(5, 5, GAME_WIDTH - 10, GAME_HEIGHT - 10);
    }
  }

  // ------------------------------------------------------------- spawning

  updateSpawning(dt) {
    const t = this.dayProgress;
    const rush = this.rushHour;

    // Sunburn and drifting swimmers.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = ramp(this.day.spawn, t) * (rush ? 0.75 : 1);
      const active = this.sunbathers.filter((p) => p.inTrouble).length
        + this.swimmers.filter((p) => p.inTrouble).length;
      if (active < Math.round(ramp(this.day.maxActive, t)) + (rush ? 1 : 0)) {
        const sun = this.sunbathers.filter((p) => p.calm);
        const swim = this.swimmers.filter((p) => p.calm);
        const wantSwim = (Math.random() < 0.42 && swim.length) || !sun.length;
        if (wantSwim && swim.length) pick(swim).startDrift(this.timeScale);
        else if (sun.length) pick(sun).startSunburn(this.timeScale);
      }
    }

    // Seagulls.
    this.gullTimer -= dt;
    if (this.gullTimer <= 0) {
      this.gullTimer = ramp(this.day.gulls, t) * (rush ? 0.7 : 1);
      const targets = this.sunbathers.filter((p) => p.calm && p.hasSnack);
      if (targets.length) {
        this.gulls.push(new Seagull(this, pick(targets), this.timeScale));
        Sound.play(this, 'gull', { volume: 0.7 });
      }
    }

    // Lost kids, one at a time.
    this.kidTimer -= dt;
    if (this.kidTimer <= 0) {
      this.kidTimer = ramp(this.day.kids, t);
      const parents = this.sunbathers.filter((p) => p.calm);
      if (!this.kids.some((k) => k.state === 'lost' || k.state === 'following') && parents.length) {
        const parent = pick(parents);
        let x;
        do { x = Phaser.Math.Between(80, GAME_WIDTH - 80); } while (Math.abs(x - parent.x) < 220);
        const y = Phaser.Math.Between(BEACH.shoreY + 70, GAME_HEIGHT - 70);
        this.kids.push(new Kid(this, x, y, Phaser.Math.Between(0, 4), parent, this.timeScale));
      }
    }

    // Riptides.
    this.ripTimer -= dt;
    if (this.ripTimer <= 0) {
      this.ripTimer = ramp(this.day.riptides, t);
      const live = this.riptides.filter((r) => r.active);
      if (live.length < 2) {
        let x;
        let tries = 0;
        do { x = Phaser.Math.Between(90, GAME_WIDTH - 90); tries += 1; } while (live.some((r) => Math.abs(r.x - x) < 200) && tries < 20);
        this.riptides.push(new Riptide(this, x, this.timeScale));
      }
    }
  }

  // --------------------------------------------------------------- people

  updatePeople(dt) {
    for (const p of this.sunbathers) {
      if (p.tick(dt) === 'expired') {
        p.clearProblem();
        p.flashFace('face-angry', 2);
        this.miss(p.x, p.y - 30, EVENTS.sunburn.penalty, 'Ouch! Sunburn');
      }
    }
    for (const s of this.swimmers) {
      if (s.tick(dt) === 'expired') {
        this.miss(s.x, s.y - 30, EVENTS.drift.penalty, 'Rescue boat needed!');
        s.rest(4);
      }
    }
    if (this.carrying) {
      this.carrying.setPosition(this.player.x, this.player.y - 26).setAngle(Math.sin(this.time.now * 0.01) * 6);
      this.carrying.setDepth(this.player.depth + 1);
    }
  }

  // Special events start part way through the day, one at a time.
  updateSpecials(dt) {
    if (!this.special) {
      const next = this.specials.find((sp) => !sp.started && this.dayProgress >= sp.at);
      if (next && this.timeLeft > 12) {
        next.started = true;
        this.special = createSpecial(this, next.type);
        this.banner(this.special.title, this.special.subtitle, '#ff8fab');
        Sound.play(this, 'rush');
      }
    }
    if (!this.special) return;
    this.special.tick(dt);
    if (this.special.done) {
      this.special.cleanup();
      this.special = null;
      this.hud.setEvent(null);
    } else {
      this.hud.setEvent(this.special.icon, this.special.status());
    }
  }

  // Show a timing meter over the lifeguard. onDone(hit) is called with
  // true for a press in the green zone, false for a miss or no press.
  startMeter(label, zone, onDone) {
    this.player.frozen = true;
    this.meter = {
      m: new TimingMeter(this, this.player.x, this.player.y - 62, { zone: zone * this.meterZone, label }),
      onDone,
    };
  }

  updateMeter(dt, pressed) {
    const { m, onDone } = this.meter;
    this.hud.setPrompt(`${this.actionWord} when the needle is in the green!`);
    const timedOut = m.update(dt) === 'timeout';
    if (!pressed && !timedOut) return;
    const hit = pressed && m.press();
    this.meter = null;
    this.player.frozen = false;
    this.time.delayedCall(pressed ? 250 : 0, () => m.destroy());
    onDone(hit);
  }

  updateGulls(dt) {
    if (!this.day.gulls) return;
    this.whistleCooldown -= dt;
    if (this.controls.whistlePressed() && this.whistleCooldown <= 0) this.blowWhistle();

    for (const gull of this.gulls) {
      if (gull.tick(dt) === 'stole') {
        this.miss(gull.x, gull.y - 30, EVENTS.gull.penalty, 'Snack stolen!');
        continue;
      }
      // Running into a gull scares it away.
      if (gull.canBeShooed && dist(this.player, gull) < 36) this.shooGull(gull);
    }
    this.gulls = this.gulls.filter((g) => g.active);
  }

  shooGull(gull) {
    const quick = gull.state === 'incoming' ? 1 : gull.timeLeft / gull.total;
    gull.flyAway();
    this.burst.explode(10, gull.x, gull.y);
    this.reward(gull.x, gull.y - 20, quick);
  }

  blowWhistle() {
    this.whistleCooldown = this.whistleTotal;
    Sound.play(this, 'whistle');
    const wave = this.add.circle(this.player.x, this.player.y, 20).setStrokeStyle(5, 0xffffff, 0.9).setDepth(DEPTH.effects);
    this.tweens.add({ targets: wave, scale: 30, alpha: 0, duration: 550, onComplete: () => wave.destroy() });
    const shooable = this.gulls.filter((g) => g.canBeShooed);
    shooable.forEach((g) => this.shooGull(g));
    if (!shooable.length) popText(this, this.player.x, this.player.y - 40, 'TWEEET!', '#ffffff', 20);
  }

  updateKids(dt) {
    for (const kid of this.kids) {
      if (kid.tick(dt, this.player) === 'expired') {
        this.miss(kid.x, kid.y - 30, EVENTS.kid.penalty, 'Lost kid!');
        kid.leave();
      }
      if (kid.state === 'following' && dist(kid, kid.parentPerson) < 56) {
        this.follower = null;
        const p = kid.parentPerson;
        kid.reunite(() => {
          this.hearts.explode(8, p.x, p.y - 20);
          Sound.play(this, 'reunite');
        });
        this.reward(p.x, p.y - 40, 1, EVENTS.kid.bonus);
        popText(this, p.x, p.y - 70, 'Reunited!', '#ff8fab', 20);
      }
    }
    this.kids = this.kids.filter((k) => k.active && k.state !== 'gone');
  }

  updateRiptides(dt) {
    for (const rip of this.riptides) {
      if (rip.tick(dt) === 'expired') {
        this.miss(rip.flagSpot.x, rip.flagSpot.y - 40, EVENTS.riptide.penalty, 'Riptide!');
        // The current grabs the closest swimmer.
        const victim = this.swimmers.filter((s) => s.calm)
          .sort((a, b) => Math.abs(a.x - rip.x) - Math.abs(b.x - rip.x))[0];
        if (victim) victim.startDrift(this.timeScale, true);
      }
    }
    this.riptides = this.riptides.filter((r) => r.state !== 'gone');
  }

  // ------------------------------------------------------------- helping

  // Works out what the lifeguard can help with right now, shows a prompt,
  // and acts when the action button is pressed.
  updateHelping(dt) {
    const pressed = this.controls.actionPressed();
    const key = this.actionWord;
    const p = this.player;

    // A timing meter is up: everything waits for it.
    if (this.meter) {
      this.updateMeter(dt, pressed);
      return;
    }

    // Carrying a swimmer: bring them back to the sand, then revive them
    // with a well-timed press for bonus points.
    if (this.carrying) {
      this.hud.setPrompt('Carry them back to the sand!');
      if (p.y > BEACH.shoreY + 18) {
        const s = this.carrying;
        this.carrying = null;
        s.setPosition(p.x + 30, p.y + 4).setAngle(90).setDepth(DEPTH.world + p.y + 4);
        this.world.splash.explode(10, s.x, s.y);
        const quick = s.problem.timeLeft / s.problem.total;
        this.startMeter('Revive!', 0.24, (hit) => {
          this.burst.explode(hit ? 24 : 12, s.x, s.y);
          this.reward(s.x, s.y - 20, quick, hit ? METER.reviveBonus : 0);
          popText(this, s.x, s.y - 50, hit ? 'Perfect revive!' : 'Saved!', hit ? '#ffd23f' : '#7ee0ff', 20);
          if (hit) this.hearts.explode(6, s.x, s.y - 10);
          s.rest(3);
        });
      }
      return;
    }

    // Find the closest thing the lifeguard can help with.
    let best = null;
    let bestD = EVENTS.reach;
    const consider = (kind, obj, at) => {
      const d = dist(p, at);
      if (d < bestD) { best = { kind, obj }; bestD = d; }
    };
    this.sunbathers.forEach((s) => s.problem && consider('sunburn', s, s));
    this.swimmers.forEach((s) => s.state === 'drift' && consider('drift', s, s));
    if (!this.follower) this.kids.forEach((k) => k.state === 'lost' && consider('kid', k, k));
    if (!p.inWater) this.riptides.forEach((r) => r.active && consider('riptide', r, { x: r.flagSpot.x, y: r.flagSpot.y + 6 }));
    this.special?.helpOptions().forEach((o) => consider('special', o, o));

    if (best?.kind !== 'drift') { this.taps = 0; this.tapTarget = null; }
    if (!best) {
      this.hud.setPrompt(this.follower ? 'Walk the kid to their worried parent' : '');
      return;
    }

    const { kind, obj } = best;
    if (kind === 'sunburn') {
      this.hud.setPrompt(`${key}: hand out sunscreen`);
      if (pressed) {
        const q = obj.problem.timeLeft / obj.problem.total;
        obj.clearProblem();
        obj.flashFace('face-love');
        this.hearts.explode(5, obj.x, obj.y - 20);
        this.reward(obj.x, obj.y - 40, q);
      }
    } else if (kind === 'drift') {
      if (this.tapTarget !== obj) { this.tapTarget = obj; this.taps = 0; }
      if (pressed) {
        this.taps += 1;
        this.world.splash.explode(5, obj.x, obj.y);
        this.tweens.add({ targets: obj.sprite, scale: obj.sprite.scale * 1.2, duration: 60, yoyo: true });
      }
      const need = this.tapsNeeded;
      this.hud.setPrompt(`Tap ${key} fast!  ${'●'.repeat(this.taps)}${'○'.repeat(Math.max(0, need - this.taps))}`);
      if (this.taps >= need) {
        this.taps = 0;
        this.carrying = obj;
        obj.carry();
        Sound.play(this, 'grab');
      }
    } else if (kind === 'kid') {
      this.hud.setPrompt(`${key}: take their hand`);
      if (pressed) {
        obj.follow();
        this.follower = obj;
        popText(this, obj.x, obj.y - 40, 'Let\'s find your family!', '#ffffff', 18);
      }
    } else if (kind === 'special') {
      this.hud.setPrompt(obj.prompt);
      if (pressed) obj.act();
    } else if (kind === 'riptide') {
      this.hud.setPrompt(`${key}: plant a warning flag`);
      if (pressed) {
        const q = obj.timeLeft / obj.total;
        obj.plantFlag();
        Sound.play(this, 'flag');
        this.reward(obj.flagSpot.x, obj.flagSpot.y - 40, q);
      }
    }
  }

  // Points, Fun and combo for anything fixed. quick: 1 = instantly.
  reward(x, y, quick, extra = 0) {
    this.combo += 1;
    this.comboTimer = this.comboWindow;
    this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
    this.stats.fixed += 1;

    const mult = Math.min(this.combo, COMBO.maxMultiplier) * (this.rushHour ? 2 : 1);
    const points = (EVENTS.fixPoints + Math.round(this.speedBonus * Phaser.Math.Clamp(quick, 0, 1)) + extra) * mult;
    this.score += points;
    this.changeFun(this.fixFun);
    this.burst.explode(12, x, y + 20);
    popText(this, x, y, mult > 1 ? `+${points}  x${mult}` : `+${points}`, mult > 1 ? '#ffd23f' : '#ffffff');
    this.hud.bumpScore();
    Sound.play(this, 'fix');
    if (this.combo >= 2) Sound.play(this, 'combo', { rate: 1 + Math.min(this.combo, 10) * 0.06, volume: 0.6 });
    if (this.combo % 5 === 0) {
      popText(this, GAME_WIDTH / 2, 130, `${this.combo} IN A ROW!`, '#ffd23f', 34);
    }
  }

  miss(x, y, penalty, label) {
    this.stats.missed += 1;
    if (this.combo >= 3) popText(this, this.player.x, this.player.y - 50, 'Combo lost', '#ffb4b4', 18);
    this.combo = 0;
    popText(this, x, y, `${label}  -${penalty}`, '#ff6b6b', 19);
    if (Save.get('shake')) this.cameras.main.shake(180, 0.006);
    this.cameras.main.flash(120, 200, 40, 40);
    Sound.play(this, 'miss');
    this.changeFun(-penalty);
  }

  updateCombo(dt) {
    if (this.combo === 0) return;
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;
  }

  changeFun(amount) {
    this.fun = Phaser.Math.Clamp(this.fun + amount, 0, 100);
    if (this.fun <= 0) this.endDay(false);
  }

  // ------------------------------------------------------------- ending

  endDay(survived) {
    if (this.state === 'end') return;
    this.state = 'end';
    this.player.setVelocity(0, 0);
    this.hud.setPrompt('');
    this.hud.setEvent(null);
    if (this.meter) { this.meter.m.destroy(); this.meter = null; }
    this.hud.update(this.hudState(), 1);
    this.rushFrame.clear();

    if (!survived) {
      Sound.play(this, 'lose');
      if (Save.get('shake')) this.cameras.main.shake(400, 0.01);
      this.time.delayedCall(700, () => showGameOver(this));
      return;
    }

    const stars = this.fun >= 70 ? 3 : this.fun >= 40 ? 2 : 1;
    this.run.total = this.startTotal + this.score;
    const dayStars = [...Save.get('dayStars')];
    dayStars[this.dayIndex] = Math.max(dayStars[this.dayIndex] ?? 0, stars);
    Save.set('dayStars', dayStars);
    Save.set('unlocked', Math.max(Save.get('unlocked'), Math.min(DAYS.length, this.dayIndex + 2)));
    Sound.play(this, 'win');

    const banner = text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'SUNSET!', 'logo', { fontSize: '90px', color: '#ffd23f' })
      .setOrigin(0.5).setDepth(DEPTH.overlay).setScale(0.2);
    this.tweens.add({ targets: banner, scale: 1, duration: 400, ease: 'Back.Out' });
    this.tweens.add({ targets: banner, alpha: 0, delay: 1100, duration: 300, onComplete: () => banner.destroy() });
    this.time.delayedCall(1400, () => showResults(this, stars));
  }

  // Called by the result screens.
  nextDay() {
    if (this.dayIndex + 1 >= DAYS.length) { this.scene.start('Victory'); return; }
    if (this.screenGroup) this.screenGroup.enabled = false;
    showPerkPick(this, this.run.perks, (perk) => {
      if (perk) this.run.perks.push(perk.id);
      this.scene.restart({ day: this.dayIndex + 1 });
    });
  }

  retryDay() {
    this.run.total = this.startTotal;
    this.scene.restart({ day: this.dayIndex });
  }

  toMenu() {
    this.scene.start('Title');
  }
}
