# Lifeguard Rush

A summertime beach game made for **CSD Game Jamathon 2.0** (theme: "Summertime").

You are the only lifeguard on a packed beach. Hand out sunscreen, rescue drifting
swimmers, chase off snack-stealing seagulls, walk lost kids back to their parents
and flag dangerous riptides. Keep the beach's Fun Meter up until sunset, five days
in a row, to save the summer.

Built with [Phaser 3](https://phaser.io) (JavaScript) and [Vite](https://vitejs.dev).
Runs in any modern web browser (WebGL), on a computer or a phone.

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag on the left side of the screen |
| Help (sunscreen, rescue, take a kid's hand, plant a flag) | SPACE | HELP button |
| Dash | SHIFT | DASH button |
| Whistle (scares every seagull, 15 second cooldown) | Q | Whistle button |
| Pause | ESC or P | Pause button, top right |

Menus work with the mouse, a finger, or the arrow keys plus ENTER.

Every problem shows a timer bubble. Fix it before the bubble runs out, or the beach loses Fun.

| Problem | What to do |
| --- | --- |
| Sunburn | Walk up to the sunbather and press SPACE |
| Drifting swimmer | Swim out, tap SPACE quickly, then carry them back to the sand |
| Seagull (from Day 2) | Run into it, or press Q to blow the whistle |
| Lost kid (from Day 3) | Press SPACE to take their hand, then walk them to their worried parent |
| Riptide (from Day 4) | Stand on the glowing spot on the sand in front of it and press SPACE to plant a flag |

Fast fixes earn a speed bonus. Fix problems back to back for a combo of up to x5.
The end of each day is Rush Hour, with double points. Each day gives up to 3 stars,
and finishing a day unlocks the next one.

**Revive mini-game.** After you carry a swimmer back to the sand, a needle swings along a bar.
Press SPACE while it is in the green zone for a perfect revive and bonus points.

**Special events.** Part way through each day something different happens:

| Event | What to do |
| --- | --- |
| Treasure Hunt (Day 1) | Dig up the sparkly spots on the sand with SPACE before time runs out |
| Ice Cream Truck (Day 2) | Grab an ice cream at the truck and bring it to each sunbather who asks |
| Shark Alert (Day 3) | Swim to every swimmer and press SPACE to send them to the sand before the shark comes in |
| Boat in Trouble (Day 4) | Swim close to the sailor, throw the rope with a well-timed SPACE, then tow them to the sand |
| Summer Festival (Day 5) | Ice cream, a shark and a boat, all in one day |

**Upgrades.** After each day, pick one of three upgrades that lasts for the rest of the summer:
faster swimming or running, more dashes, a faster whistle, stronger arms, more time on every problem,
longer combos, more Fun per fix, or a lucky clover. Each summer plays a little differently.

| Day | Name | Length | New today |
| --- | --- | --- | --- |
| 1 | Opening Day | 75 s | Sunburn and drifting swimmers, Treasure Hunt |
| 2 | Snack Attack | 85 s | Seagulls and the whistle, Ice Cream Truck |
| 3 | Family Day | 95 s | Lost kids, Shark Alert |
| 4 | Rough Waters | 100 s | Riptides, Boat in Trouble |
| 5 | Summer Festival | 110 s | Everything at once, three events, longer Rush Hour |

Progress, best score, stars and settings are saved in the browser.

## Running it on your computer

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. In this folder, run `npm install` once.
3. Run `npm run dev` and open the address it prints (usually http://localhost:5173).
   The page reloads by itself whenever a file changes.

## Making the web build for itch.io

Run `npm run build`. The finished game is in the `dist/` folder.
Zip the **contents** of `dist/` (so `index.html` is at the top of the zip) and upload that
as an HTML game. To try the build first, run `npm run preview`.

## Adding sound and music

Every sound and the music are made by code with the Web Audio API in `src/systems/Synth.js`,
so the game needs no audio files. Each sound effect is a short recipe there that you can tweak.
To replace one with a real recording:

1. Put the sound files (`.ogg` or `.mp3`) in `public/audio/`.
2. Open `src/audio-list.js` and write each file's path next to the moment it belongs to,
   for example `fix: 'audio/fix.ogg',`. Anything left as `null` uses the code-made sound.
3. Add each sound's author and license to [CREDITS.md](CREDITS.md).

Good free sources: [Kenney](https://kenney.nl/assets?q=audio) (CC0), or make your own with
[jsfxr](https://sfxr.me) and [BeepBox](https://www.beepbox.co).

## Changing the art

The characters, creatures, props and icons are Noto Emoji images (see [CREDITS.md](CREDITS.md)).
`scripts/extract-art.mjs` lists which emoji is used for each thing in the game.
Change a name there and run `npm run art` to rebuild `public/art/` and `src/art-list.js`.
The sand, water, towels, tower and menus are drawn by code in `src/world/BeachWorld.js`,
`src/scenes/BootScene.js` and `src/ui/`.

## How the code is organized

| File | What it does |
| --- | --- |
| `src/main.js` | Loads the fonts, then starts Phaser with the list of scenes |
| `src/config.js` | All tuning numbers in one place: speeds, timers, points, beach layout, the five days, special events, upgrades |
| `src/scenes/BootScene.js` | Loading bar; loads the art and sound and draws the simple textures |
| `src/scenes/TitleScene.js` | Main menu and the Choose a Day screen |
| `src/scenes/BeachScene.js` | One beach day: spawning problems, helping, combos, Fun Meter, score, Rush Hour, sunset |
| `src/scenes/PauseScene.js` | Pause menu |
| `src/scenes/SettingsScene.js` | Volume, screen shake and reset progress |
| `src/scenes/HowToScene.js` | How to play |
| `src/scenes/CreditsScene.js` | Credits |
| `src/scenes/VictoryScene.js` | End of summer celebration and best score |
| `src/world/BeachWorld.js` | The beach itself: water, waves, sand, palms, boats, dolphins, crabs |
| `src/objects/Player.js` | The lifeguard: moving, swimming, dashing |
| `src/objects/Sunbather.js` | A sunbather on a towel, their mood and sunburn |
| `src/objects/Swimmer.js` | A swimmer who can drift out and be rescued |
| `src/objects/Seagull.js` | A seagull that steals snacks |
| `src/objects/Kid.js` | A lost kid who follows you home |
| `src/objects/Riptide.js` | A riptide and its warning flag |
| `src/objects/Marker.js` | The timer bubble over each problem |
| `src/objects/Specials.js` | The special events: Treasure Hunt, Ice Cream Truck, Shark Alert, Boat in Trouble |
| `src/ui/TimingMeter.js` | The swinging needle mini-game for revives and rope throws |
| `src/ui/Hud.js` | Fun Meter, day clock, score, combo and ability cooldowns |
| `src/ui/DayScreens.js` | Start of day card, results with stars, upgrade pick, Beach Closed screen |
| `src/ui/ui.js` | Shared text styles, panels and buttons |
| `src/systems/Controls.js` | Keyboard and touch controls |
| `src/systems/Save.js` | Saves progress and settings in the browser |
| `src/systems/Sound.js` | Plays sounds and music: a sound file if there is one, otherwise the code-made sound |
| `src/systems/Synth.js` | Makes every sound effect, the waves and the music with the Web Audio API |

## Credits

See [CREDITS.md](CREDITS.md) for all third-party assets and their licenses.
