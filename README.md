# Type Great Hermes — Kid's Keyboard Adventure

A free and open-source (GNU GPLv3) browser typing adventure for young learners starring **Hermes**, a friendly 1930s rubber-hose cartoon typewriter in a cozy Northern English antique & curiosity shop.

Type Great Hermes works with both a real hardware keyboard and its on-screen mechanical keybed so toddlers and early learners can explore letters, numbers, and first words at their own pace with gentle hints, celebratory cartoon illustrations, custom procedural sound effects, and a consistent character voice across devices.

---

## Origin Story: Why This Exists

### The Booster-Seat Keyboard
Type Great Hermes was inspired by my son finding an old wireless keyboard in the back of my car, pulling it into his booster seat, and immediately starting to press keys while saying the letters and numbers out loud. Watching how naturally kids gravitate toward real tactile keys when there is zero pressure made me want a playful, uncluttered keyboard playground made just for him.

### Why Early Typing Matters
One of the greatest wins of my own formal education was being given daily typing training in high school. I may handwrite like a drunk toddler, but to this day I maintain a **120 WPM** typing speed and high accuracy without thinking about it or practicing — purely because I learned that discipline early enough for it to become muscle memory. Giving kids a joyful, low-friction way to make friends with a QWERTY layout early on feels like a small head start that compounds for life.

### Built for Parents & Educators (FOSS)
This project is released as **Free and Open-Source Software (GNU GPLv3)** in the hope that other parents, teachers, and early-childhood educators find it useful at home or in the classroom. If you try it with your kids or students, feedback, bug reports, device quirks, and ideas for improvement are warmly welcome.

---

## 100% Vibecoded Methodology

I am **not a software engineer**. Type Great Hermes is a **100% vibecoded** project built iteratively using **Google Antigravity** as the development harness paired with a **mixture of Google and non-Google LLMs**.

Instead of a hand-architected codebase or heavyweight build toolchain, every feature — from the SVG typewriter chassis and rubber-hose animated hands down to the procedural synthesizer and local neural TTS integration — came together through conversational iteration, live audio/visual critiquing, and targeted verification scripts inside Antigravity.

---

## Design Philosophy & Learning Mechanics

### Calm Focus to Joyful Celebration
Young kids are easily overwhelmed by noisy UIs. Each challenge begins inside a calm, high-contrast antique shop so the child's attention stays on the prompt card and the typewriter keys. Pressing the right key triggers a radial colour burst, confetti, a bespoke 1930s cartoon illustration, custom per-item Web Audio sound effects, and short Northern English shopkeeper praise by name. Room colour warms cumulatively during the session without resetting on a single slip (with 1-slip grace before resetting the streak counter), building across four excitement stages (`calm` → `warm` → `grooving` → `party`).

### Tactile Rubber-Hose Character Design
Hermes blends a vintage mint-green Hermes 3000 typewriter silhouette with classic 1930s rubber-hose animation and Northern English antique-shop charm:
- Wide-set 1930s pie-cut eyes under expressive comic brows, a jaunty tweed flat cap perched on his shoulder, a burgundy polka-dot shopkeeper bow tie, burnished brass trim, and a bright open smile — with gaze-tracking pupils that look toward the next target key.
- A cozy antique & curiosity shop counter and shelves filled with kid-spottable treasures (gramophone, porcelain teapot, steaming mug of Yorkshire tea, mantel clock, ship in a bottle, brass globe, spyglass telescope, leather curiosity suitcase, and a clickable brass counter service bell!).
- A stepped mechanical keybed (`0–9` number row + `A–Z` QWERTY rows) sized for young fingers, plus animated foreground gloved rubber-hose hands that reach for keys as they are pressed, wave at high streaks, and gently guide attention during hints.

### Frustration-Free Progressive Hints & Milestones
Kids shouldn't hit dead ends:
- **Immediate Highlight (optional)** + **Listen Again** button right on the paper sheet (which speaks both the full word and active target letter).
- **Wrong-Key Teaching**: When a child presses another letter or number key, Hermes gently names the key they tapped before pointing back to the target.
- **5s / 10s / 15s Guide**: Key warms up to amber (`5s`), adds a bouncing red arrow (`10s`), and glides Hermes's gloved hand to the key (`15s`).
- **Alphabet Champion Celebration**: Finishing `A → Z` in order unlocks a golden trophy modal and celebratory fanfare.

### Practice Modes & Settings
On a first visit, tapping the brass shop bell button unlocks audio cleanly so Hermes welcomes the child from syllable one; returning players jump straight back to their personalised welcome *"Welcome back, …!"* Activity Picker (with a quick **Switch player** link). Right after startup, Hermes asks both out loud and on screen what to work on today (clickable or selectable with keys `1`–`7`), and you can switch anytime from the bottom-right **Settings** button (`#parent-options`):
- **7 Startup Activity Choices & Practice Modes**:
  - `The alphabet (in order)` (`A → Z`)
  - `Random letters` (shuffled `A – Z`)
  - `Numbers (0 – 9 Woodland)` (available in Settings) with matching countable critter/treasure badges
  - `Letters & Numbers` (`A – Z` & `0 – 9`)
  - `3-Letter Words (50 Words)`
  - `4-Letter Words (30 Words)`
  - `5-Letter Words (20 Words)` — simple words curated for ages 4–8
  - `All Available Words (100 Words)` — 3-, 4-, and 5-letter words organized across Animals, Everyday Objects & Food, Nature & World, and Action Verbs
