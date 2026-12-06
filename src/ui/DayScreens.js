import { GAME_WIDTH, GAME_HEIGHT, DAYS, PERKS } from '../config.js';
import Phaser from 'phaser';
import { Sound } from '../systems/Sound.js';
import {
  DEPTH, UI_COLORS, ButtonGroup, button, dimmer, icon, panel, pick, text,
} from './ui.js';

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

const TIPS = [
  'Dash with SHIFT to cross the beach fast.',
  'Drifting swimmers cost the most Fun. Save them first!',
  'Fix problems back to back to build a combo, up to x5.',
  'Save the whistle (Q) for when several gulls land at once.',
  'Rush Hour doubles your points. Stay close to the action!',
  'A fast fix earns a speed bonus.',
  'Swimming is slow. Dash into the water to save time.',
];

// Everything made by an overlay goes into one container, so it can be
// removed in one go.
function overlay(scene) {
  const c = scene.add.container(0, 0).setDepth(DEPTH.overlay);
  const dim = dimmer(scene, 0.5);
  c.add(dim);
  dim.setAlpha(0);
  scene.tweens.add({ targets: dim, alpha: 1, duration: 250 });
  return c;
}

function slideIn(scene, c) {
  c.y = 40;
  c.alpha = 0;
  scene.tweens.add({ targets: c, y: 0, alpha: 1, duration: 320, ease: 'Back.Out' });
}

// Start-of-day card: the day's name and what's new today.
export function showIntro(scene, onStart) {
  const day = DAYS[scene.dayIndex];
  const c = overlay(scene);
  const box = scene.add.container(0, 0);
  c.add(box);

  const lines = day.news.length + (scene.dayIndex === 0 ? 1 : 0);
  const row = lines > 2 ? 62 : 74;
  const h = 226 + lines * row;
  box.add(panel(scene, CX, CY, 620, h));
  const top = CY - h / 2;
  box.add(text(scene, CX, top + 34, `DAY ${scene.dayIndex + 1} OF ${DAYS.length}`, 'h2', { fontSize: '22px', color: '#ff5a36' }).setOrigin(0.5));
  box.add(text(scene, CX, top + 74, day.name, 'h1').setOrigin(0.5));

  let y = top + 130;
  box.add(text(scene, CX, y - 10, scene.dayIndex === 0 ? 'HOW TO HELP' : 'NEW TODAY', 'small', { fontStyle: '700', color: '#1d8fc2' }).setOrigin(0.5));
  y += 26;
  for (const item of day.news) {
    box.add(icon(scene, CX - 250, y + 18, item.icon, 46));
    box.add(text(scene, CX - 212, y + 18, item.text, 'body', { fontSize: '18px', wordWrap: { width: 450 } }).setOrigin(0, 0.5));
    y += row;
  }
  if (scene.dayIndex === 0) {
    box.add(icon(scene, CX - 250, y + 18, 'lifeguard-run', 46));
    box.add(text(scene, CX - 212, y + 18, 'Move with WASD or the arrow keys. Press SHIFT to dash. Keep the Fun Meter up until sunset!', 'body', { fontSize: '18px', wordWrap: { width: 450 } }).setOrigin(0, 0.5));
  }

  const start = button(scene, CX, top + h - 50, 'START DAY', () => {
    group.destroy();
    scene.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => c.destroy() });
    onStart();
  }, { w: 230 });
  box.add(start);
  const group = new ButtonGroup(scene, [start]);
  slideIn(scene, box);
}

