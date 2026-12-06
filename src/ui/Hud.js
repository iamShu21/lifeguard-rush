import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COMBO, EVENTS } from '../config.js';
import { DEPTH, text, icon } from './ui.js';

const D = DEPTH.hud;

// Dark see-through rounded box behind HUD items.
function pill(scene, x, y, w, h) {
  return scene.add.graphics().setDepth(D)
    .fillStyle(0x0a1f30, 0.55).fillRoundedRect(x, y, w, h, h / 2)
    .lineStyle(2, 0xffffff, 0.25).strokeRoundedRect(x, y, w, h, h / 2);
}

// Everything drawn on top of the game: Fun Meter, day clock, score,
// combo, ability cooldowns, the action prompt and the pause button.
export default class Hud {
  constructor(scene, { dayIndex, dayLength, rush, whistle, onPause }) {
    this.scene = scene;
    this.dayLength = dayLength;

    // Fun Meter (top left): a face that shows the beach's mood, and a bar.
    pill(scene, 10, 10, 262, 46);
    this.mood = icon(scene, 34, 33, 'face-cool', 32).setDepth(D + 1);
    text(scene, 58, 13, 'BEACH FUN', 'small', { fontSize: '13px', color: '#cfe8f5', fontStyle: '700' }).setDepth(D + 1);
    scene.add.rectangle(58, 33, 202, 14, 0x000000, 0.45).setOrigin(0, 0).setDepth(D + 1);
    this.funBar = scene.add.rectangle(60, 35, 198, 10, 0x2ec27e).setOrigin(0, 0).setDepth(D + 2);
    this.funShown = 70;

    // Day clock (top center): the sun travels from sunrise to sunset.
    const cx = GAME_WIDTH / 2;
    pill(scene, cx - 160, 10, 320, 46);
    text(scene, cx - 146, 33, `DAY ${dayIndex + 1}`, 'hud', { fontSize: '20px', strokeThickness: 0 }).setOrigin(0, 0.5).setDepth(D + 1);
    this.trackX = cx - 62;
    this.trackW = 190;
    const g = scene.add.graphics().setDepth(D + 1);
    g.fillStyle(0xffffff, 0.25).fillRoundedRect(this.trackX, 29, this.trackW, 8, 4);
    const rushW = this.trackW * (rush / dayLength);
    g.fillStyle(0xff5a36, 0.75).fillRoundedRect(this.trackX + this.trackW - rushW, 29, rushW, 8, 4);
    icon(scene, this.trackX - 14, 33, 'sunrise', 20).setDepth(D + 1);
    icon(scene, this.trackX + this.trackW + 14, 33, 'sunset', 20).setDepth(D + 1);
    this.sun = icon(scene, this.trackX, 33, 'sun', 26).setDepth(D + 2);

    // Score (top right) and pause button.
    pill(scene, GAME_WIDTH - 236, 10, 170, 46);
    text(scene, GAME_WIDTH - 222, 13, 'SCORE', 'small', { fontSize: '13px', color: '#cfe8f5', fontStyle: '700' }).setDepth(D + 1);
    this.scoreText = text(scene, GAME_WIDTH - 80, 34, '0', 'hud', { fontSize: '24px', strokeThickness: 0 })
      .setOrigin(1, 0.5).setDepth(D + 1);
    this.score = 0;
    this.scoreShown = 0;
    this.comboText = text(scene, GAME_WIDTH - 151, 72, '', 'hud', { fontSize: '22px', color: '#ffd23f' })
      .setOrigin(0.5).setDepth(D + 1);
    this.comboBar = scene.add.rectangle(GAME_WIDTH - 211, 88, 120, 5, 0xffd23f).setOrigin(0, 0.5).setDepth(D + 1);

    const pause = scene.add.container(GAME_WIDTH - 33, 33).setDepth(D + 1);
    pause.add([scene.add.circle(0, 0, 23, 0x0a1f30, 0.55).setStrokeStyle(2, 0xffffff, 0.25), icon(scene, 0, 0, 'icon-pause', 26)]);
    pause.setSize(46, 46).setInteractive({ useHandCursor: true }).on('pointerdown', onPause);

    // Abilities (bottom left): dash, and the whistle once seagulls arrive.
    this.abilities = [this.ability(16, 'dash', 'SHIFT')];
    if (whistle) this.abilities.push(this.ability(90, 'gull', 'Q'));

    // Action prompt (bottom center).
    this.promptBg = scene.add.graphics().setDepth(D);
    this.promptText = text(scene, cx, GAME_HEIGHT - 28, '', 'body', { fontSize: '19px', color: '#ffffff', fontStyle: '600' })
      .setOrigin(0.5).setDepth(D + 1);
    this.prompt = '';

    // Special event status (under the day clock), hidden until needed.
    this.eventBg = scene.add.graphics().setDepth(D);
    this.eventIcon = icon(scene, 0, 78, 'gem', 24).setDepth(D + 1).setVisible(false);
    this.eventText = text(scene, cx, 78, '', 'hud', { fontSize: '17px', strokeThickness: 0 }).setOrigin(0, 0.5).setDepth(D + 1);
    this.eventShown = '';
  }

