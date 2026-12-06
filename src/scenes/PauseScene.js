import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import {
  UI_COLORS, ButtonGroup, button, dimmer, panel, text,
} from '../ui/ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

// Shown on top of the paused beach. ESC or P also resumes.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  init(data) {
    this.day = data.day;
  }

  create() {
    dimmer(this, 0.55);
    panel(this, CX, CY, 400, 400);
    text(this, CX, CY - 150, 'PAUSED', 'h1').setOrigin(0.5);
    text(this, CX, CY - 112, `Day ${this.day + 1}`, 'body', { color: '#1d8fc2', fontStyle: '600' }).setOrigin(0.5);

    const blue = { color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark };
    const buttons = [
      button(this, CX, CY - 52, 'RESUME', () => this.resume()),
      button(this, CX, CY + 18, 'SETTINGS', () => {
        this.group.enabled = false;
        this.scene.launch('Settings', { from: 'Pause' });
        this.scene.pause();
      }, blue),
      button(this, CX, CY + 88, 'RESTART DAY', () => {
        this.scene.stop();
        this.scene.get('Beach').retryDay();
      }, blue),
      button(this, CX, CY + 158, 'QUIT TO MENU', () => {
        this.scene.stop('Beach');
        this.scene.start('Title');
      }, blue),
    ];
    this.group = new ButtonGroup(this, buttons);
    // Wait a moment after Settings closes, so the same key press that
    // closed it doesn't also press a button here.
    this.events.on('resume', () => this.time.delayedCall(150, () => { this.group.enabled = true; }));

    this.input.keyboard.on('keydown-ESC', () => this.resume());
    this.input.keyboard.on('keydown-P', () => this.resume());
  }

  resume() {
    if (!this.group.enabled) return;
    this.scene.resume('Beach');
    this.scene.stop();
  }
}