- **Parent & Child Controls**: Fun Shuffle vs. In Order prompting, **Shop Music** selector (*Hidden Agenda*, *George Street Shuffle*, *Fairytale Waltz*), **Show Lowercase Pairs (`D d`)**, **Fast Mode**, **Calm Mode** (gentler motion), Happy Thinking Music toggle, Read Words Aloud toggle, Highlight Key Immediately toggle, **Change Activity**, **Change Your Name**, Skip (`Next Prompt →`), and a persistent live / best streak tracker.

---

## Tech Stack & Architecture

- **Zero-Build Static Web App**: Plain semantic HTML5 ([`index.html`](index.html)), modular CSS ([`css/styles.css`](css/styles.css)), and vanilla browser JavaScript ([`js/words.js`](js/words.js), [`js/illustrations.js`](js/illustrations.js), [`js/piper-tts.js`](js/piper-tts.js), [`js/audio.js`](js/audio.js), [`js/app.js`](js/app.js)) — no bundler, transpiler, or server runtime required.
- **Modern Web Platform CSS**: Organized with CSS `@layer`, custom properties, logical properties, Native Popover API (`popover="auto"`), `<dialog>`, and accessibility media support (`prefers-reduced-motion` and `forced-colors`), plus a subtle polite screen-reader live region (`#sr-announcer`).
- **100% Inline Cartoon SVG Artwork ([`js/illustrations.js`](js/illustrations.js), [`index.html`](index.html))**: Every character scene — 26 letters, 10 countable woodland number scenes (`0–9`), 50 three-letter words, 30 four-letter words, and 20 five-letter words (136 illustrated items total), plus Hermes himself and the antique curiosity shop — is crisp vector SVG artwork with bold `#181818` ink lines.
- **Procedural Web Audio Synthesizer & Bundled Shop Music ([`js/audio.js`](js/audio.js), [`vendor/audio/`](vendor/audio/))**: Synthesizes mechanical key clacks, paper-feed carriage returns, typewriter & counter bell dings, gentle "oops" buzzes, and 21 bespoke per-word/letter celebration SFX, paired with three selectable `CC-BY 4.0` instrumental tracks by Kevin MacLeod that loop seamlessly and duck smoothly whenever Hermes speaks (with an automatic procedural fallback over `file://`).
- **Packaged Local Neural Voice Engine ([`js/piper-tts.js`](js/piper-tts.js) + [`vendor/piper-tts/`](vendor/piper-tts/))**:
  - Device OS speech engines vary wildly across browsers and computers. To keep Hermes's warm Northern English shopkeeper voice 100% identical everywhere, the app packages **Piper TTS** (`en_GB-northern_english_male-medium`, single-speaker 22.05 kHz VITS neural voice), executed client-side via single-threaded **ONNX Runtime Web** WASM (`numThreads = 1`, `proxy = false` for static hosts without COOP/COEP headers) and **Phonemizer.js / eSpeak NG**, with Browser Cache API persistence (`hermes-piper-v1`) so repeat visits load offline in milliseconds.
  - Includes **65 pre-rendered 22.05 kHz mono MP3 clips** (`intro.mp3`, `ask-name.mp3`, `type-name.mp3`, `echo-a.mp3`–`echo-z.mp3`, `letter-a.mp3`–`letter-z.mp3`, and `num-0.mp3`–`num-9.mp3`) in [`vendor/piper-tts/clips/`](vendor/piper-tts/clips/) generated from the exact same Piper voice & loudness pipeline for instant playback, plus fast (~100–350 ms) live in-browser synthesis and debounced preloading for dynamic lines containing the child's name.
  - Plays all clips and live lines at uniform 1.0× pitch (adjusting Fast Mode pacing natively via Piper's `length_scale`) and never falls back mid-session to mismatched OS voices.

### Repository Layout

```text
.
├── index.html                  # App shell, SVG antique shop, Hermes rig, Settings & Startup/Champion modal
├── css/
│   └── styles.css              # Layered styling, animations, responsive keybed & calm/portrait modes
├── js/
│   ├── words.js                # WORD_BANK (letters, 0–9 woodland numbers, 50×3-, 30×4- & 20×5-letter words)
│   ├── illustrations.js        # 136 inline 1930s cartoon SVG illustrations
│   ├── piper-tts.js            # Packaged Piper VITS / ONNX Runtime Web / Phonemizer + Cache API engine
│   ├── audio.js                # Procedural Web Audio SFX, bundled music loop, speech queue & ducking
│   └── app.js                  # Game loop, progressive hints, rubber-hose hands & streak tracking
├── vendor/
│   ├── audio/                  # 3 bundled CC-BY 4.0 instrumental shop music MP3s (Kevin MacLeod)
│   └── piper-tts/              # Packaged Piper Northern English Male ONNX, ORT WASM, Phonemizer & 65 MP3 clips
├── THIRD_PARTY_NOTICES.md      # Full upstream credits, modification notes & third-party license texts
├── LICENSE                     # GNU General Public License v3.0
└── .github/workflows/
    └── deploy.yml              # Static GitHub Pages deployment workflow
```

---

## Brief History of Features & Changes

Looking through the git history shows how quickly the app evolved from a single evening experiment into a full learning playground:

1. **Initial Prototype (`2026-11-08`)**
   - **`d7bafbb`**: Initial commit with the core kids typing loop and onscreen keyboard.
   - **`f99926d` – `27e1f09`**: Added the permanent `0–9` number row, initial 3-letter words, 5s/10s progressive hints, kid-friendly key scaling, looping procedural thinking music, a sculpted vintage typewriter chassis with stepped keys, and **Fast Mode** to trim post-answer wait times.
   - **`74be1b2`**: Redesigned Hermes with a whiskered muzzle, mechanical pill keys, and wide-set eye tracking following the target key.
2. **Voice Personality & 80-Word Illustrated Dictionary (`2026-11-11` – `2026-11-12`)**
   - **`e4f8436` – `8c81f25`**: Tuned Hermes's cheerful voice and letter echoing, then added 16 varied post-answer voice affirmations (10 personalized with the player's name).
   - **`cb09deb` – `9adfe32`**: Expanded the vocabulary into a structured `WORD_BANK` of **50 three-letter words** and **30 four-letter words**, accompanied by bespoke 1930s cartoon SVG illustrations for all 47 newly added words (with Parent Options visual cleanup in `644c4fd`).
