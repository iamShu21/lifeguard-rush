import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { Save } from '../systems/Save.js';
import { Sound } from '../systems/Sound.js';
import {
  UI_COLORS, ButtonGroup, button, dimmer, icon, panel, text,
} from '../ui/ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

// Volume, screen shake and progress reset. Opens on top of the title
// screen or the pause menu and returns to it when closed.
export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data) {
    this.from = data.from;
  }

  create() {
    dimmer(this, 0.45);
    panel(this, CX, CY, 520, 430);
    text(this, CX, CY - 175, 'SETTINGS', 'h1').setOrigin(0.5);

    const blue = { color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark, w: 56, h: 50, fontSize: 28 };
    const rows = [];

    // A volume row: label, minus, value, plus.
    const volumeRow = (y, label, key, iconKey) => {
      icon(this, CX - 210, y, iconKey, 32);
      text(this, CX - 186, y, label, 'body', { fontStyle: '600' }).setOrigin(0, 0.5);
      const value = text(this, CX + 120, y, '', 'h2').setOrigin(0.5);
      const show = () => value.setText(`${Math.round(Save.get(key) * 100)}%`);
      const change = (d) => {
        Save.set(key, Phaser.Math.Clamp(Math.round((Save.get(key) + d) * 10) / 10, 0, 1));
        show();
        Sound.refresh(this);
        Sound.play(this, 'click');
      };
      show();
      rows.push(button(this, CX + 50, y, '-', () => change(-0.1), blue));
      rows.push(button(this, CX + 190, y, '+', () => change(0.1), blue));
    };
    volumeRow(CY - 100, 'Sound effects', 'sfx', 'icon-sound');
    volumeRow(CY - 36, 'Music', 'music', 'wave');

    icon(this, CX - 210, CY + 28, 'warning', 30);
    text(this, CX - 186, CY + 28, 'Screen shake', 'body', { fontStyle: '600' }).setOrigin(0, 0.5);
    const shake = button(this, CX + 120, CY + 28, Save.get('shake') ? 'ON' : 'OFF', () => {
      Save.set('shake', !Save.get('shake'));
      shake.setLabel(Save.get('shake') ? 'ON' : 'OFF');
    }, { ...blue, w: 196 });
    rows.push(shake);

    if (this.from === 'Title') {
      let armed = false;
      const reset = button(this, CX, CY + 98, 'RESET PROGRESS', () => {
        if (!armed) { armed = true; reset.setLabel('PRESS AGAIN TO RESET'); return; }
        Save.resetProgress();
        reset.setLabel('PROGRESS RESET');
      }, { color: 0x8a9aa8, darkColor: 0x5d6d7a, w: 330, h: 50, fontSize: 20 });
      rows.push(reset);
    }

    const back = button(this, CX, CY + 168, 'BACK', () => this.close());
    rows.push(back);
    new ButtonGroup(this, rows, { start: rows.length - 1 });
    this.input.keyboard.on('keydown-ESC', () => this.close());
  }

  close() {
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
