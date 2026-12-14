# PixelCrush

A website where someone builds a tiny retro video game about their relationship and sends it to their partner as a gift. Launch theme: Valentine's Day.

**Status: Milestone 1 of 6.** The game is playable with a hardcoded sample couple: title screen, 3 levels, the big question, fireworks, the finale and music. The builder, paywall, backend and landing page come in the next milestones.

## Milestones

| # | What | Status |
| --- | --- | --- |
| M1 | Game playable locally with a hardcoded couple (3 levels, ending, music) | Done |
| M2 | Builder, character creator, live preview | Next |
| M3 | Cloudflare Functions + KV, Gumroad unlock, status page | |
| M4 | Landing page, /demo, record mode, Arabic + RTL, Open Graph, legal pages | |
| M5 | Deploy to Cloudflare Pages from GitHub | |
| M6 | Full QA on phones, both languages, paid/unpaid, refunds, long names, emojis | |

## File structure

```
index.html              Landing page (placeholder until M4)
game.html               The game page, served at /demo and /g/:id
vite.config.ts          Build config + the pretty URLs for local dev
public/                 Static files copied as-is (favicon; later _redirects, robots.txt)
dev/art.html            Dev-only sprite sheet viewer (not in the production build)
src/
  shared/               Plain data + logic shared by the browser and (in M3) the server
    config.ts           GameConfig type, length limits, sanitizer, memory-heart mapping
    palette.ts          Skin tones, hair/cloth colours, hair styles, outfits
    themes.ts           Theme data: colours, level looks, texts (add Birthday etc. here)
    i18n.ts             UI strings in English and Arabic (feminine/masculine forms)
    sample.ts           The demo couple (English and Arabic)
  game/
    index.ts            startGame(): boots Phaser + the HTML overlay
    context.ts          Per-play state: config, theme, strings, audio, options
    constants.ts        Physics and screen constants
    levels.ts           The 3 level layouts as data
    art/                Every sprite drawn in code (characters, hearts, ground, sky, decor)
    audio/              Web Audio chiptune synth + original songs as note data
    scenes/             Phaser scenes: Boot, Title, Level, Ending, shared backdrop
    ui/overlay.ts       HTML layer: title, HUD, memory cards, the YES/NO question, finale
  pages/                Entry scripts for each HTML page
  styles/               CSS (pixel buttons/cards, game overlay) and self-hosted fonts
functions/              (M3) Cloudflare Pages Functions: the API
```

No image or audio files: every sprite is generated from code at startup and the music is synthesized live, so everything is original and the whole game is ~360 KB to download.

## Run it on your computer

You need **Node.js 20 or newer** once: download the "LTS" installer from https://nodejs.org and click through it.

1. Download this repository (green **Code** button on GitHub, then **Download ZIP**, and unzip it), or `git clone` it.
2. Open a terminal in the project folder (on Windows: open the folder, click the address bar, type `cmd`, press Enter. On a Mac: right-click the folder in Finder, then **New Terminal at Folder**).
3. Install the dependencies (only the first time):

   ```bash
   npm install
   ```

4. Start the local server:

   ```bash
   npm run dev
   ```

5. Open **http://localhost:5173/demo** in your browser.

### Play it on your phone

While `npm run dev` is running, the terminal shows a **Network** address such as `http://192.168.1.23:5173/`. With your phone on the **same Wi-Fi**, open that address followed by `/demo` (for example `http://192.168.1.23:5173/demo`).

## Handy test links

| Link | What it does |
| --- | --- |
| `/demo` | The full game from the title screen |
| `/demo?lang=ar` | The Arabic sample couple, right-to-left |
| `/demo?auto=1` | The game plays itself (the base of the M4 record mode) |
| `/demo?level=2` | Start at level 2 (also `1`, `3`) |
| `/demo?level=end` | Jump straight to the question |
| `/demo?preview=1` | Free-preview behaviour: stops after level 1 |
| `/g/anything` | Same game page (will load a saved game in M3) |
| `/dev/art.html` | Every generated character look (dev only) |

## Commands

```bash
npm run dev        # local server with hot reload
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
```

## How the game works

- **Controls:** the player walks right automatically; tap anywhere (or Space / Up arrow) to jump, tap again in the air for a double jump. Taps just before landing and just after walking off a ledge still count.
- **Impossible to lose:** falling into a gap respawns you just before it, and after 2 falls at the same gap a bridge of hearts appears. Walking into a step shows a hint, then hops for you.
- **Hearts and memories:** each level has 5 hearts (15 total). The buyer writes up to 5 memories, so the memories ride on 5 special golden hearts spread across the levels (2 in level 1, 2 in level 2, 1 late in level 3); the other hearts are bonus hearts. Any heart you miss flies to you at the end of the level, so every memory is always shown.
- **Ending:** the NO button runs away from the mouse and from fingers, shrinks and changes its text, while YES grows. After 12 tries NO gives up and turns into a second YES.
