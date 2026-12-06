import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import BeachWorld from '../world/BeachWorld.js';
import { DEPTH, ButtonGroup, button, dimmer, icon, panel, text } from '../ui/ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

// Who made what. Keep this in step with CREDITS.md.
const LINES = [
  ['Game design and development', 'Boss Shu'],
  ['Programming help', 'Claude, an AI coding assistant (allowed for code by the jam rules)'],
  ['Character and prop art', 'Noto Emoji by Google  ·  Apache License 2.0'],
  ['Fonts', 'Lilita One by Juan Montoreano  ·  Fredoka by The Fredoka Project Authors  ·  OFL'],
  ['Game engine', 'Phaser 3 by Phaser Studio  ·  MIT License'],
  ['Sound and music', 'Made by code with the Web Audio API'],
];

export default class CreditsScene extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  create() {
    this.world = new BeachWorld(this, { life: false });
    // All menu parts go in one container drawn above the beach.
    const ui = this.add.container(0, 0).setDepth(DEPTH.overlay);
    ui.add([
      dimmer(this, 0.35),
      panel(this, CX, CY - 4, 780, 492),
      icon(this, CX - 96, CY - 190, 'ringbuoy', 44),
      text(this, CX + 20, CY - 190, 'CREDITS', 'h1').setOrigin(0.5),
    ]);
    LINES.forEach(([role, who], i) => {
      const y = CY - 140 + i * 52;
      ui.add([
        text(this, CX, y, role.toUpperCase(), 'small', { fontSize: '14px', fontStyle: '700', color: '#ff5a36' }).setOrigin(0.5),
        text(this, CX, y + 21, who, 'body', { fontSize: '18px', align: 'center', wordWrap: { width: 720 } }).setOrigin(0.5),
      ]);
    });
    ui.add(text(this, CX, CY + 168, 'Made for CSD Game Jamathon 2.0  ·  Theme: Summertime', 'small', { color: '#1d8fc2', fontStyle: '700' }).setOrigin(0.5));
    const back = button(this, CX, CY + 208, 'BACK', () => this.scene.start('Title'), { w: 200 });
    ui.add(back);
    new ButtonGroup(this, [back]);
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('Title'));
  }

  update(time, deltaMs) {
    this.world.update(Math.min(deltaMs / 1000, 0.05));
  }
}