// End-of-day results with stars.
export function showResults(scene, stars) {
  const c = overlay(scene);
  const box = scene.add.container(0, 0);
  c.add(box);
  const last = scene.dayIndex + 1 >= DAYS.length;
  const h = 470;
  const top = CY - h / 2;
  box.add(panel(scene, CX, CY, 580, h));
  box.add(text(scene, CX, top + 40, `DAY ${scene.dayIndex + 1} COMPLETE!`, 'h1', { fontSize: '38px' }).setOrigin(0.5));
  box.add(text(scene, CX, top + 78, DAYS[scene.dayIndex].name, 'body', { color: '#1d8fc2', fontStyle: '600' }).setOrigin(0.5));

  // Grey stars, then gold ones pop in one by one.
  for (let i = 0; i < 3; i++) {
    const x = CX + (i - 1) * 78;
    const y = top + 140 - (i === 1 ? 12 : 0);
    box.add(icon(scene, x, y, 'star', 64).setTint(0x40566a).setAlpha(0.5));
    if (i < stars) {
      const s = icon(scene, x, y, 'star', 64);
      const scale = s.scale;
      s.setScale(0);
      box.add(s);
      scene.tweens.add({
        targets: s, scale, delay: 350 + i * 300, duration: 350, ease: 'Back.Out',
        onStart: () => Sound.play(scene, 'star', { rate: 1 + i * 0.12 }),
      });
    }
  }

  const st = scene.stats;
  const rows = [
    ['Problems fixed', st.fixed],
    ['Problems missed', st.missed],
    ['Best combo', st.bestCombo],
    ['Fun at sunset', `${Math.round(scene.fun)}%`],
    ['Day score', scene.score.toLocaleString('en-US')],
    ['Summer total', scene.run.total.toLocaleString('en-US')],
  ];
  rows.forEach(([label, value], i) => {
    const y = top + 200 + i * 28;
    const bold = i === rows.length - 1;
    box.add(text(scene, CX - 170, y, label, 'body', { fontSize: '19px', fontStyle: bold ? '700' : '500' }).setOrigin(0, 0.5));
    box.add(text(scene, CX + 170, y, String(value), 'body', { fontSize: '19px', fontStyle: '700', color: bold ? '#ff5a36' : UI_COLORS.ink }).setOrigin(1, 0.5));
  });

  const by = top + h - 48;
  const blue = { w: 130, fontSize: 20, color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark };
  const next = button(scene, CX - 144, by, last ? 'FINISH SUMMER' : 'NEXT DAY', () => scene.nextDay(), { w: 220, fontSize: 22 });
  const retry = button(scene, CX + 45, by, 'RETRY', () => scene.retryDay(), blue);
  const menu = button(scene, CX + 189, by, 'MENU', () => scene.toMenu(), blue);
  box.add([next, retry, menu]);
  scene.screenGroup = new ButtonGroup(scene, [next, retry, menu], { columns: 3 });
  slideIn(scene, box);
}

// The Fun Meter ran out.
export function showGameOver(scene) {
  const c = overlay(scene);
  const box = scene.add.container(0, 0);
  c.add(box);
  const h = 340;
  const top = CY - h / 2;
  box.add(panel(scene, CX, CY, 540, h));
  const face = icon(scene, CX, top + 64, 'face-dizzy', 72);
  box.add(face);
  scene.tweens.add({ targets: face, angle: 12, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  box.add(text(scene, CX, top + 134, 'BEACH CLOSED!', 'h1').setOrigin(0.5));
  box.add(text(scene, CX, top + 178, 'The Fun Meter ran out. Everyone went home early.', 'body', { fontSize: '18px' }).setOrigin(0.5));
  box.add(text(scene, CX, top + 214, `Tip: ${pick(TIPS)}`, 'body', { fontSize: '17px', color: '#1d8fc2', fontStyle: '600', wordWrap: { width: 470 }, align: 'center' }).setOrigin(0.5));

  const by = top + h - 50;
  const retry = button(scene, CX - 80, by, 'TRY AGAIN', () => scene.retryDay(), { w: 210 });
  const menu = button(scene, CX + 110, by, 'MENU', () => scene.toMenu(), { w: 130, color: UI_COLORS.secondary, darkColor: UI_COLORS.secondaryDark });
  box.add([retry, menu]);
  new ButtonGroup(scene, [retry, menu], { columns: 2 });
  slideIn(scene, box);
}

// Between days: pick one of three upgrades that lasts the rest of the summer.
// Calls onPick(perk) once the player has chosen.
export function showPerkPick(scene, owned, onPick) {
  const choices = Phaser.Utils.Array.Shuffle(PERKS.filter((p) => !owned.includes(p.id))).slice(0, 3);
  if (!choices.length) { onPick(null); return; }
  const c = scene.add.container(0, 0).setDepth(DEPTH.overlay + 20);
  c.add(dimmer(scene, 0.75));
  const box = scene.add.container(0, 0);
  c.add(box);
  box.add(text(scene, CX, 70, 'PICK AN UPGRADE', 'logo', { fontSize: '50px', strokeThickness: 10 }).setOrigin(0.5));
  box.add(text(scene, CX, 118, 'It lasts for the rest of the summer.', 'hud', { fontSize: '20px' }).setOrigin(0.5));

  const buttons = choices.map((perk, i) => {
    const x = CX + (i - (choices.length - 1) / 2) * 250;
    const y = 290;
    box.add(panel(scene, x, y, 226, 270));
    const img = icon(scene, x, y - 78, perk.icon, 70);
    box.add(img);
    scene.tweens.add({ targets: img, y: y - 86, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: i * 200 });
    box.add(text(scene, x, y - 18, perk.name, 'h2', { fontSize: '24px', color: '#ff5a36' }).setOrigin(0.5));
    box.add(text(scene, x, y + 30, perk.text, 'body', { fontSize: '17px', align: 'center', wordWrap: { width: 196 } }).setOrigin(0.5));
    const b = button(scene, x, y + 100, 'PICK', () => {
      group.destroy();
      Sound.play(scene, 'star');
      scene.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => { c.destroy(); onPick(perk); } });
    }, { w: 150, h: 50, fontSize: 22 });
    box.add(b);
    return b;
  });
  const group = new ButtonGroup(scene, buttons, { columns: 3, start: 1 });
  slideIn(scene, box);
}
