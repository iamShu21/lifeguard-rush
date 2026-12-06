import Phaser from 'phaser';
// Fonts, bundled with the game so it works offline (SIL Open Font License).
import '@fontsource/lilita-one/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import BeachScene from './scenes/BeachScene.js';
import PauseScene from './scenes/PauseScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import HowToScene from './scenes/HowToScene.js';
import CreditsScene from './scenes/CreditsScene.js';
import VictoryScene from './scenes/VictoryScene.js';

// Phaser draws text onto a canvas, so the fonts must finish loading first.
// If they take too long (slow connection), start anyway with backup fonts.
async function loadFonts() {
  const fonts = ['400 32px "Lilita One"', '500 20px "Fredoka"', '600 20px "Fredoka"', '700 20px "Fredoka"'];
  const timeout = new Promise((resolve) => { setTimeout(resolve, 3000); });
  try {
    await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), timeout]);
  } catch {
    // Use the backup fonts.
  }
}

loadFonts().then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,           // WebGL, or Canvas on very old browsers
    parent: 'game',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0c5a8c',
    physics: { default: 'arcade', arcade: { debug: false } },
    scale: {
      mode: Phaser.Scale.FIT,               // grow or shrink to fit the window
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: { activePointers: 3 },
    scene: [BootScene, TitleScene, BeachScene, PauseScene, SettingsScene, HowToScene, CreditsScene, VictoryScene],
  });
  // Handy for testing in the browser console: window.__game
  window.__game = game;
});