3. **Open-Source Release, Rubber-Hose Hands & Personalization (`2026-11-13`)**
   - **`230b8c4` – `16a589e`**: Published under **GNU GPLv3** (`LICENSE`) with automatic static deployment to **GitHub Pages** (`.github/workflows/deploy.yml`).
   - **`ce51541` – `e44fe1c`**: Brought Hermes to life with animated foreground rubber-hose hands pressing keys and pointing to hints, a startup player-name prompt with spoken `Y` / `N` confirmation, mid-game name changes, progressive background colour stages, and max-combo hand waving.
4. **Scholar Hermes, Woodland Numbers & Packaged Neural TTS (`2026-11-13` – `2026-11-14`)**
   - **`804fa00` – `96cea1e`**: Upgraded the scene to **Scholar Hermes** in a candlelit book-lined study with **Woodland Numbers (`0–9`)** featuring countable creatures/objects and an "In a row" / "Best" streak counter HUD.
   - **Packaged Local Neural Voice (`Piper GB Northern English Male`)**: Replaced inconsistent OS Web Speech and earlier prototype TTS with a unified client-side **Piper VITS** pipeline (`en_GB-northern_english_male-medium` + `onnxruntime-web` + `phonemizer.js` / eSpeak NG + 65 pre-rendered MP3 clips), uniform loudness/pitch across every welcome and gameplay line, and a clearly labeled bottom-right **Settings** button.

---

## Running Locally & Deployment

Because browsers require HTTP(S) to load ES modules, `fetch()` assets, and WebAssembly binaries inside `vendor/piper-tts/`, serve the project root with any static HTTP server rather than opening `index.html` directly over `file://`:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000` in your browser (note that browser autoplay rules require one key press or click/tap before voice and music begin).

To host your own fork, push to `main` — [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) deploys the repository directly to GitHub Pages with no build step.

---

## Feedback, License & Third-Party Credits

- **License**: Distributed under the **GNU General Public License v3.0** — see [`LICENSE`](LICENSE).
- **Feedback**: If you are a parent, teacher, or educator using Type Great Hermes with children, please open an issue or share feedback on what works (or trips kids up) on real devices and keyboards!
- **Packaged Voice Credits**: Hermes's client-side voice is powered by:
  - **[Piper TTS](https://github.com/rhasspy/piper)** & **[`rhasspy/piper-voices`](https://huggingface.co/rhasspy/piper-voices)** (`en_GB-northern_english_male-medium`, MIT License; dataset: [OpenSLR 83](http://www.openslr.org/83/), CC-BY-SA 4.0 International)
  - **[ONNX Runtime Web](https://github.com/microsoft/onnxruntime)** (MIT License — Copyright © Microsoft Corporation)
  - **[Phonemizer.js](https://github.com/xenova/phonemizer.js)** (Apache License 2.0 — Xenova) & **[eSpeak NG](https://github.com/espeak-ng/espeak-ng)** (GNU GPLv3)

- **Background Music Credits**: Three `CC-BY 4.0` tracks by **Kevin MacLeod** ([incompetech.com](https://incompetech.com/)): *"Hidden Agenda"*, *"George Street Shuffle"*, and *"Fairytale Waltz"* (silence-trimmed and loudness-normalized).

Full component inventories, modification notes, and verbatim third-party license texts are documented in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`vendor/piper-tts/LICENSE.md`](vendor/piper-tts/LICENSE.md).
