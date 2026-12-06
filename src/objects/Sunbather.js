import Phaser from 'phaser';
import { COLORS, EVENTS } from '../config.js';
import { DEPTH, pick } from '../ui/ui.js';
import Marker from './Marker.js';

const SNACKS = ['snack-watermelon', 'snack-icecream', 'snack-burger', 'snack-fries', 'snack-drink'];
const CALM_FACES = ['face-cool', 'face-sleep', 'face-grin'];

// Someone relaxing on a towel. Their face shows how they feel:
// cool and happy, sunburned, scared of a seagull, or worried about a lost kid.
export default class Sunbather extends Phaser.GameObjects.Container {
  constructor(scene, x, y) {
    super(scene, x, y);
    scene.add.existing(this);
    this.setDepth(DEPTH.world + y);

    const towel = scene.add.image(0, 0, `towel-${Phaser.Math.Between(0, COLORS.towels.length - 1)}`)
      .setAngle(Phaser.Math.Between(-10, 10));
    this.face = scene.add.image(0, -16, 'face-cool').setDisplaySize(30, 30);
    this.snack = scene.add.image(26, 14, pick(SNACKS)).setDisplaySize(20, 20);
    this.add([towel, this.face, this.snack]);

    this.calmFace = pick(CALM_FACES);
    this.setFace(this.calmFace);
    this.hasSnack = Math.random() < 0.7;
    this.snack.setVisible(this.hasSnack);

    this.problem = null;    // { type: 'sunburn', timeLeft, total }
    this.kid = null;        // the lost kid this person is looking for
    this.gull = null;       // the seagull after this person's snack
    this.moodTimer = 0;
    this.marker = new Marker(scene);
    this.heat = 0;
  }

  get inTrouble() {
    return this.problem !== null;
  }

  // Free for a new problem: not in trouble, no lost kid, no gull, not
  // waiting for an ice cream.
  get calm() {
    return !this.problem && !this.kid && !this.gull && !this.order;
  }

  setFace(key) {
    this.face.setTexture(key).setDisplaySize(30, 30);
  }

  // Show a face for a moment, then go back to the usual one.
  flashFace(key, seconds = 1.6) {
    this.setFace(key);
    this.moodTimer = seconds;
  }

  startSunburn(timeScale) {
    const time = EVENTS.sunburn.time * timeScale;
    this.problem = { type: 'sunburn', timeLeft: time, total: time };
    this.setFace('face-hot');
    this.marker.show('lotion');
  }

  clearProblem() {
    this.problem = null;
    this.marker.hide();
    this.setFace(this.calmFace);
  }

  // Lost kid's parent: worried face and a bubble showing the child.
  setLostKid(kid) {
    this.kid = kid;
    if (kid) {
      this.setFace('face-worried');
      this.marker.show(kid.texture);
    } else {
      this.marker.hide();
      this.setFace(this.calmFace);
    }
  }

  loseSnack() {
    this.hasSnack = false;
    this.snack.setVisible(false);
    this.flashFace('face-angry', 2.2);
    // A new snack turns up a little later.
    this.scene.time.delayedCall(9000, () => {
      this.hasSnack = true;
      this.snack.setTexture(pick(SNACKS)).setDisplaySize(20, 20).setVisible(true).setAlpha(0);
      this.scene.tweens.add({ targets: this.snack, alpha: 1, duration: 400 });
    });
  }

  // Runs every frame. dt in seconds. Returns 'expired' when time runs out.
  tick(dt) {
    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0 && !this.problem && !this.kid && !this.order) this.setFace(this.gull ? 'face-scream' : this.calmFace);
    }

    if (this.kid) {
      this.marker.draw(this.x, this.y - 20, this.kid.timeLeftRatio);
      return null;
    }
    if (!this.problem) return null;

    this.problem.timeLeft -= dt;
    this.marker.draw(this.x, this.y - 20, this.problem.timeLeft / this.problem.total);
    // Heat waves rising off a sunburned sunbather.
    this.heat -= dt;
    if (this.heat <= 0) {
      this.heat = 0.25;
      this.scene.heatFx?.emitParticleAt(this.x + Phaser.Math.Between(-10, 10), this.y - 20);
    }
    return this.problem.timeLeft <= 0 ? 'expired' : null;
  }
}
