# Credits and third-party assets

Required by the jam rules: every third-party asset must be credited and its license noted.
No AI-generated art, audio or visuals are used in this game. Copies of the licenses are in
the [licenses](licenses/) folder.

## Team

| Role | Name |
| --- | --- |
| Game design and development | Boss Shu |
| Programming help | Claude, an AI coding assistant (the jam rules allow AI help with code and debugging) |

## Art

| What | Author | License | Link |
| --- | --- | --- | --- |
| Characters, creatures, props and icons (Noto Emoji SVGs, used unchanged) | Google | Apache License 2.0 | https://github.com/googlefonts/noto-emoji |

The sand, water, waves, towels, lifeguard tower, menus and effects are simple shapes drawn
by the game's own code.

## Fonts

| Font | Author | License | Link |
| --- | --- | --- | --- |
| Lilita One (titles and buttons) | Juan Montoreano | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Lilita+One |
| Fredoka (text) | The Fredoka Project Authors | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Fredoka |

## Code libraries

| Name | Author | License | Link |
| --- | --- | --- | --- |
| Phaser 3.90.0 | Phaser Studio | MIT | https://phaser.io |
| Vite 5.4.19 (build tool) | Vite team | MIT | https://vitejs.dev |
| @iconify-json/noto (source of the Noto Emoji files) | Iconify | Apache License 2.0 (art) | https://github.com/iconify/icon-sets |
| @fontsource/lilita-one, @fontsource/fredoka (font packages) | Fontsource | OFL 1.1 (fonts) | https://fontsource.org |

## Sound and music

All sound effects, the ocean ambience and the background music are made by the game's own code
at runtime with the Web Audio API (`src/systems/Synth.js`). There are no sound files.
That code was written with help from Claude, an AI coding assistant.

If sound files are added to `public/audio/` later, list each one here with its author, license and link.
