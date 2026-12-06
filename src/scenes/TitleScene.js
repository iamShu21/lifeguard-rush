import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DAYS, SWIMMER_SPOTS } from '../config.js';
import BeachWorld from '../world/BeachWorld.js';
import Sunbather from '../objects/Sunbather.js';
import Swimmer from '../objects/Swimmer.js';
import { Save } from '../systems/Save.js';
import { Sound } from '../systems/Sound.js';
import {
  DEPTH, UI_COLORS, ButtonGroup, button, dimmer, icon, panel, text,
} from '../ui/ui.js';

const CX = GAME_WIDTH / 2;

// The main menu, shown over a lively beach.
export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.cameras.main.fadeIn(400, 10, 31, 48);
    this.world = new BeachWorld(this);
    // A few beachgoers enjoying the sun behind the menu.
    [[110, 318], [850, 352], [150, 452], [806, 466]].forEach(([x, y]) => new Sunbather(this, x, y));
    this.swimmers = SWIMMER_SPOTS.map(([x, y], i) => new Swimmer(this, x, y, (i * 3) % 10));
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a1f30, 0.25).setOrigin(0, 0).setDepth(DEPTH.overlay - 2);

    this.makeLogo();
    this.makeMenu();

    Sound.loop(this, 'music');
    Sound.loop(this, 'waves', 0.6);
    this.events.on('resume', () => this.time.delayedCall(150, () => { this.group.enabled = true; }));
  }

  makeLogo() {
    const d = DEPTH.overlay;
    const logo = text(this, CX + 26, 92, 'LIFEGUARD RUSH', 'logo').setOrigin(0.5).setDepth(d);
    const buoy = icon(this, logo.x - logo.width / 2 - 44, 88, 'ringbuoy', 74).setDepth(d);
    const sun = icon(this, logo.x + logo.width / 2 + 38, 70, 'sun', 62).setDepth(d - 1);
    logo.setScale(0.2);
    this.tweens.add({ targets: logo, scale: 1, duration: 600, ease: 'Back.Out' });
    this.tweens.add({ targets: logo, y: 98, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 600 });
    this.tweens.add({ targets: buoy, angle: 360, duration: 9000, repeat: -1 });
    this.tweens.add({ targets: sun, scale: sun.scale * 1.08, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    text(this, CX, 152, 'Keep the beach safe and fun all summer long!', 'hud', { fontSize: '22px' })
      .setOrigin(0.5).setDepth(d);
  }

  makeMenu() {
    const d = DEPTH.overlay;
    const blue = { color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark, w: 230 };
    const buttons = [
      button(this, CX, 232, 'PLAY', () => this.startRun(0), { w: 300, h: 66, fontSize: 30, iconKey: 'beach' }),
      button(this, CX - 122, 312, 'CHOOSE DAY', () => this.openDays(), blue),
      button(this, CX + 122, 312, 'HOW TO PLAY', () => this.scene.start('HowTo'), blue),
      button(this, CX - 122, 380, 'SETTINGS', () => this.openSettings(), blue),
      button(this, CX + 122, 380, 'CREDITS', () => this.scene.start('Credits'), blue),
    ];
    buttons.forEach((b) => b.setDepth(d));
    this.group = new ButtonGroup(this, buttons);

    const best = Save.get('best');
    const stars = Save.get('dayStars').reduce((a, b) => a + b, 0);
    const info = best > 0
      ? `Best summer: ${best.toLocaleString('en-US')} points   ·   Stars: ${stars} / 15`
      : 'Five days of summer. Can you keep everyone safe?';
    const t = text(this, CX, 450, info, 'hud', { fontSize: '19px', color: '#ffd23f' }).setOrigin(0.5).setDepth(d);
    if (best > 0) icon(this, t.x - t.width / 2 - 20, 450, 'trophy', 26).setDepth(d);
    text(this, CX, 516, 'CSD Game Jamathon 2.0  ·  Theme: Summertime', 'small', { color: '#ffffff', stroke: '#0a1f30', strokeThickness: 4 })
      .setOrigin(0.5).setDepth(d);
  }

  update(time, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.world.update(dt);
    this.swimmers.forEach((s) => s.tick(dt));
  }

  startRun(day) {
    if (this.starting) return;
    this.starting = true;
    this.group.enabled = false;
    this.registry.set('run', { total: 0, startDay: day, perks: [] });
    this.cameras.main.fadeOut(300, 10, 31, 48);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Beach', { day }));
  }

  openSettings() {
    this.group.enabled = false;
    this.scene.launch('Settings', { from: 'Title' });
    this.scene.pause();
  }

  // Pick any day already reached.
  openDays() {
    this.group.enabled = false;
    // Hide the logo and menu while the day cards are open.
    const menuParts = this.children.list.filter((o) => o.visible && o.depth >= DEPTH.overlay - 1 && o.depth <= DEPTH.overlay);
    menuParts.forEach((o) => o.setVisible(false));
    const c = this.add.container(0, 0).setDepth(DEPTH.overlay + 10);
    c.add(dimmer(this, 0.5));
    c.add(text(this, CX, 80, 'CHOOSE A DAY', 'logo', { fontSize: '52px', strokeThickness: 10 }).setOrigin(0.5));
    const unlocked = Save.get('unlocked');
    const stars = Save.get('dayStars');
    const buttons = [];
    DAYS.forEach((day, i) => {
      const x = CX + (i - 2) * 176;
      const y = 270;
      const open = i < unlocked;
      c.add(panel(this, x, y, 160, 230, { color: open ? 0xfffaf0 : 0xc9d3da }));
      c.add(text(this, x, y - 92, `DAY ${i + 1}`, 'h2', { fontSize: '24px', color: open ? '#ff5a36' : '#6b7c89' }).setOrigin(0.5));
      c.add(icon(this, x, y - 40, open ? day.news[0].icon : 'locked', 54).setAlpha(open ? 1 : 0.6));
      c.add(text(this, x, y + 10, open ? day.name : 'Locked', 'body', { fontSize: '17px', fontStyle: '700', align: 'center', wordWrap: { width: 140 } }).setOrigin(0.5));
      for (let s = 0; s < 3; s++) {
        c.add(icon(this, x + (s - 1) * 30, y + 44, 'star', 24).setTint(s < stars[i] ? 0xffffff : 0x40566a).setAlpha(s < stars[i] ? 1 : 0.4));
      }
      const b = button(this, x, y + 86, open ? 'PLAY' : 'LOCKED', () => this.startRun(i), { w: 120, h: 48, fontSize: 20, disabled: !open });
      c.add(b);
      buttons.push(b);
    });
    c.add(text(this, CX, 418, 'Finish a day to unlock the next one.', 'hud', { fontSize: '18px' }).setOrigin(0.5));
    const onEsc = () => back.press();
    const back = button(this, CX, 476, 'BACK', () => {
      this.input.keyboard.off('keydown-ESC', onEsc);
      group.destroy();
      c.destroy();
      menuParts.forEach((o) => o.setVisible(true));
      this.time.delayedCall(150, () => { this.group.enabled = true; });
    }, { color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark, w: 200 });
    c.add(back);
    buttons.push(back);
    const group = new ButtonGroup(this, buttons, { columns: 1, start: Math.max(0, unlocked - 1) });
    this.input.keyboard.once('keydown-ESC', onEsc);
  }
}
