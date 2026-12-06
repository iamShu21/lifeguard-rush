import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DAYS } from '../config.js';
import BeachWorld from '../world/BeachWorld.js';
import { Save } from '../systems/Save.js';
import { Sound } from '../systems/Sound.js';
import {
  DEPTH, UI_COLORS, ButtonGroup, button, dimmer, icon, panel, text,
} from '../ui/ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

// The summer is over: celebrate, show the total and save the best score.
export default class VictoryScene extends Phaser.Scene {
  constructor() {
    super('Victory');
  }

  create() {
    this.world = new BeachWorld(this);
    // All menu parts go in one container drawn above the beach.
    const ui = this.add.container(0, 0).setDepth(DEPTH.overlay);
    ui.add(dimmer(this, 0.3));
    const run = this.registry.get('run') ?? { total: 0, startDay: 0 };
    const fullSummer = run.startDay === 0;
    const newBest = fullSummer && run.total > Save.get('best');
    if (newBest) Save.set('best', run.total);
    Sound.play(this, 'win');

    // Confetti.
    this.add.particles(0, -10, 'spark', {
      x: { min: 0, max: GAME_WIDTH }, speedY: { min: 80, max: 180 }, speedX: { min: -40, max: 40 },
      lifespan: 5000, scale: { min: 0.8, max: 1.6 }, rotate: { min: 0, max: 360 },
      tint: [0xff5a36, 0xffd23f, 0x2ec4b6, 0xff8fab, 0x7b6cf6, 0x3a86ff], frequency: 40,
    }).setDepth(DEPTH.overlay + 5);

    ui.add(panel(this, CX, CY + 20, 620, 440));
    const trophy = icon(this, CX, CY - 168, 'trophy', 110);
    ui.add(trophy);
    const ts = trophy.scale;
    trophy.setScale(0);
    this.tweens.add({ targets: trophy, scale: ts, duration: 600, ease: 'Back.Out' });
    this.tweens.add({ targets: trophy, angle: 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 600 });
    ui.add(text(this, CX, CY - 80, 'SUMMER SAVED!', 'h1', { fontSize: '50px', color: '#ff5a36' }).setOrigin(0.5));
    ui.add(text(this, CX, CY - 38, 'Thanks to you, everyone had a safe and happy summer.', 'body', { fontSize: '18px' }).setOrigin(0.5));

    // Score counts up.
    const score = text(this, CX, CY + 14, '0', 'logo', { fontSize: '56px', strokeThickness: 10 }).setOrigin(0.5);
    ui.add(score);
    const counter = { v: 0 };
    this.tweens.add({
      targets: counter, v: run.total, duration: 1600, ease: 'Cubic.Out',
      onUpdate: () => score.setText(Math.round(counter.v).toLocaleString('en-US')),
    });
    const note = newBest ? 'NEW BEST SUMMER!'
      : fullSummer ? `Best summer: ${Save.get('best').toLocaleString('en-US')}`
        : 'Play all five days from Day 1 to set a best score.';
    ui.add(text(this, CX, CY + 58, note, 'body', { fontSize: '18px', fontStyle: '700', color: newBest ? '#ff5a36' : '#1d8fc2' }).setOrigin(0.5));

    // Stars earned on each day.
    const stars = Save.get('dayStars');
    DAYS.forEach((d, i) => {
      const x = CX + (i - 2) * 104;
      ui.add(text(this, x, CY + 92, `Day ${i + 1}`, 'small', { fontSize: '14px', fontStyle: '700' }).setOrigin(0.5));
      for (let s = 0; s < 3; s++) {
        ui.add(icon(this, x + (s - 1) * 22, CY + 116, 'star', 20).setTint(s < stars[i] ? 0xffffff : 0x40566a).setAlpha(s < stars[i] ? 1 : 0.4));
      }
    });

    const again = button(this, CX - 110, CY + 182, 'PLAY AGAIN', () => {
      this.registry.set('run', { total: 0, startDay: 0, perks: [] });
      this.scene.start('Beach', { day: 0 });
    }, { w: 220 });
    const menu = button(this, CX + 110, CY + 182, 'MENU', () => this.scene.start('Title'), { w: 180, color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark });
    ui.add([again, menu]);
    new ButtonGroup(this, [again, menu], { columns: 2 });
  }

  update(time, deltaMs) {
    this.world.update(Math.min(deltaMs / 1000, 0.05));
  }
}
