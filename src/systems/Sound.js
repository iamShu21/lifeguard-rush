import { AUDIO } from '../audio-list.js';
import { Save } from './Save.js';

// A small wrapper around Phaser's sound system. It quietly skips any sound
// that has no file yet (see src/audio-list.js), and applies the volume
// settings from the Settings menu.

export function loadAudio(scene) {
  for (const [key, file] of Object.entries(AUDIO)) {
    if (file) scene.load.audio(key, file);
  }
}

const has = (scene, key) => scene.cache.audio.exists(key);

export const Sound = {
  // Play a one-off sound effect. opts: { volume, rate }
  play(scene, key, opts = {}) {
    if (!has(scene, key)) return;
    scene.sound.play(key, {
      volume: (opts.volume ?? 1) * Save.get('sfx'),
      rate: opts.rate ?? 1,
    });
  },

  // Start a looping track (music or ambience) if it isn't already playing.
  // Loops live on the game's global sound manager, so they keep playing
  // when the scene changes.
  loop(scene, key, base = 1) {
    if (!has(scene, key)) return;
    const existing = scene.sound.get(key);
    if (existing?.isPlaying) return;
    const volume = base * Save.get(key === 'music' ? 'music' : 'sfx');
    (existing ?? scene.sound.add(key, { loop: true })).play({ volume, loop: true });
  },

  // Re-apply volumes after the player changes a setting.
  refresh(scene) {
    scene.sound.get('music')?.setVolume(Save.get('music'));
    scene.sound.get('waves')?.setVolume(0.6 * Save.get('sfx'));
  },
};
