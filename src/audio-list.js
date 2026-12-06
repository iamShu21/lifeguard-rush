// The game's sounds. Each key is a moment in the game that can play a sound.
//
// To add a sound: put the file in public/audio/ and write its path here,
// for example  fix: 'audio/fix.ogg'.  Keys left as null are simply silent,
// so the game works with any number of sounds filled in.
//
// Remember to add every sound's author and license to CREDITS.md.

export const AUDIO = {
  // menus
  click: null,          // pressing a button
  // gameplay
  fix: null,            // a problem fixed
  combo: null,          // combo goes up (played faster as the combo grows)
  miss: null,           // a problem was missed
  splash: null,         // jumping into the water
  grab: null,           // grabbing a drifting swimmer
  dash: null,           // dash
  whistle: null,        // the whistle
  gull: null,           // a seagull arrives
  reunite: null,        // a lost kid finds their parent
  flag: null,           // riptide flag planted
  countdown: null,      // 3, 2, 1 before a day starts
  go: null,             // GO!
  rush: null,           // Rush Hour starts
  // results
  win: null,            // day complete
  lose: null,           // beach closed
  star: null,           // each star on the results screen
  // loops
  music: null,          // background music, loops
  waves: null,          // ocean ambience, loops
};
