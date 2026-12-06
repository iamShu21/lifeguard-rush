import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import BeachWorld from '../world/BeachWorld.js';
import { DEPTH, ButtonGroup, button, dimmer, icon, panel, text } from '../ui/ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

const ENTRIES = [
  ['face-hot', 'Sunburn', 'Walk up to them and press SPACE to hand out sunscreen.'],
  ['sos', 'Drifting swimmer', 'Swim out, tap SPACE fast, then carry them back to the sand.'],
  ['gull', 'Seagulls  (from Day 2)', 'Run into them, or press Q to blow your whistle.'],
  ['face-cry', 'Lost kids  (from Day 3)', 'Press SPACE to take their hand, then walk them to their worried parent.'],
  ['riptide', 'Riptides  (from Day 4)', 'Stand on the glowing spot on the sand and press SPACE to plant a flag.'],
  ['star', 'Score big', 'Fast fixes earn a bonus. Chain fixes for up to x5. Rush Hour doubles points!'],
];

export default class HowToScene extends Phaser.Scene {
  constructor() {
    super('HowTo');
  }

  create() {
    this.world = new BeachWorld(this, { life: false });
    // All menu parts go in one container drawn above the beach.
    const ui = this.add.container(0, 0).setDepth(DEPTH.overlay);
    ui.add(dimmer(this, 0.35));
    ui.add(panel(this, CX, CY, 900, 500));
    ui.add(text(this, CX, CY - 212, 'HOW TO PLAY', 'h1').setOrigin(0.5));
    ui.add(text(this, CX, CY - 174, 'Keep the Fun Meter up until sunset. Every problem has a timer bubble: help before it runs out!', 'body', { fontSize: '17px', color: '#1d8fc2', fontStyle: '600' }).setOrigin(0.5));

    ENTRIES.forEach(([key, title, body], i) => {
      const x = CX - 420 + (i % 2) * 430;
      const y = CY - 118 + Math.floor(i / 2) * 84;
      ui.add([
        icon(this, x + 30, y + 22, key, 50),
        text(this, x + 66, y, title, 'h2', { fontSize: '21px' }),
        text(this, x + 66, y + 26, body, 'body', { fontSize: '16px', wordWrap: { width: 330 } }),
      ]);
    });

    ui.add(text(this, CX, CY + 148, 'Move: WASD or arrow keys   ·   Dash: SHIFT   ·   Help: SPACE   ·   Whistle: Q   ·   Pause: ESC', 'body', { fontSize: '16px', fontStyle: '700' }).setOrigin(0.5));
    ui.add(text(this, CX, CY + 174, 'On a phone or tablet: drag on the left side to move, tap the buttons on the right.', 'body', { fontSize: '15px' }).setOrigin(0.5));
    const back = button(this, CX, CY + 220, 'BACK', () => this.scene.start('Title'), { w: 200 });
    ui.add(back);
    new ButtonGroup(this, [back]);
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('Title'));
  }

  update(time, deltaMs) {
    this.world.update(Math.min(deltaMs / 1000, 0.05));
  }
}