  // Upgrades owned this summer, as small icons next to the abilities.
  setPerks(perks) {
    let x = this.abilities.length * 74 + 34;
    for (const p of perks) {
      this.scene.add.circle(x, GAME_HEIGHT - 42, 17, 0x0a1f30, 0.55).setStrokeStyle(2, 0xffd23f, 0.6).setDepth(D);
      icon(this.scene, x, GAME_HEIGHT - 42, p.icon, 22).setDepth(D + 1);
      x += 40;
    }
  }

  // Show or hide the special event line. iconKey null hides it.
  setEvent(iconKey, str = '') {
    const key = iconKey ? `${iconKey}|${str}` : '';
    if (key === this.eventShown) return;
    this.eventShown = key;
    this.eventBg.clear();
    this.eventIcon.setVisible(!!iconKey);
    this.eventText.setText(iconKey ? str : '');
    if (!iconKey) return;
    this.eventIcon.setTexture(iconKey).setDisplaySize(24, 24);
    const w = this.eventText.width + 64;
    const left = GAME_WIDTH / 2 - w / 2;
    this.eventBg.fillStyle(0xff5a36, 0.85).fillRoundedRect(left, 63, w, 30, 15)
      .lineStyle(2, 0xffffff, 0.6).strokeRoundedRect(left, 63, w, 30, 15);
    this.eventIcon.setX(left + 22);
    this.eventText.setX(left + 42);
  }

  ability(x, iconKey, keyLabel) {
    const s = this.scene;
    const y = GAME_HEIGHT - 42;
    const bg = s.add.circle(x + 30, y, 26, 0x0a1f30, 0.55).setStrokeStyle(2, 0xffffff, 0.3).setDepth(D);
    const img = icon(s, x + 30, y - 2, iconKey, 30).setDepth(D + 1);
    const cover = s.add.graphics().setDepth(D + 2);
    text(s, x + 30, y + 30, keyLabel, 'small', { fontSize: '12px', color: '#ffffff', fontStyle: '700', stroke: '#0a1f30', strokeThickness: 3 })
      .setOrigin(0.5).setDepth(D + 2);
    return { bg, img, cover, x: x + 30, y };
  }

  setPrompt(str) {
    if (str === this.prompt) return;
    this.prompt = str;
    this.promptText.setText(str);
    this.promptBg.clear();
    if (!str) return;
    const w = this.promptText.width + 36;
    this.promptBg.fillStyle(0x0a1f30, 0.7).fillRoundedRect(GAME_WIDTH / 2 - w / 2, GAME_HEIGHT - 46, w, 36, 18);
    this.scene.tweens.add({ targets: this.promptText, scale: { from: 1.15, to: 1 }, duration: 120 });
  }

  bumpScore() {
    this.scene.tweens.add({ targets: this.scoreText, scale: 1.3, duration: 80, yoyo: true });
  }

  // state: { fun, score, dayProgress, combo, comboLeft, dashLeft, whistleLeft }
  update(state, dt) {
    // Fun bar slides smoothly to its new value.
    this.funShown = Phaser.Math.Linear(this.funShown, state.fun, Math.min(1, dt * 8));
    const f = this.funShown / 100;
    this.funBar.width = 198 * f;
    this.funBar.fillColor = f > 0.55 ? 0x2ec27e : f > 0.28 ? 0xffb627 : 0xef3b3b;
    const mood = state.fun > 60 ? 'face-cool' : state.fun > 35 ? 'face-grin' : state.fun > 18 ? 'face-worried' : 'face-scream';
    if (this.mood.texture.key !== mood) this.mood.setTexture(mood).setDisplaySize(32, 32);
    if (state.fun <= 18) this.mood.setAngle(Math.sin(this.scene.time.now * 0.03) * 10);
    else this.mood.setAngle(0);

    // Score counts up quickly instead of jumping.
    this.scoreShown = Math.min(state.score, this.scoreShown + Math.max(1, (state.score - this.scoreShown) * dt * 10));
    this.scoreText.setText(Math.round(this.scoreShown).toLocaleString('en-US'));

    const t = Phaser.Math.Clamp(state.dayProgress, 0, 1);
    this.sun.setPosition(this.trackX + this.trackW * t, 33 - Math.sin(t * Math.PI) * 3);

    if (state.combo >= 2) {
      this.comboText.setText(`COMBO x${Math.min(state.combo, COMBO.maxMultiplier)}`).setVisible(true);
      this.comboBar.setVisible(true).width = 120 * (state.comboLeft / (state.comboWindow ?? COMBO.window));
    } else {
      this.comboText.setVisible(false);
      this.comboBar.setVisible(false);
    }

    // Cooldowns: a dark slice that shrinks as the ability recharges.
    const cds = [state.dashLeft, state.whistleLeft];
    const totals = [state.dashTotal ?? 0.8, state.whistleTotal ?? EVENTS.whistleCooldown];
    this.abilities.forEach((a, i) => {
      const left = Math.max(0, cds[i]) / totals[i];
      a.cover.clear();
      if (left > 0) {
        a.cover.fillStyle(0x0a1f30, 0.65).slice(a.x, a.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left, false).fillPath();
        a.img.setAlpha(0.5);
      } else {
        a.img.setAlpha(1);
      }
    });
  }
}
