# Type Great Hermes — Kid's Keyboard Adventure

A free and open-source (GNU GPLv3) browser typing adventure for ages 4–8 starring **Hermes**, an eccentric Northern English antique-shop typewriter brought to life in classic 1930s rubber-hose cartoon animation.

Type Great Hermes works with both a physical keyboard and its interactive on-screen mechanical keybed so early learners can explore letters, numbers, and simple words at their own pace — with instant key feedback, gentle progressive hints, celebratory cartoon SVG reveals, custom sound effects, selectable background music, and a warm, consistent Northern English voice across browsers and devices.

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

Instead of a hand-architected codebase or heavyweight build toolchain, every feature — from the SVG antique shop and rubber-hose animated hands down to the procedural synthesizer and local neural TTS integration — came together through conversational iteration, live audio/visual critiquing, and targeted verification scripts inside Antigravity.

---

## Design Philosophy & Learning Mechanics

### Calm Focus to Joyful Celebration
Young kids are easily overwhelmed by cluttered interfaces. Each challenge begins in a calm, high-contrast vintage monochrome shop so attention stays on the prompt card and the keyboard. Typing the right key triggers a radial sunburst reveal, confetti, a bespoke 1930s cartoon SVG illustration, custom Web Audio SFX, and punchy spoken praise by name.

Successes warm the entire antique shop cumulatively during a session without snapping back to greyscale on a slip (with **1-slip grace** per challenge before resetting the streak counter), building Hermes's playful groove across four excitement stages (`calm` → `warm` → `grooving` → `party`).

### Eccentric Northern English Antique Shop & Character Design
Hermes blends a vintage mint-green Hermes 3000 typewriter silhouette with classic 1930s rubber-hose animation:
- **Open, Expressive Face & Shopkeeper Flair**: Wide-set pie-cut eyes with curved ink brows and gaze-tracking pupils that follow the next target key, a wide cheerful grin, a burgundy polka-dot bow tie below the winged `HERMES` nameplate, and burnished brass hardware trim.
- **Cozy Antique & Curiosity Shop Counter**: Shelves packed with kid-spottable treasures — a brass gramophone, blue porcelain teapot, steaming striped mug of Yorkshire tea, mantel clock, ship in a glass bottle, hanging brass pocket watches, terrestrial globe, spyglass telescope, bellows camera, and leather curiosity suitcase — plus an interactive **brass counter service bell** you can click to ring!
- **Tactile Mechanical Keybed & Animated Hands**: A stepped 4-row keyboard (`0–9` number row + `A–Z` QWERTY with physical `F`/`J` locator bars) and foreground gloved rubber-hose hands that press keys, point out hints, and wave at high streaks.

### Frustration-Free Hints, Active Teaching & Milestones
- **Brass Bell Welcome & Returning-Player Shortcut**: First visits start with a friendly **"Ring the Bell to Enter!"** button so Web Audio unlocks cleanly before Hermes speaks his very first syllable; returning players jump straight back to *"Welcome back, …!"* on the Activity Picker (with a **Switch player** option).
- **Listen Again on Paper**: A speaker button in the top-right corner of the paper (or tapping the paper itself) replays the prompt, speaking both the full word and active target letter in Word Modes.
- **Wrong-Key Teaching**: When a child presses another letter or number key, Hermes gently names the key they tapped (*"Ooh, that's the letter X! Let's find the letter B."*) instead of just buzzing.
- **Progressive 5s / 10s / 15s Guide**: Optional immediate key highlight at `0s`, warm amber halo at `5s`, bouncing red arrow at `10s`, and Hermes's gloved hand gliding right to the target key at `15s`.
- **Alphabet Champion! Milestone**: Finishing `A → Z` in order awards a golden trophy modal, celebratory fanfare, and option to replay or pick another adventure.

### Startup Activities & Streamlined Main-Screen Controls
Right after greeting the player by name, Hermes asks both out loud and on screen what to work on today (clickable or selectable with keys `1`–`6`):
1. **The alphabet** (`A → Z` in order)
2. **Letters & Numbers (randomized)** (shuffled `A – Z` & `0 – 9`)
3. **3 Letter Words** (50 simple words)
4. **4 Letter Words** (30 simple words)
5. **5 Letter Words** (20 simple words curated for ages 4–8)
6. **All available words** (`3`-, `4`-, and `5`-letter words — 100 words total)

- **Main-Screen HUD Controls**:
  - Top-left quick toggles for **Mute Sound**, **Mute Music**, **Mute Voice** (speech bubble icon), and **Fast Mode** (fast-forward icon).
  - Top-right **In a row** / **Best** streak tracker and fullscreen toggle.
  - Bottom-right **Change Activity** button and **Settings** button.
- **Clean Settings Popover**:
  - **Shop Music** selector (*Hidden Agenda*, *George Street Shuffle*, *Fairytale Waltz*)
  - **Lowercase Pairs (`D d`)** toggle
  - **Calm Mode** (gentler motion & softened confetti) toggle
  - **Highlight Key Immediately** toggle
  - **Change Name** and **Next Prompt →** buttons

---

## Tech Stack & Architecture

