import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, FONT } from '../config.js';
import { ART_KEYS } from '../art-list.js';
import { loadAudio } from '../systems/Sound.js';

// Some images are shown big, so they are loaded at a higher resolution.
const ART_SIZES = { palm: 192, umbrella: 128, sailboat: 128, beach: 160, trophy: 160, sun: 128, cloud: 128 };

// BootScene loads every image and sound with a progress bar, makes the
// few simple textures that are drawn in code (towels, sand marks, foam,
// the lifeguard tower), then opens the title screen.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.cameras.main.setBackgroundColor(COLORS.deepWater);
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.add.text(cx, cy - 50, 'LIFEGUARD RUSH', {
      fontFamily: FONT.display, fontSize: '48px', color: '#ffffff', resolution: 2,
    }).setOrigin(0.5);
    const barBg = this.add.rectangle(cx, cy + 20, 360, 22, 0xffffff, 0.25).setStrokeStyle(3, 0xffffff);
    const bar = this.add.rectangle(cx - 176, cy + 20, 0, 14, 0xffd23f).setOrigin(0, 0.5);
    const label = this.add.text(cx, cy + 60, 'Heading to the beach...', {
      fontFamily: FONT.body, fontSize: '18px', color: '#e8f6ff', resolution: 2,
    }).setOrigin(0.5);
    this.load.on('progress', (p) => { bar.width = 352 * p; });
    this.load.on('complete', () => { label.setText('Ready!'); barBg.setVisible(false); });

    for (const key of ART_KEYS) {
      const size = ART_SIZES[key] ?? 96;
      this.load.svg(key, `art/${key}.svg`, { width: size, height: size });
    }
    loadAudio(this);
  }

  create() {
    this.makeTextures();
    this.scene.start('Title');
  }

  // Simple shapes drawn in code: towels, shadows, particles, foam, buoys
  // and the lifeguard tower. Everything else is from the Noto Emoji set.
  makeTextures() {
    const g = this.add.graphics();
    const done = (key, w, h) => { g.generateTexture(key, w, h); g.clear(); };

    // Beach towels: striped, with a little fringe at each end.
    COLORS.towels.forEach(([a, b], i) => {
      g.fillStyle(a).fillRoundedRect(0, 4, 40, 62, 6);
      g.fillStyle(b);
      for (let y = 14; y < 60; y += 14) g.fillRect(0, y, 40, 5);
      g.fillStyle(a, 0.9);
      for (let x = 3; x < 40; x += 6) { g.fillRect(x, 0, 2, 5); g.fillRect(x, 65, 2, 5); }
      done(`towel-${i}`, 40, 70);
    });

    // Soft round shadow.
    for (let r = 20; r > 0; r -= 2) g.fillStyle(0x000000, 0.035).fillEllipse(24, 12, r * 2.4, r * 1.2);
    done('shadow', 48, 24);

    // Particles.
    g.fillStyle(0xffffff).fillCircle(4, 4, 4);
    done('dot', 8, 8);
    g.fillStyle(0xffffff).fillPoints([
      { x: 6, y: 0 }, { x: 7.5, y: 4.5 }, { x: 12, y: 6 }, { x: 7.5, y: 7.5 },
      { x: 6, y: 12 }, { x: 4.5, y: 7.5 }, { x: 0, y: 6 }, { x: 4.5, y: 4.5 },
    ], true);
    done('spark', 12, 12);
    for (let r = 32; r > 0; r -= 4) g.fillStyle(0xffffff, 0.06).fillCircle(32, 32, r);
    done('glow', 64, 64);

    // Footprint.
    g.fillStyle(0x9c7a43, 0.35).fillEllipse(4, 5, 6, 9);
    done('footprint', 8, 10);

    // A wavy line, tiled across the water to make moving waves.
    g.lineStyle(3, 0xffffff, 1).beginPath();
    for (let x = 0; x <= 256; x += 4) {
      const y = 8 + Math.sin((x / 256) * Math.PI * 4) * 4;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokePath();
    done('waveline', 256, 16);

    // Foam edge where the waves meet the sand.
    g.fillStyle(0xffffff, 1);
    for (let x = 0; x < 256; x += 2) {
      const h = 7 + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.37) * 2;
      g.fillRect(x, 12 - h, 2, h + 6);
    }
    g.fillStyle(0xffffff, 0.5);
    for (let x = 0; x < 256; x += 9) g.fillCircle(x + 3, 4 + (x % 5), 2);
    done('foam', 256, 20);

    // Buoy float on the safety rope.
    g.fillStyle(0xffffff).fillCircle(8, 8, 8);
    g.fillStyle(COLORS.buoy).fillCircle(8, 8, 8);
    g.fillStyle(0xffffff).fillRect(0, 6, 16, 4);
    g.lineStyle(1.5, 0x8a2d16).strokeCircle(8, 8, 7.5);
    done('float', 16, 16);

    // Lifeguard tower: wooden legs, a white seat box and a red sign.
    g.fillStyle(0x8a5a2b);
    g.fillRect(8, 40, 6, 48); g.fillRect(58, 40, 6, 48);
    g.fillRect(14, 70, 44, 5);
    g.lineStyle(4, 0x8a5a2b).lineBetween(14, 48, 58, 78).lineBetween(58, 48, 14, 78);
    g.fillStyle(0xfffaf0).fillRoundedRect(2, 18, 68, 26, 5);
    g.lineStyle(3, 0x123047).strokeRoundedRect(2, 18, 68, 26, 5);
    g.fillStyle(COLORS.buoy).fillRoundedRect(10, 0, 52, 18, 4);
    g.fillStyle(0xffffff).fillRect(32, 3, 8, 12).fillRect(30, 5, 12, 8);
    g.fillStyle(0xffffff).fillRect(33, 2, 6, 14).fillRect(29, 6, 14, 6);
    g.fillStyle(COLORS.buoy).fillRect(34, 3, 4, 12).fillRect(30, 7, 12, 4);
    done('tower', 72, 90);

    g.destroy();
  }
}
