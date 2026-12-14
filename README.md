# PixelCrush: The Loyalty Test

A flirty pixel-art loyalty test you make for your partner and send as a link. They play it on their phone, and **every answer comes back to you live**. It ends with your big question ("Will you be my Valentine?") and a certificate they'll want to share.

- **Put it online:** [DEPLOY.md](DEPLOY.md) (step by step, no coding)
- **Sell it:** [LAUNCH.md](LAUNCH.md) (Valentine's 2027 campaign plan)

## How it works

1. **The buyer makes a test** at `/create` (free, no account): two pixel characters, then the rounds. Every round comes pre-filled with ideas they can keep, edit or replace.
2. **They preview it for free**, then unlock it for **$12** on Gumroad. The page unlocks by itself after payment, or they paste the license key.
3. **They send the link** (WhatsApp button, copy, or share sheet). The link preview shows the couple under a **LOYALTY TEST** banner.
4. **The partner plays.** The first screen tells them every answer goes to the buyer.
5. **The buyer watches their private results page** (`/s/…`) fill up live: every answer, how long they hesitated, the points lost and the final score.
6. **At the end the partner gets a "Test {name} back 😏" button**, which opens the builder with the roles swapped. That's the viral loop.

### The rounds

| Round | What happens | Points lost |
| --- | --- | --- |
| Oath | Hold the heart to swear to answer honestly | – |
| 📱 The phone check | Three notifications: you, the ex, the crush. Which do they open first? Then the ex texts again: block, leave on read, or reply | ex first −12, crush first −8, read −4, reply −15 |
| ⚡ Choose. Fast. | "You or a free trip to Paris?" in 5 seconds | the other option −7, the crush −9, time up −5, slow −3 |
| 🧠 Do you even know me? | Your quiz: one right answer, one or two wrong ones | wrong −5 |
| 🚨 Lie detector | Yes/no confessions. The pixel machine flags some NO answers **at random**, for fun (this is disclosed) | flag −4 |
| 🐛 Would you still love me if… | "…I was a worm?" | "no" −6 |
| Verdict | The score counts down from 100% (never below 35%) to a title: CERTIFIED LOYAL 💯, LOYAL (MOSTLY) 😇, LOYAL… BUT SUSPICIOUS 🤨, UNDER INVESTIGATION 🕵️ or WE NEED TO TALK 😤 | – |
| 💘 The question | Your big question, with a NO button that runs away | – |
| Finale | Your last note and the certificate | – |

The scoring lives in `src/shared/answers.ts` and is shared by the browser and the server, so the results page and the game always agree.

**Honesty built in:** the player is told up front that answers are sent, and the phone, the ex and the lie detector are clearly a game. The results page and the FAQ say the lie detector is random. No real messages are read or sent.

## Run it on your computer

You need **Node.js 22** once (the "LTS" installer from nodejs.org).

1. Download the repository (green **Code** button → **Download ZIP**, then unzip it) or `git clone` it.
2. Open a terminal in the project folder. On Windows: open the folder, click the address bar, type `cmd`, press Enter. On a Mac: right-click the folder → **New Terminal at Folder**.
3. Install the dependencies (first time only):

   ```bash
   npm install
   ```

4. Start the local site:

   ```bash
   npm run dev
   ```

5. Open **http://localhost:5173**.

The local site runs the real backend too: tests are saved in `.dev-data/kv.json`. To unlock a test locally, use the license key **`PIXEL-TEST-KEY`**.

**On your phone:** while `npm run dev` runs, the terminal shows a **Network** address like `http://192.168.1.23:5173/`. Open it on a phone on the same Wi-Fi.

## Useful links (locally or on your live site)

| Link | What it shows |
| --- | --- |
| `/` | Landing page; `/?lang=ar` for Arabic |
| `/create` | The builder |
| `/demo` | A sample test you can play; `?lang=ar` for Arabic |
| `/demo?record=1` | 9:16 record mode: tap once and it plays itself, for screen recordings |
| `/demo?auto=1` | Plays itself straight away (used on the landing page) |
| `/demo?at=tot` | Jump to a round: `phone`, `tot`, `quiz`, `lie`, `still`, `verdict`, `question` |
| `/demo?theme=proposal` | Themes: `valentine`, `proposal`, `anniversary` |
| `/g/<id>` | A real test (what the partner opens) |
| `/s/<statusId>` | The buyer's private live results page |
| `/og/demo.png` | The link-preview picture (`/og/<id>.png` for a real test) |
| `/privacy`, `/terms`, `/refund` | Legal pages (EN/AR) |

## Commands

```bash
npm run dev        # local site + backend, with hot reload
npm run build      # type-check + production build into dist/
npm run preview    # production build on Cloudflare's own runtime (wrangler), port 8788
npm run typecheck  # TypeScript only
```

## What to change where

| I want to change… | File |
| --- | --- |
| Price, contact email, refund days | `src/site/brand.ts` (the price must match Gumroad) |
| Pre-filled ideas (EN/AR) | `src/shared/presets.ts` |
| Points lost per answer, the score floor, the titles' thresholds | `src/shared/answers.ts` |
| Game text (EN/AR, gendered Arabic) | `src/shared/i18n.ts` and `src/shared/themes.ts` |
| Landing page text | `src/site/home-strings.ts` |
| Builder text | `src/site/strings.ts` |
| Results page text | `src/pages/status.ts` (the `REPORT` table) |
| Privacy / terms / refund text | `src/site/legal.ts` |
| Link-preview wording | `src/shared/share.ts` |

## How it's built

- **Front end:** Vite + TypeScript, no framework. The game is plain HTML/CSS with one canvas for effects. All art is drawn in code (pixel characters, hearts, the world) and the chiptune music is synthesised live (`src/game/audio`). There are no image or audio files, and nothing is copied from another game.
- **Fonts:** Press Start 2P, VT323 and Cairo (all OFL), self-hosted.
- **Back end:** Cloudflare Pages Functions in `functions/`, storage in Workers KV (binding `GAMES`).
  - `POST /api/games`, `PUT /api/games/:id`: save a test. Text is cleaned and length-limited by `sanitizeConfig`.
  - `POST /api/unlock`: check a Gumroad license key (one key unlocks one test).
  - `POST /api/gumroad-ping`: Gumroad calls this after a sale, so the test unlocks itself.
  - `POST /api/answer`: the partner's progress and answers, validated and capped on the server.
  - `GET /api/status/:sid`: the results page data.
  - `/g/:id`, `/s/:sid`, `/demo`: the pages, with the link-preview tags filled in on the server.
  - `/og/:id.png`: the link-preview picture, drawn on the server.
- **Safety:** user text is cleaned on the server and only ever inserted as text, never as HTML. There are per-IP rate limits and a strict Content-Security-Policy (`public/_headers`, `functions/_lib/page.ts`). Edit tokens stay in the buyer's browser, license keys are stored only as hashes, and unpaid tests are deleted after 60 days.
- **Size:** about 520 KB for the whole site. The game page is about 17 KB of gzipped JavaScript plus fonts.

## Known limits

- **"Live" can lag:** Workers KV is eventually consistent, so the results page can be up to about a minute behind when the buyer and partner are far apart. Usually it's a few seconds.
- **Refunds don't lock the test by themselves.** See DEPLOY.md → "If something goes wrong".
- **Free Cloudflare plan:** about 75–100 played tests a day. Upgrade to Workers Paid ($5/month) before a big push (DEPLOY.md, Part G).