- **Zero-Build Static Web App**: Plain semantic HTML5 ([`index.html`](index.html)), layered modern CSS ([`css/styles.css`](css/styles.css) using `@layer`, custom properties, logical properties, Native Popover API, `<dialog>`, `prefers-reduced-motion`, and `forced-colors`), and vanilla ES/browser JavaScript ([`js/words.js`](js/words.js), [`js/illustrations.js`](js/illustrations.js), [`js/piper-tts.js`](js/piper-tts.js), [`js/audio.js`](js/audio.js), [`js/app.js`](js/app.js)).
- **100% Inline Cartoon SVG Artwork ([`js/illustrations.js`](js/illustrations.js), [`index.html`](index.html))**: 136 bespoke SVG reward scenes (26 alphabet critters/objects, 10 countable `0–9` woodland scenes, 50 three-letter, 30 four-letter, and 20 five-letter words) plus the full antique curiosity shop and animated Hermes rig.
- **Bundled Music & Web Audio SFX ([`js/audio.js`](js/audio.js), [`vendor/audio/`](vendor/audio/))**: Synthesizes mechanical key clacks, paper-feed carriage zips, typewriter & counter bells, gentle wrong-key buzzes, and 21 custom critter/object SFX alongside three `CC-BY 4.0` instrumental shop music tracks by Kevin MacLeod that loop seamlessly and duck smoothly beneath speech (with automatic procedural marimba fallback over `file://`).
- **Packaged Local Neural Voice Engine ([`js/piper-tts.js`](js/piper-tts.js) + [`vendor/piper-tts/`](vendor/piper-tts/))**:
  - Runs **Piper TTS** (`en_GB-northern_english_male-medium`, single-speaker 22.05 kHz VITS ONNX) 100% client-side via single-threaded **ONNX Runtime Web** WASM (`numThreads = 1`, `proxy = false` for static hosts) and **Phonemizer.js / eSpeak NG** so Hermes sounds identical across desktop and mobile browsers.
  - Uses Browser Cache API (`hermes-piper-v1`) so the voice model loads offline in milliseconds on repeat visits, ships **65 pre-rendered 22.05 kHz MP3 clips** in [`vendor/piper-tts/clips/`](vendor/piper-tts/clips/) for instant response, and adjusts Fast Mode speech pace natively via Piper `length_scale` at constant 1.0× pitch.

### Repository Layout

```text
.
├── index.html                  # App shell, SVG antique shop & Hermes rig, Settings & Modals
├── css/
│   └── styles.css              # Layered styling, animations, responsive keybed & calm/portrait modes
├── js/
│   ├── words.js                # WORD_BANK (A–Z, 0–9 woodland numbers, 50×3-, 30×4- & 20×5-letter words)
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

1. **Initial Prototype (`2026-11-08`)** — Core typing loop, `0–9` number row, initial 3-letter words, 5s/10s hints, vintage typewriter chassis with eye-tracking pupils, and Fast Mode.
2. **Voice Personality & 80-Word Dictionary (`2026-11-11` – `2026-11-12`)** — 16 personalized post-answer affirmations and expansion to 50 three-letter + 30 four-letter illustrated words.
3. **FOSS Release & Animated Hands (`2026-11-13`)** — Published under GNU GPLv3 with GitHub Pages deployment, foreground gloved rubber-hose hands, player name prompt with `Y` / `N` confirmation, progressive colour bloom, and max-combo waving.
4. **Unified Packaged Piper Neural Voice (`2026-11-23`)** — Replaced inconsistent OS Web Speech with packaged Piper `en_GB-northern_english_male-medium` (`onnxruntime-web` + `phonemizer.js` + 65 pre-rendered MP3 clips) for identical voice consistency across devices.
5. **Antique Shop Redesign, 5-Letter Words & Child-UX Polish (`2026-12-08`)** — Added 20 illustrated 5-letter words (100 words total), Northern English antique & curiosity shop setting with shopkeeper bow tie and clickable counter bell, 3 bundled CC-BY 4.0 music tracks by Kevin MacLeod, brass-bell audio unlock & returning-player shortcut, wrong-key letter teaching, 1-slip streak grace with cumulative room warmth, Lowercase Pairs, Calm Mode, Alphabet Champion celebration, Cache API voice caching, and streamlined main-screen controls (Voice Mute, Fast Mode, and Change Activity).

---

## Running Locally & Deployment

Because browsers require HTTP(S) to load ES modules, `fetch()` assets, and WebAssembly binaries inside `vendor/piper-tts/`, serve the project root with any static HTTP server rather than opening `index.html` directly over `file://`:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

To host your own fork, push to `main` — [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) deploys the repository directly to GitHub Pages with no build step.

---

## Feedback, License & Third-Party Credits

- **License**: Distributed under the **GNU General Public License v3.0** — see [`LICENSE`](LICENSE).
- **Feedback**: If you are a parent, teacher, or educator using Type Great Hermes with children, please open an issue or share feedback on what works (or trips kids up) on real devices and keyboards!
- **Packaged Voice Credits**:
  - **[Piper TTS](https://github.com/rhasspy/piper)** & **[`rhasspy/piper-voices`](https://huggingface.co/rhasspy/piper-voices)** (`en_GB-northern_english_male-medium`, MIT License; dataset: [OpenSLR 83](http://www.openslr.org/83/), CC-BY-SA 4.0 International)
  - **[ONNX Runtime Web](https://github.com/microsoft/onnxruntime)** (MIT License — Copyright © Microsoft Corporation)
  - **[Phonemizer.js](https://github.com/xenova/phonemizer.js)** (Apache License 2.0 — Xenova) & **[eSpeak NG](https://github.com/espeak-ng/espeak-ng)** (GNU GPLv3)
- **Background Music Credits**:
  - **Kevin MacLeod** ([incompetech.com](https://incompetech.com/)): *"Hidden Agenda"*, *"George Street Shuffle"*, and *"Fairytale Waltz"* — licensed under Creative Commons: By Attribution 4.0 License ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

Full component inventories, modification notes, and verbatim third-party license texts are documented in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`vendor/piper-tts/LICENSE.md`](vendor/piper-tts/LICENSE.md).
