/**
 * Type Great Hermes — Main Game Controller
 * - Permanent 4-row Hermes keyboard (1-0 + QWERTY + Spacebar)
 * - Modes: Letters (A-Z), Numbers (0-9 Woodland), Both, and 3-Letter Words (+ Bonus JUMP)
 * - Progressive Timed Key Hints: 0s B&W pulse -> 5s Vibrant Colour Key -> 10s Bouncing Red Arrow -> 15s Hermes' Hand Glides Toward Key!
 * - Instant single-key response (no Enter/Return confirmation needed)
 */
(function () {
  const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const QWERTY_LETTER_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];
  // Hermes permanently features the number row as part of his character design!
  const ALL_KEY_ROWS = [NUMBER_ROW, ...QWERTY_LETTER_ROWS];

  // Standard QWERTY touch-typing hand halves (left half = left hand, right half = right hand)
  const LEFT_HAND_KEYS = new Set([
    '1', '2', '3', '4', '5',
    'Q', 'W', 'E', 'R', 'T',
    'A', 'S', 'D', 'F', 'G',
    'Z', 'X', 'C', 'V', 'B'
  ]);
  const RIGHT_HAND_KEYS = new Set([
    '6', '7', '8', '9', '0',
    'Y', 'U', 'I', 'O', 'P',
    'H', 'J', 'K', 'L',
    'N', 'M'
  ]);

  const VALID_MODES = ['letters', 'numbers', 'both', 'words', 'words3', 'words4', 'words5'];
  const STARTUP_ACTIVITIES = {
    'alphabet-order': { mode: 'letters', order: 'sequential' },
    'random-letters': { mode: 'letters', order: 'shuffle' },
    'letters-numbers': { mode: 'both', order: 'shuffle' },
    words3: { mode: 'words3', order: 'shuffle' },
    words4: { mode: 'words4', order: 'shuffle' },
    words5: { mode: 'words5', order: 'shuffle' },
    words: { mode: 'words', order: 'shuffle' }
  };
  const ACTIVITY_SHORTCUT_IDS = [
    'alphabet-order',
    'random-letters',
    'letters-numbers',
    'words3',
    'words4',
    'words5',
    'words'
  ];
  const COLOR_HINT_DELAY_MS = 5000;
  const RED_ARROW_DELAY_MS = 10000;
  const HAND_HINT_DELAY_MS = 15000;

  // TODO(player-name): Placeholder until the "enter your name" feature lands.
  // Replace with the saved player name; every voice line reads it via playerName().
  const PLACEHOLDER_PLAYER_NAME = 'John';

  const IGNORED_KEYS = new Set([
    'Shift',
    'CapsLock',
    'Control',
    'Alt',
    'Meta',
    'Fn',
    'FnLock',
    'Hyper',
    'Super',
    'OS',
    'Tab',
    'Escape',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'Insert',
    'ContextMenu',
    'Dead',
    'Unidentified',
    'AudioVolumeUp',
    'AudioVolumeDown',
    'AudioVolumeMute',
    'MediaPlayPause',
    'F1',
    'F2',
    'F3',
    'F4',
    'F5',
    'F6',
    'F7',
    'F8',
    'F9',
    'F10',
    'F11',
    'F12'
  ]);

  const CONFETTI_GLYPHS = ['★', '✦', '♪', '♫', '●', '■', '▲'];
  const CONFETTI_COLORS = [
    '#ff3b5c',
    '#ff9f1c',
    '#ffe03b',
    '#3dd668',
    '#34c6ff',
    '#a65cff',
    '#ff6ec7'
  ];

  // DOM References
  const body = document.body;
  const announcer = document.getElementById('sr-announcer');
  const sceneRig = document.getElementById('scene-rig');
  const promptPrefix = document.getElementById('prompt-prefix');
  const promptTarget = document.getElementById('prompt-target');
  const buzzFeedback = document.getElementById('buzz-feedback');
  const paperSheet = document.getElementById('paper-sheet');
  const paperReplayBtn = document.getElementById('paper-replay-btn');
  const paperSingleSvg = document.getElementById('paper-single-svg');
  const paperLetterText = document.getElementById('paper-letter-text');
  const paperLetterShadow = document.getElementById('paper-letter-shadow');
  const paperWordSlots = document.getElementById('paper-word-slots');
  const paperCountBadges = document.getElementById('paper-count-badges');
  const paperPhrase = document.getElementById('paper-phrase');
  const critterStage = document.getElementById('critter-stage');
  const calloutLeft = document.getElementById('callout-left');
  const calloutRight = document.getElementById('callout-right');
  const confettiLayer = document.getElementById('confetti-layer');
  const shopBellBtn = document.getElementById('shop-bell-btn');
  const counterBellGroup = document.getElementById('counter-bell-group');
  const voiceWarmupPill = document.getElementById('voice-warmup-pill');
  const hermesSvg = document.getElementById('hermes-svg');
  const eyeLeft = document.getElementById('eye-left');
  const eyeRight = document.getElementById('eye-right');
  const pupilLeft = document.getElementById('pupil-left');
  const pupilRight = document.getElementById('pupil-right');
  const armLeftHose = document.getElementById('arm-left-hose');
  const armLeftHighlight = document.getElementById('arm-left-highlight');
  const gloveLeftEl = document.getElementById('glove-left');
  const armRightHose = document.getElementById('arm-right-hose');
  const armRightHighlight = document.getElementById('arm-right-highlight');
  const gloveRightEl = document.getElementById('glove-right');
  const keysContainer = document.getElementById('typewriter-keys');
  const keyRowsMount = document.getElementById('key-rows-mount') || keysContainer;
  const keyRedArrow = document.getElementById('key-red-arrow');

  const soundBtn = document.getElementById('sound-toggle-btn');
  const musicBtn = document.getElementById('music-toggle-btn');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const streakPill = document.getElementById('streak-pill');
  const streakCountEl = document.getElementById('streak-count');
  const bestStreakPill = document.getElementById('best-streak-pill');
  const bestStreakCountEl = document.getElementById('best-streak-count');
  const optionsBtn = document.getElementById('options-btn');
  const optionsPopover = document.getElementById('parent-options');
  const modeSelect = document.getElementById('mode-select');
  const orderSelect = document.getElementById('order-select');
  const musicTrackSelect = document.getElementById('music-track-select');
  const lowercaseCheckbox = document.getElementById('lowercase-checkbox');
  const fastModeCheckbox = document.getElementById('fast-mode-checkbox');
  const calmModeCheckbox = document.getElementById('calm-mode-checkbox');
  const musicCheckbox = document.getElementById('music-checkbox');
  const voiceCheckbox = document.getElementById('voice-checkbox');
  const hintCheckbox = document.getElementById('hint-checkbox');
  const changeActivityBtn = document.getElementById('change-activity-btn');
  const skipBtn = document.getElementById('skip-letter-btn');

  const namePromptDialog = document.getElementById('name-prompt-dialog');
  const welcomeBellStep = document.getElementById('welcome-bell-step');
  const enterShopBtn = document.getElementById('enter-shop-btn');
  const nameEntryStep = document.getElementById('name-entry-step');
  const nameConfirmStep = document.getElementById('name-confirm-step');
  const activityPickerStep = document.getElementById('activity-picker-step');
  const activityTitlePrefix = document.getElementById('activity-title-prefix');
  const activityPlayerName = document.getElementById('activity-player-name');
  const activityTitleSuffix = document.getElementById('activity-title-suffix');
  const switchPlayerBtn = document.getElementById('switch-player-btn');
  const switchPlayerName = document.getElementById('switch-player-name');
  const activityOptionsGrid = document.getElementById('activity-options-grid');
  const alphabetChampionStep = document.getElementById('alphabet-champion-step');
  const championPlayerName = document.getElementById('champion-player-name');
  const championAgainBtn = document.getElementById('champion-again-btn');
  const championPickBtn = document.getElementById('champion-pick-btn');
  const nameEntryForm = document.getElementById('name-entry-form');
  const playerNameInput = document.getElementById('player-name-input');
  const nameEntryError = document.getElementById('name-entry-error');
  const nameConfirmValue = document.getElementById('name-confirm-value');
  const nameYesBtn = document.getElementById('name-yes-btn');
  const nameNoBtn = document.getElementById('name-no-btn');
  const changeNameBtn = document.getElementById('change-name-btn');

  // 0 = B&W, 1..10 = 10 intermediary colour stages, 11 = full colour parity
  const FULL_COLOR_STAGE_COUNT = 11;

  function randomStreakInterval() {
    return 3 + Math.floor(Math.random() * 3); // 3, 4, or 5 correct answers
  }

  // State
  const state = {
    phase: 'prompting', // 'prompting' | 'buzzing' | 'celebrating'
    mode: 'letters', // 'letters' | 'numbers' | 'both' | 'words' | 'words3' | 'words4' | 'words5'
    order: 'shuffle', // 'shuffle' | 'sequential'
    musicTrack: 'hidden-agenda',
    showLowercase: false,
    fastMode: false,
    calmMode: false,
    soundOn: true,
    musicOn: true,
    voiceOn: true,
    showHint: true,
    hasInteracted: false,
    warmthCount: 0,
    correctCount: 0,
    bestStreak: 0,
    hasResetStreak: false,
    isNewBestRun: false,
    nextStreakMentionAt: randomStreakInterval(),
    pendingStreakSpeechCount: 0,
    deck: [],
    seqIndex: 0,
    currentItem: null,
    charIndex: 0, // Active character index within currentItem.key (0..len-1)
    hintStage: 'bw', // 'bw' (0-5s) | 'color' (5-10s) | 'arrow' (10-15s) | 'hand' (15s+)
    wrongCountThisTurn: 0,
    buzzTimer: null,
    celebrateTimer: null,
    celebrateArmsTimer: null,
    celebrateStartedAt: 0,
    pendingAlphabetChampion: false,
    colorHintTimer: null,
    arrowHintTimer: null,
    handHintTimer: null,
    isInitialLoad: true,
    playerName: PLACEHOLDER_PLAYER_NAME,
    hasSavedPlayerName: false,
    namePromptPhase: 'welcome', // 'welcome' | 'entry' | 'confirm' | 'activity' | 'champion' | 'done'
    pendingPlayerName: '',
    hasGreeted: false,
    affirmationDeck: [],
    lastAffirmationIndex: -1,
    streakAffirmationDeck: [],
    lastStreakAffirmationIndex: -1
  };

  const keyButtonsByChar = new Map();
  const keySvgCoordsByChar = new Map();
  const keyPressTimers = new Map();
  let spacebarEl = null;
  let supportsDisplayTransition;

  /** Probe discrete display transition support (per modern-web-guidance) */
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (
      !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
      !document.body
    ) {
      supportsDisplayTransition = false;
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText =
      'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function showArrow() {
    if (!keyRedArrow) return;
    keyRedArrow.removeAttribute('data-closing');
    keyRedArrow.hidden = false;
  }

  async function hideArrow(immediate = false) {
    if (!keyRedArrow || keyRedArrow.hidden) return;
    if (immediate) {
      keyRedArrow.removeAttribute('data-closing');
      keyRedArrow.hidden = true;
      return;
    }
    if (canTransitionDisplay()) {
      keyRedArrow.hidden = true;
      return;
    }
    keyRedArrow.setAttribute('data-closing', '');
    const animations = keyRedArrow.getAnimations?.() || [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400))
      ]);
    }
    if (keyRedArrow.hasAttribute('data-closing')) {
      keyRedArrow.removeAttribute('data-closing');
      keyRedArrow.hidden = true;
    }
  }

  function syncFastModeUI() {
    body.classList.toggle('is-fast-mode', state.fastMode);
    if (fastModeCheckbox) {
      fastModeCheckbox.checked = state.fastMode;
    }
  }

  function syncCalmModeUI() {
    body.classList.toggle('is-calm-mode', state.calmMode);
    if (calmModeCheckbox) {
      calmModeCheckbox.checked = state.calmMode;
    }
  }

  function syncLowercaseUI() {
    if (lowercaseCheckbox) {
      lowercaseCheckbox.checked = state.showLowercase;
    }
  }

  function syncMusicTrackUI() {
    if (musicTrackSelect) {
      musicTrackSelect.value = state.musicTrack;
    }
    window.hermesAudio.setMusicTrack?.(state.musicTrack);
  }

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem('hermes_settings_v1') || '{}');
      if (saved.mode && VALID_MODES.includes(saved.mode)) {
        state.mode = saved.mode;
        modeSelect.value = saved.mode;
      }
      if (saved.order && ['shuffle', 'sequential'].includes(saved.order)) {
        state.order = saved.order;
        orderSelect.value = saved.order;
      }
      if (
        typeof saved.musicTrack === 'string' &&
        ['hidden-agenda', 'george-street-shuffle', 'fairytale-waltz'].includes(saved.musicTrack)
      ) {
        state.musicTrack = saved.musicTrack;
      }
      if (typeof saved.showLowercase === 'boolean') {
        state.showLowercase = saved.showLowercase;
      }
      if (typeof saved.fastMode === 'boolean') {
        state.fastMode = saved.fastMode;
      }
      if (typeof saved.calmMode === 'boolean') {
        state.calmMode = saved.calmMode;
      }
      if (typeof saved.soundOn === 'boolean') {
        state.soundOn = saved.soundOn;
      }
      if (typeof saved.musicOn === 'boolean') {
        state.musicOn = saved.musicOn;
      }
      if (typeof saved.voiceOn === 'boolean') {
        state.voiceOn = saved.voiceOn;
        voiceCheckbox.checked = saved.voiceOn;
      }
      if (typeof saved.showHint === 'boolean') {
        state.showHint = saved.showHint;
        hintCheckbox.checked = saved.showHint;
      }
      if (typeof saved.playerName === 'string' && saved.playerName.trim()) {
        state.playerName = saved.playerName.trim();
        state.hasSavedPlayerName = true;
      }
      if (Number.isInteger(saved.bestStreak) && saved.bestStreak > 0) {
        state.bestStreak = saved.bestStreak;
        state.hasResetStreak = true;
      }
    } catch (_) {
      // Ignore storage errors in private/file contexts
    }
    syncFastModeUI();
    syncCalmModeUI();
    syncLowercaseUI();
    syncMusicTrackUI();
    syncSoundUI();
    updateStreakUI();
  }

  function saveSettings() {
    try {
      localStorage.setItem(
        'hermes_settings_v1',
        JSON.stringify({
          mode: state.mode,
          order: state.order,
          musicTrack: state.musicTrack,
          showLowercase: state.showLowercase,
          fastMode: state.fastMode,
          calmMode: state.calmMode,
          soundOn: state.soundOn,
          musicOn: state.musicOn,
          voiceOn: state.voiceOn,
          showHint: state.showHint,
          playerName: state.hasSavedPlayerName ? state.playerName : '',
          bestStreak: state.bestStreak
        })
      );
    } catch (_) {
      // Ignore storage errors
    }
  }

  function syncSoundUI() {
    window.hermesAudio.setSoundEnabled(state.soundOn);
    window.hermesAudio.setMusicEnabled(state.musicOn);
    window.hermesAudio.setVoiceEnabled(state.voiceOn);
    soundBtn.setAttribute('aria-pressed', String(state.soundOn));
    if (musicBtn) {
      musicBtn.setAttribute('aria-pressed', String(state.musicOn));
    }
    if (musicCheckbox) {
      musicCheckbox.checked = state.musicOn;
    }
  }

  function getPool() {
    const {
      letters,
      numbers,
      words,
      threeLetterWords,
      fourLetterWords,
      fiveLetterWords
    } = window.HERMES_WORDS;
    if (state.mode === 'numbers') return [...numbers];
    if (state.mode === 'both') return [...letters, ...numbers];
    if (state.mode === 'words3') return [...(threeLetterWords || words)];
    if (state.mode === 'words4') return [...(fourLetterWords || words)];
    if (state.mode === 'words5') return [...(fiveLetterWords || words)];
    if (state.mode === 'words') return [...words];
    return [...letters];
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function refillDeck() {
    const pool = getPool();
    if (state.order === 'sequential') {
      state.deck = pool;
      return;
    }

    // On initial launch in letters shuffle mode, start with 'D' (like the concept art!)
    // followed soon by showcase favourites H, B, F mixed with the alphabet.
    if (state.isInitialLoad && state.mode === 'letters') {
      state.isInitialLoad = false;
      const dItem = pool.find((x) => x.key === 'D');
      const featured = shuffleArray(
        pool.filter((x) => ['H', 'B', 'F'].includes(x.key))
      );
      const rest = shuffleArray(
        pool.filter((x) => !['D', 'H', 'B', 'F'].includes(x.key))
      );
      const earlyMix = shuffleArray([...featured, ...rest.slice(0, 2)]);
      state.deck = [dItem, ...earlyMix, ...rest.slice(2)];
      return;
    }

    state.isInitialLoad = false;
    const shuffled = shuffleArray(pool);
    if (
      state.currentItem &&
      shuffled.length > 1 &&
      shuffled[0].key === state.currentItem.key
    ) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    state.deck = shuffled;
  }

  function nextItem() {
    const pool = getPool();
    if (state.order === 'sequential') {
      const item = pool[state.seqIndex % pool.length];
      state.seqIndex = (state.seqIndex + 1) % pool.length;
      return item;
    }
    if (!state.deck.length) {
      refillDeck();
    }
    return state.deck.shift();
  }

  function isMultiCharItem(item = state.currentItem) {
    return Boolean(item && item.key.length > 1);
  }

  function getActiveTargetChar() {
    if (!state.currentItem) return '';
    return state.currentItem.key[state.charIndex] || state.currentItem.key[0];
  }

  /* =========================================================
     HERMES VOICE SCRIPT — every spoken line lives here
     ========================================================= */
  function playerName() {
    return state.playerName || PLACEHOLDER_PLAYER_NAME;
  }

  /**
   * Convert a single letter into a lowercase token so OS speech synthesis
   * says the letter name ("f", "o", "x") instead of "Capital F, Capital O, Capital X".
   * Maps 'A' -> 'ay' so TTS never reads standalone 'a' as the article "uh".
   */
  function spokenLetter(ch) {
    const upper = String(ch).toUpperCase();
    if (upper === 'A') return 'ay';
    return upper.toLowerCase();
  }

  /** "the letter v" / "the number 7" */
  function charLabel(ch) {
    return /^\d$/.test(ch) ? `the number ${ch}` : `the letter ${spokenLetter(ch)}`;
  }

  /** Spell out small streak counts cleanly for natural speech cadence ("six", "twenty-four") */
  function spokenStreakCount(n) {
    const ones = [
      'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
      'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
      'seventeen', 'eighteen', 'nineteen'
    ];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    if (n < 20) return ones[n] || String(n);
    if (n < 100) {
      const t = Math.floor(n / 10);
      const r = n % 10;
      return r ? `${tens[t]}-${ones[r]}` : tens[t];
    }
    return String(n);
  }

  /** Build the prompt context object passed to each post-answer affirmation template */
  function buildAffirmationContext(item, streakCount = 0) {
    const multiChar = isMultiCharItem(item);
    const isDigit = !multiChar && /^\d$/.test(item.key);
    const kind = multiChar ? (item.isBonus ? 'bonus word' : 'word') : isDigit ? 'number' : 'letter';
    const nextPrompt = multiChar
      ? item.isBonus
        ? `the bonus word ${item.word}`
        : `the word ${item.word}`
      : charLabel(item.key);
    const shortPrompt = multiChar ? item.word : spokenLetter(item.key);
    const actionVerb = multiChar ? 'spell' : 'find';
    return {
      name: playerName(),
      kind,
      nextPrompt,
      shortPrompt,
      actionVerb,
      streakCount,
      streakWord: spokenStreakCount(streakCount)
    };
  }

  /**
   * 8 short, warm Northern English antique-shopkeeper streak voice lines (spoken every 3-5 wins)
   */
  const STREAK_AFFIRMATIONS = [
    {
      usesName: true,
      format: ({ name, streakWord, nextPrompt }) =>
        `Cracking run, ${name}! ${streakWord} in a row! Now find ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, streakWord, actionVerb, nextPrompt }) =>
        `Top drawer, ${name}! ${streakWord} in a row! Can you ${actionVerb} ${nextPrompt}?`
    },
    {
      usesName: true,
      format: ({ name, streakWord, nextPrompt }) =>
        `Put the kettle on, ${name}! ${streakWord} in a row! Next is ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, streakWord, actionVerb, nextPrompt }) =>
        `Proper brilliant, ${name}! That's ${streakWord} straight! Now ${actionVerb} ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, streakWord, nextPrompt }) =>
        `Star helper, ${name}! ${streakWord} in a row! Try ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, streakWord, nextPrompt }) =>
        `What a collection, ${name}! ${streakWord} treasures! Next up is ${nextPrompt}.`
    },
    {
      usesName: false,
      format: ({ streakWord, actionVerb, nextPrompt }) =>
        `Smashing work! ${streakWord} in a row! Can you ${actionVerb} ${nextPrompt}?`
    },
    {
      usesName: false,
      format: ({ streakWord, kind, shortPrompt }) =>
        `Champion effort! ${streakWord} straight! Next ${kind} is ${shortPrompt}.`
    }
  ];

  /**
   * 16 short, child-friendly Northern English antique-shopkeeper post-answer affirmations
   * (10 using the player's name, 6 without).
   */
  const POST_ANSWER_AFFIRMATIONS = [
    // --- 10 affirmations that use the player's name ---
    {
      usesName: true,
      format: ({ name, nextPrompt }) =>
        `Cracking job, ${name}! Now let's find ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, nextPrompt }) =>
        `Ooh, what a treasure, ${name}! Can you spot ${nextPrompt}?`
    },
    {
      usesName: true,
      format: ({ name, actionVerb, nextPrompt }) =>
        `Proper brilliant, ${name}! Can you ${actionVerb} ${nextPrompt}?`
    },
    {
      usesName: true,
      format: ({ name, kind, shortPrompt }) =>
        `Smashing typing, ${name}! Next ${kind} is ${shortPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, nextPrompt }) =>
        `Right good work, ${name}! Let's try ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, actionVerb, nextPrompt }) =>
        `Clever clogs, ${name}! Now ${actionVerb} ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, nextPrompt }) =>
        `Lovely jubbly, ${name}! How about ${nextPrompt}?`
    },
    {
      usesName: true,
      format: ({ name, actionVerb, nextPrompt }) =>
        `Champion, ${name}! Can you ${actionVerb} ${nextPrompt}?`
    },
    {
      usesName: true,
      format: ({ name, nextPrompt }) =>
        `Top drawer, ${name}! Next on the counter is ${nextPrompt}.`
    },
    {
      usesName: true,
      format: ({ name, actionVerb, nextPrompt }) =>
        `Grand job, ${name}! Ready to ${actionVerb} ${nextPrompt}?`
    },

    // --- 6 affirmations without the player's name ---
    {
      usesName: false,
      format: ({ kind, shortPrompt }) =>
        `Spot on! The next ${kind} is ${shortPrompt}.`
    },
    {
      usesName: false,
      format: ({ nextPrompt }) => `A real gem! What about ${nextPrompt}?`
    },
    {
      usesName: false,
      format: ({ actionVerb, nextPrompt }) =>
        `Grand work! Now let's ${actionVerb} ${nextPrompt}.`
    },
    {
      usesName: false,
      format: ({ kind, shortPrompt }) =>
        `Belting job! Next ${kind} is ${shortPrompt}.`
    },
    {
      usesName: false,
      format: ({ actionVerb, nextPrompt }) =>
        `Neat as a pin! Can you ${actionVerb} ${nextPrompt}?`
    },
    {
      usesName: false,
      format: ({ nextPrompt }) =>
        `Well spotted! Over to ${nextPrompt}.`
    }
  ];

  /** Draw the next template from a shuffled deck without immediate repeats across reshuffles */
  function pickNextTemplate(templates, deckKey, lastIndexKey) {
    if (state[deckKey].length === 0) {
      const deck = shuffleArray(templates.map((_, i) => i));
      if (deck.length > 1 && deck[deck.length - 1] === state[lastIndexKey]) {
        const topIdx = deck.length - 1;
        [deck[topIdx], deck[0]] = [deck[0], deck[topIdx]];
      }
      state[deckKey] = deck;
    }
    const chosenIdx = state[deckKey].pop();
    state[lastIndexKey] = chosenIdx;
    return templates[chosenIdx];
  }

  const VoiceScript = {
    affirmations: POST_ANSWER_AFFIRMATIONS,
    streakAffirmations: STREAK_AFFIRMATIONS,

    resetAffirmationDeck() {
      state.affirmationDeck = [];
      state.lastAffirmationIndex = -1;
      state.streakAffirmationDeck = [];
      state.lastStreakAffirmationIndex = -1;
    },

    /** Format a specific affirmation template (0..15) for a given prompt item */
    formatAffirmation(index, item) {
      const entry = POST_ANSWER_AFFIRMATIONS[index];
      return entry ? entry.format(buildAffirmationContext(item)) : '';
    },

    /** Format a specific streak affirmation template (0..7) for a streak count & item */
    formatStreakAffirmation(index, streakCount, item) {
      const entry = STREAK_AFFIRMATIONS[index];
      return entry ? entry.format(buildAffirmationContext(item, streakCount)) : '';
    },

    /** Fresh challenge (first of the session, mode change, or skip) */
    opening(item, speakerName) {
      const line = isMultiCharItem(item)
        ? `${item.isBonus ? 'Bonus word! ' : ''}Can you spell the word ${item.word}?`
        : `Can you find ${charLabel(item.key)}?`;
      return state.hasGreeted ? line : `Hi ${speakerName || playerName()}! ${line}`;
    },

    /** Follow-on challenge straight after a correct answer (referencing streak every 3-5 wins) */
    afterSuccess(item, streakCount = 0) {
      const isStreak = typeof streakCount === 'number' && streakCount >= 3;
      const entry = isStreak
        ? pickNextTemplate(STREAK_AFFIRMATIONS, 'streakAffirmationDeck', 'lastStreakAffirmationIndex')
        : pickNextTemplate(POST_ANSWER_AFFIRMATIONS, 'affirmationDeck', 'lastAffirmationIndex');
      return entry.format(buildAffirmationContext(item, isStreak ? streakCount : 0));
    },

    /** Echo each correctly typed letter inside a word ("f", "o", ...) without saying "Capital" or "Next" */
    letterEcho(ch) {
      return spokenLetter(ch);
    },

    /** Single letter / number solved: "d is for Dog!" / "1! One Wise Owl!" */
    singleSolved(item) {
      if (item.key.length === 1 && !/^\d$/.test(item.key)) {
        return `${spokenLetter(item.key)} is for ${item.word}!`;
      }
      return item.spoken || item.phrase;
    },

    /** Final letter of a word solved: "x. Fox!" */
    wordSolved(item) {
      const lastChar = item.key[item.key.length - 1];
      return `${spokenLetter(lastChar)}. ${item.word}!`;
    },

    /** Wrong key — teaches the key actually tapped when alphanumeric */
    oops(item, targetChar, pressedChar = '') {
      const cleaned = typeof pressedChar === 'string' ? pressedChar.trim() : '';
      if (/^[a-zA-Z0-9]$/.test(cleaned)) {
        return `Ooh, that's ${charLabel(cleaned.toUpperCase())}! Let's find ${charLabel(targetChar)}.`;
      }
      return isMultiCharItem(item)
        ? `Oops! Try again, ${playerName()}. Find ${charLabel(targetChar)}.`
        : `Oops! Try again, ${playerName()}. Can you find ${charLabel(targetChar)}?`;
    },

    /** Child taps the paper or Listen Again button to hear the current instruction again */
    repeat(item, targetChar) {
      if (isMultiCharItem(item)) {
        return `Spell ${item.word}! Can you find ${charLabel(targetChar)}?`;
      }
      return `Can you find ${charLabel(targetChar)}?`;
    }
  };

  // Expose VoiceScript and playerName setter for testing and future username UI
  window.HERMES_VOICE_SCRIPT = VoiceScript;
  window.setHermesPlayerName = function setHermesPlayerName(name) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    state.playerName = trimmed || PLACEHOLDER_PLAYER_NAME;
    state.hasSavedPlayerName = Boolean(trimmed);
    saveSettings();
    return state.playerName;
  };

  /** Build permanent 4-row pill-rounded vintage typewriter keycaps (1-0 + QWERTY + Spacebar) */
  function renderTypewriterKeys() {
    keyRowsMount.innerHTML = '';
    keyButtonsByChar.clear();
    keySvgCoordsByChar.clear();

    // Precompute exact 1280x612 viewBox centers per row/col as zero-layout fallback
    const rowStaggers = [
      { padStart: 0, padEnd: 0.012, y: 278.4 },
      { padStart: 0.012, padEnd: 0, y: 349.7 },
      { padStart: 0, padEnd: 0.01, y: 421.0 },
      { padStart: 0, padEnd: 0.024, y: 492.4 }
    ];
    const boxX0 = 169;
    const boxW = 942;
    const keyW = 81.3;
    const gapX = 9.2;

    ALL_KEY_ROWS.forEach((rowKeys, rowIdx) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'key-row';
      const stagger = rowStaggers[rowIdx] || { padStart: 0, padEnd: 0, y: 349.7 };
      const usableX0 = boxX0 + stagger.padStart * boxW;
      const usableX1 = boxX0 + boxW - stagger.padEnd * boxW;
      const rowSpan = rowKeys.length * keyW + (rowKeys.length - 1) * gapX;
      const firstCenterX = (usableX0 + usableX1 - rowSpan) / 2 + keyW / 2;

      rowKeys.forEach((char, colIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tw-key';
        btn.textContent = char;
        btn.dataset.key = char;
        btn.setAttribute('aria-label', `Key ${char}`);
        btn.addEventListener('click', (e) => {
          state.hasInteracted = true;
          window.hermesAudio.unlock();
          if (e.detail > 0) btn.blur();
          flashKeyPress(char);
          handleAttempt(char);
        });
        rowEl.appendChild(btn);
        keyButtonsByChar.set(char, btn);
        keySvgCoordsByChar.set(char, {
          x: firstCenterX + colIdx * (keyW + gapX),
          y: stagger.y
        });
      });
      keyRowsMount.appendChild(rowEl);
    });

    const spaceRow = document.createElement('div');
    spaceRow.className = 'key-row';
    spacebarEl = document.createElement('div');
    spacebarEl.className = 'tw-spacebar';
    spacebarEl.setAttribute('aria-hidden', 'true');
    spaceRow.appendChild(spacebarEl);
    keyRowsMount.appendChild(spaceRow);

    updateKeyHighlights();
  }

  /** Map a target key's live rendered center into Hermes's 1280x612 SVG viewBox */
  function getKeySvgPoint(char) {
    const targetBtn = keyButtonsByChar.get(char);
    if (
      hermesSvg &&
      targetBtn &&
      typeof hermesSvg.getBoundingClientRect === 'function' &&
      typeof targetBtn.getBoundingClientRect === 'function'
    ) {
      const svgRect = hermesSvg.getBoundingClientRect();
      const btnRect = targetBtn.getBoundingClientRect();
      if (
        svgRect.width > 0 &&
        svgRect.height > 0 &&
        btnRect.width > 0 &&
        Number.isFinite(svgRect.left) &&
        Number.isFinite(svgRect.top) &&
        Number.isFinite(btnRect.left) &&
        Number.isFinite(btnRect.top)
      ) {
        return {
          x: ((btnRect.left + btnRect.width / 2 - svgRect.left) / svgRect.width) * 1280,
          y: ((btnRect.top + btnRect.height / 2 - svgRect.top) / svgRect.height) * 612
        };
      }
    }
    return keySvgCoordsByChar.get(char) || null;
  }

  /** Compute elliptical pupil offset (in SVG viewBox units) from an eye center to a target */
  function computePupilOffset(eyeX, eyeY, targetX, targetY) {
    const MAX_X = 7.0;
    const MAX_Y = 8.5;
    const dx = targetX - eyeX;
    const dy = targetY - eyeY;

    let nx = Math.tanh(dx / 290);
    let ny;
    if (dy < 0) {
      ny = Math.max(-0.55, dy / 220);
    } else {
      const rowDepth = Math.max(0, Math.min(1, (dy - 190) / 265));
      ny = 0.36 + 0.58 * rowDepth;
    }

    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      nx /= mag;
      ny /= mag;
    }
    return {
      x: nx * MAX_X,
      y: ny * MAX_Y
    };
  }

  function applyEyeOffset(eyeEl, pupilEl, offset) {
    const px = `${offset.x.toFixed(2)}px`;
    const py = `${offset.y.toFixed(2)}px`;
    if (pupilEl) {
      pupilEl.style.setProperty('--pupil-x', px);
      pupilEl.style.setProperty('--pupil-y', py);
    }
    if (eyeEl) {
      eyeEl.style.setProperty('--pupil-x', px);
      eyeEl.style.setProperty('--pupil-y', py);
    }
  }

  /** Animate Hermes's bespectacled eyes (576,103 & 704,103) to look at the next key to press */
  function updateEyeGaze() {
    if (!pupilLeft || !pupilRight) return;

    const LEFT_EYE = { x: 576, y: 103 };
    const RIGHT_EYE = { x: 704, y: 103 };

    if (state.phase === 'celebrating') {
      // Look cheerfully up toward the rainbow word & bounding critter on the paper!
      const paperTarget = { x: 640, y: -65 };
      applyEyeOffset(
        eyeLeft,
        pupilLeft,
        computePupilOffset(LEFT_EYE.x, LEFT_EYE.y, paperTarget.x, paperTarget.y)
      );
      applyEyeOffset(
        eyeRight,
        pupilRight,
        computePupilOffset(RIGHT_EYE.x, RIGHT_EYE.y, paperTarget.x, paperTarget.y)
      );
      return;
    }

    const activeChar = getActiveTargetChar();
    const targetPt = activeChar ? getKeySvgPoint(activeChar) : null;
    if (!targetPt) {
      applyEyeOffset(eyeLeft, pupilLeft, { x: 0, y: 0 });
      applyEyeOffset(eyeRight, pupilRight, { x: 0, y: 0 });
      return;
    }

    applyEyeOffset(
      eyeLeft,
      pupilLeft,
      computePupilOffset(LEFT_EYE.x, LEFT_EYE.y, targetPt.x, targetPt.y)
    );
    applyEyeOffset(
      eyeRight,
      pupilRight,
      computePupilOffset(RIGHT_EYE.x, RIGHT_EYE.y, targetPt.x, targetPt.y)
    );
  }

  /** Compute fallback coordinates so #key-red-arrow points directly at the active key */
  function syncArrowCoordinates() {
    if (!keyRedArrow) return;
    const activeChar = getActiveTargetChar();
    const targetBtn = keyButtonsByChar.get(activeChar);
    if (!targetBtn) return;

    const x = targetBtn.offsetLeft + targetBtn.offsetWidth / 2;
    const y = targetBtn.offsetTop;
    keyRedArrow.style.setProperty('--arrow-x', `${x}px`);
    keyRedArrow.style.setProperty('--arrow-y', `${y}px`);
  }

  // =========================================================
  // HERMES RUBBER-HOSE ARMS & GLOVES (TOUCH-TYPING + LAST-STAGE HINT)
  // =========================================================
  const REST_HAND_POSE = {
    left: { wx: 158, wy: 498, deg: 0 },
    right: { wx: 1122, wy: 498, deg: 0 }
  };

  const handEls = {
    left: { hose: armLeftHose, highlight: armLeftHighlight, glove: gloveLeftEl },
    right: { hose: armRightHose, highlight: armRightHighlight, glove: gloveRightEl }
  };

  const handsState = {
    left: {
      mode: 'idle', // 'idle' | 'pressing' | 'hinting' | 'returning'
      curr: { ...REST_HAND_POSE.left },
      startPose: { ...REST_HAND_POSE.left },
      keyChar: null,
      phaseStart: 0,
      hintDuration: 2200,
      returnDuration: 220
    },
    right: {
      mode: 'idle',
      curr: { ...REST_HAND_POSE.right },
      startPose: { ...REST_HAND_POSE.right },
      keyChar: null,
      phaseStart: 0,
      hintDuration: 2200,
      returnDuration: 220
    }
  };

  let handRafId = null;

  function prefersReducedMotion() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPose(a, b, t) {
    return {
      wx: lerp(a.wx, b.wx, t),
      wy: lerp(a.wy, b.wy, t),
      deg: lerp(a.deg, b.deg, t)
    };
  }

  function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  }

  /** Map a letter or number to Hermes' closest touch-typing hand ('left' | 'right' | null) */
  function getHandSideForKey(rawChar) {
    if (!rawChar) return null;
    const ch = String(rawChar).toUpperCase();
    if (LEFT_HAND_KEYS.has(ch)) return 'left';
    if (RIGHT_HAND_KEYS.has(ch)) return 'right';
    return null;
  }

  /** Convert desired fingertip SVG point (40, 10 in local glove coords) + tilt into wrist pose */
  function fingertipToWrist(side, tipX, tipY, deg) {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rx = 40 * cos - 10 * sin;
    const ry = 40 * sin + 10 * cos;
    return {
      wx: side === 'left' ? tipX - rx : tipX + rx,
      wy: tipY - ry,
      deg
    };
  }

  function isMaxCombo() {
    return (
      state.warmthCount >= FULL_COLOR_STAGE_COUNT ||
      state.correctCount >= FULL_COLOR_STAGE_COUNT
    );
  }

  function getWaveHandPose(side, now = 0) {
    const t = now * 0.0065 + (side === 'left' ? 0 : 0.9);
    const waveX = Math.sin(t) * 18;
    const waveY = Math.cos(t * 2) * 10;
    const waveDeg = Math.sin(t) * 23;
    const baseWx = 58 + waveX;
    return {
      wx: side === 'left' ? baseWx : 1280 - baseWx,
      wy: 118 + waveY,
      deg: -89 + waveDeg
    };
  }

  function getIdleHandPose(side, now = 0) {
    return isMaxCombo()
      ? getWaveHandPose(side, prefersReducedMotion() ? 0 : now)
      : { ...REST_HAND_POSE[side] };
  }

  /** Build rubber-hose cubic Bezier paths & glove transform symmetrically for either arm */
  function buildArmGeometry(side, pose) {
    const mWx = side === 'left' ? pose.wx : 1280 - pose.wx;
    const rad = (pose.deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // Connect hose cleanly into the rotated glove wrist cuff (-5, 3 in local glove coords)
    const ex = mWx + (-5 * cos - 3 * sin);
    const ey = pose.wy + (-5 * sin + 3 * cos);

    const reachX = clamp((mWx - 158) / 540, 0, 1);
    const sideRaiseMask = 1 - clamp((mWx - 158) / 140, 0, 1);
    const raiseT = clamp((354 - ey) / 230, 0, 1) * sideRaiseMask;
    const sx = 108;
    const sy = 354;
    const downC1x = lerp(28, 44, reachX);
    const downC1y = lerp(342, 468, reachX);
    const downC2x = lerp(20, ex - 185, reachX);
    const elbowY = Math.min(545, Math.max(ey + 36, 445));
    const downC2y = lerp(ey - 26, elbowY, reachX);

    // When raised high beside the hood (excited waving), curve the rubber hose smoothly outward & upward
    const c1x = lerp(downC1x, 42, raiseT);
    const c1y = lerp(downC1y, sy - 48, raiseT);
    const c2x = lerp(downC2x, Math.min(ex - 26, 26), raiseT);
    const c2y = lerp(downC2y, ey + 68, raiseT);

    const mapX = (x) => (side === 'left' ? x : 1280 - x);
    const f = (n) => n.toFixed(1);

    const hlEndX = lerp(ex - 4, ex - 6, raiseT);
    const hlEndY = lerp(ey - 6, ey + 2, raiseT);

    const hosePath = `M${f(mapX(sx))},${f(sy)} C${f(mapX(c1x))},${f(c1y)} ${f(mapX(c2x))},${f(c2y)} ${f(mapX(ex))},${f(ey)}`;
    const highlightPath = `M${f(mapX(sx - 4))},${f(sy - 5)} C${f(mapX(c1x + 8))},${f(c1y - 2)} ${f(mapX(c2x + 10))},${f(c2y - 6)} ${f(mapX(hlEndX))},${f(hlEndY)}`;
    const gloveTransform =
      side === 'left'
        ? `translate(${f(pose.wx)}, ${f(pose.wy)}) rotate(${f(pose.deg)})`
        : `translate(${f(pose.wx)}, ${f(pose.wy)}) scale(-1, 1) rotate(${f(pose.deg)})`;

    return { hosePath, highlightPath, gloveTransform };
  }

  function renderHandPose(side, pose, isAnimating) {
    const els = handEls[side];
    if (!els?.hose || !els?.highlight || !els?.glove) return;
    const geom = buildArmGeometry(side, pose);
    els.hose.setAttribute('d', geom.hosePath);
    els.highlight.setAttribute('d', geom.highlightPath);
    els.glove.setAttribute('transform', geom.gloveTransform);
    els.glove.classList.toggle('is-animating', isAnimating);
  }

  function getHintHandPose(side, char) {
    const pt = getKeySvgPoint(char);
    if (!pt) return { ...REST_HAND_POSE[side] };
    // Hover at the lower-left / lower-right edge of the keycap so the letter & red arrow stay clear
    const edgeOffsetX = side === 'left' ? -28 : 28;
    return fingertipToWrist(side, pt.x + edgeOffsetX, pt.y + 16, -10);
  }

  function startHandHint(side, char, durationOverride = null) {
    const hand = handsState[side];
    if (!hand || !char) return;
    const targetPose = getHintHandPose(side, char);
    const dist = Math.hypot(
      targetPose.wx - hand.curr.wx,
      targetPose.wy - hand.curr.wy
    );

    hand.mode = 'hinting';
    hand.keyChar = char;
    hand.startPose = { ...hand.curr };
    hand.phaseStart = performance.now();
    hand.hintDuration =
      durationOverride ?? Math.round(1850 + Math.min(950, dist * 1.4));
    ensureHandLoop();
  }

  function startHandReturn(side) {
    const hand = handsState[side];
    if (!hand || hand.mode === 'idle') return;
    hand.mode = 'returning';
    hand.keyChar = null;
    hand.startPose = { ...hand.curr };
    hand.phaseStart = performance.now();
    hand.returnDuration = state.fastMode ? 170 : 230;
    ensureHandLoop();
  }

  function triggerHandKeyPress(rawChar) {
    const ch = String(rawChar || '').toUpperCase();
    const side = getHandSideForKey(ch);
    if (!side || !getKeySvgPoint(ch)) return;

    const hand = handsState[side];
    hand.mode = 'pressing';
    hand.keyChar = ch;
    hand.startPose = { ...hand.curr };
    hand.phaseStart = performance.now();
    ensureHandLoop();
  }

  /** Sync Hermes' hands with the current hint stage without interrupting an active button push */
  function syncHandHint() {
    const activeChar = getActiveTargetChar();
    const shouldHint =
      state.phase !== 'celebrating' &&
      state.hintStage === 'hand' &&
      Boolean(activeChar);
    const hintSide = shouldHint ? getHandSideForKey(activeChar) : null;

    ['left', 'right'].forEach((side) => {
      const hand = handsState[side];
      if (hand.mode === 'pressing') return;

      if (hintSide === side) {
        if (hand.mode !== 'hinting' || hand.keyChar !== activeChar) {
          startHandHint(side, activeChar);
        }
      } else if (hand.mode === 'hinting') {
        startHandReturn(side);
      }
    });
  }

  function returnAllHandsToRest() {
    ['left', 'right'].forEach((side) => {
      const hand = handsState[side];
      if (hand.mode === 'waving' && isMaxCombo()) return;
      if (hand.mode !== 'idle') {
        startHandReturn(side);
      }
    });
  }

  function resetHandsImmediate() {
    if (handRafId !== null) {
      cancelAnimationFrame(handRafId);
      handRafId = null;
    }
    const waving = state.phase !== 'celebrating' && isMaxCombo();
    const now = performance.now();
    const reduced = prefersReducedMotion();
    ['left', 'right'].forEach((side) => {
      const hand = handsState[side];
      hand.keyChar = null;
      if (waving) {
        hand.mode = 'waving';
        hand.curr = getWaveHandPose(side, reduced ? 0 : now);
        renderHandPose(side, hand.curr, true);
      } else {
        hand.mode = 'idle';
        hand.curr = { ...REST_HAND_POSE[side] };
        renderHandPose(side, hand.curr, false);
      }
    });
    if (waving && !reduced) {
      ensureHandLoop();
    }
  }

  function ensureHandLoop() {
    if (handRafId === null) {
      handRafId = requestAnimationFrame(stepHands);
    }
  }

  function stepSingleHand(side, now) {
    const hand = handsState[side];
    if (hand.mode === 'idle') return false;

    const reduced = prefersReducedMotion();

    if (hand.mode === 'pressing') {
      const pt = hand.keyChar ? getKeySvgPoint(hand.keyChar) : null;
      if (!pt) {
        startHandReturn(side);
        return true;
      }

      const reachMs = state.fastMode ? 55 : 75;
      const downMs = state.fastMode ? 45 : 55;
      const holdMs = state.fastMode ? 60 : 85;
      const totalMs = reachMs + downMs + holdMs;
      const elapsed = now - hand.phaseStart;

      const hoverPose = fingertipToWrist(side, pt.x, pt.y - 7, 10);
      const downPose = fingertipToWrist(side, pt.x, pt.y + 4, 15);

      if (reduced) {
        hand.curr = downPose;
      } else if (elapsed < reachMs) {
        hand.curr = lerpPose(
          hand.startPose,
          hoverPose,
          easeOutCubic(clamp(elapsed / reachMs, 0, 1))
        );
      } else if (elapsed < reachMs + downMs) {
        hand.curr = lerpPose(
          hoverPose,
          downPose,
          easeInOutQuad(clamp((elapsed - reachMs) / downMs, 0, 1))
        );
      } else {
        hand.curr = downPose;
      }

      if (elapsed >= totalMs) {
        const activeChar = getActiveTargetChar();
        if (
          state.phase !== 'celebrating' &&
          state.hintStage === 'hand' &&
          activeChar &&
          getHandSideForKey(activeChar) === side
        ) {
          startHandHint(side, activeChar, 1100);
        } else {
          startHandReturn(side);
        }
      }

      renderHandPose(side, hand.curr, true);
      return true;
    }

    if (hand.mode === 'hinting') {
      const activeChar = getActiveTargetChar();
      if (state.phase === 'celebrating' || state.hintStage !== 'hand' || !activeChar) {
        startHandReturn(side);
        return true;
      }

      const targetPose = getHintHandPose(side, activeChar);
      if (reduced) {
        hand.curr = targetPose;
        renderHandPose(side, hand.curr, true);
        return false;
      }

      const elapsed = now - hand.phaseStart;
      const progress = clamp(elapsed / hand.hintDuration, 0, 1);
      const basePose = lerpPose(
        hand.startPose,
        targetPose,
        easeInOutCubic(progress)
      );

      if (progress >= 1) {
        // Gentle beckoning hover toward the target key after arriving
        const bob =
          Math.sin((elapsed - hand.hintDuration) * 0.0046) * 0.5 + 0.5;
        hand.curr = {
          wx: basePose.wx + (side === 'left' ? 4 : -4) * bob,
          wy: basePose.wy - 3.5 * bob,
          deg: basePose.deg + 3.5 * bob
        };
      } else {
        hand.curr = basePose;
      }

      renderHandPose(side, hand.curr, true);
      return true;
    }

    if (hand.mode === 'waving') {
      if (!isMaxCombo() || state.phase === 'celebrating') {
        startHandReturn(side);
        return true;
      }
      if (reduced) {
        hand.curr = getWaveHandPose(side, 0);
        renderHandPose(side, hand.curr, true);
        return false;
      }
      hand.curr = getWaveHandPose(side, now);
      renderHandPose(side, hand.curr, true);
      return true;
    }

    if (hand.mode === 'returning') {
      const targetPose = getIdleHandPose(side, now);
      const elapsed = now - hand.phaseStart;
      const progress = reduced
        ? 1
        : clamp(elapsed / hand.returnDuration, 0, 1);

      if (progress >= 1) {
        if (state.phase !== 'celebrating' && isMaxCombo()) {
          hand.mode = 'waving';
          hand.curr = targetPose;
          renderHandPose(side, hand.curr, true);
          return !reduced;
        }
        hand.mode = 'idle';
        hand.curr = { ...REST_HAND_POSE[side] };
        renderHandPose(side, hand.curr, false);
        return false;
      }

      hand.curr = lerpPose(hand.startPose, targetPose, easeOutCubic(progress));
      renderHandPose(side, hand.curr, true);
      return true;
    }

    return false;
  }

  function stepHands(now) {
    const leftActive = stepSingleHand('left', now);
    const rightActive = stepSingleHand('right', now);
    if (leftActive || rightActive) {
      handRafId = requestAnimationFrame(stepHands);
    } else {
      handRafId = null;
    }
  }

  function clearHintTimers() {
    clearTimeout(state.colorHintTimer);
    clearTimeout(state.arrowHintTimer);
    clearTimeout(state.handHintTimer);
  }

  /**
   * Start progressive 5s / 10s / 15s timers for the currently active target character:
   * - 0s..5s: Black & White key pulse
   * - 5s..10s: Key turns to vibrant Colour!
   * - 10s..15s: Bold Red Arrow points directly at the key!
   * - 15s+: Hermes' closest hand slowly glides toward the target key!
   * Note: Wrong keypresses do NOT reset these timers so a child hunting for a key still gets help.
   */
  function startHintTimersForActiveChar() {
    clearHintTimers();
    state.hintStage = 'bw';
    hideArrow(true);
    syncHandHint();

    state.colorHintTimer = setTimeout(() => {
      if (state.phase === 'celebrating') return;
      state.hintStage = 'color';
      updateKeyHighlights();
    }, COLOR_HINT_DELAY_MS);

    state.arrowHintTimer = setTimeout(() => {
      if (state.phase === 'celebrating') return;
      state.hintStage = 'arrow';
      syncArrowCoordinates();
      updateKeyHighlights();
      showArrow();
    }, RED_ARROW_DELAY_MS);

    state.handHintTimer = setTimeout(() => {
      if (state.phase === 'celebrating') return;
      state.hintStage = 'hand';
      updateKeyHighlights();
      syncHandHint();
    }, HAND_HINT_DELAY_MS);
  }

  function updateKeyHighlights() {
    const activeChar = getActiveTargetChar();
    const isCelebrating = state.phase === 'celebrating';
    const celebratedChars = new Set(
      state.currentItem ? state.currentItem.key.split('') : []
    );

    keyButtonsByChar.forEach((btn, char) => {
      const isActiveTarget = Boolean(
        !isCelebrating && state.currentItem && char === activeChar
      );
      const isColorStage =
        isActiveTarget &&
        (state.hintStage === 'color' ||
          state.hintStage === 'arrow' ||
          state.hintStage === 'hand');
      const isArrowStage =
        isActiveTarget &&
        (state.hintStage === 'arrow' || state.hintStage === 'hand');
      const isBwHint =
        isActiveTarget &&
        !isColorStage &&
        (state.showHint || state.wrongCountThisTurn >= 1);

      btn.classList.toggle('is-hint', isBwHint);
      btn.classList.toggle('is-color-hint', isColorStage);
      btn.classList.toggle('is-arrow-target', isArrowStage);
      btn.classList.toggle(
        'is-target-celebrate',
        isCelebrating && celebratedChars.has(char)
      );
    });

    if (
      !isCelebrating &&
      (state.hintStage === 'arrow' || state.hintStage === 'hand')
    ) {
      syncArrowCoordinates();
    }
    updateEyeGaze();
  }

  function flashKeyPress(char) {
    if (char === ' ') {
      if (!spacebarEl) return;
      spacebarEl.classList.add('is-pressed');
      clearTimeout(keyPressTimers.get(' '));
      keyPressTimers.set(
        ' ',
        setTimeout(() => spacebarEl.classList.remove('is-pressed'), 160)
      );
      return;
    }
    const upper = char.toUpperCase();
    const btn = keyButtonsByChar.get(upper);
    if (!btn) return;
    btn.classList.add('is-pressed');
    clearTimeout(keyPressTimers.get(upper));
    keyPressTimers.set(
      upper,
      setTimeout(() => btn.classList.remove('is-pressed'), 200)
    );
    if (state.phase !== 'celebrating') {
      triggerHandKeyPress(upper);
    }
  }

  function announce(msg) {
    if (!announcer) return;
    announcer.textContent = '';
    requestAnimationFrame(() => {
      announcer.textContent = msg;
    });
  }

  /** Render multi-letter SVG slots on the paper sheet for 3/4/5-letter words */
  function buildWordPaperSlots(word) {
    paperWordSlots.innerHTML = '';
    paperWordSlots.classList.toggle('is-four-letter', word.length === 4);
    paperWordSlots.classList.toggle('is-five-letter', word.length >= 5);

    word.split('').forEach((ch, idx) => {
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'word-slot-svg');
      svg.setAttribute('viewBox', '0 0 110 138');
      svg.dataset.index = String(idx);

      const shadow = document.createElementNS(svgNS, 'text');
      shadow.setAttribute('class', 'word-slot-shadow');
      shadow.setAttribute('x', '59');
      shadow.setAttribute('y', '105');
      shadow.setAttribute('font-size', '106');
      shadow.setAttribute('text-anchor', 'middle');
      shadow.textContent = ch;

      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('class', 'word-slot-text');
      text.setAttribute('x', '55');
      text.setAttribute('y', '100');
      text.setAttribute('font-size', '106');
      text.setAttribute('text-anchor', 'middle');
      text.textContent = ch;

      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('class', 'word-slot-underline');
      line.setAttribute('x1', '20');
      line.setAttribute('y1', '124');
      line.setAttribute('x2', '90');
      line.setAttribute('y2', '124');

      svg.appendChild(shadow);
      svg.appendChild(text);
      svg.appendChild(line);
      paperWordSlots.appendChild(svg);
    });
  }

  /** Sync top prompt banner & paper word slot states for multi-letter words */
  function syncWordProgressUI(justStampedIndex = -1) {
    const item = state.currentItem;
    if (!item || !isMultiCharItem(item)) return;

    // Top HUD Banner
    promptTarget.innerHTML = '';
    if (item.isBonus) {
      const bonus = document.createElement('span');
      bonus.className = 'prompt-bonus-tag';
      bonus.textContent = '★ BONUS';
      promptTarget.appendChild(bonus);
    }

    item.key.split('').forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'prompt-word-char';
      if (state.phase === 'celebrating' || idx < state.charIndex) {
        span.classList.add('is-typed');
      } else if (idx === state.charIndex) {
        span.classList.add('is-current');
      } else {
        span.classList.add('is-pending');
      }
      span.textContent = ch;
      promptTarget.appendChild(span);
    });

    // Paper SVG Slots
    const slotEls = paperWordSlots.querySelectorAll('.word-slot-svg');
    slotEls.forEach((svg, idx) => {
      const isTyped = state.phase === 'celebrating' || idx < state.charIndex;
      const isActive = state.phase !== 'celebrating' && idx === state.charIndex;
      svg.classList.toggle('is-typed', isTyped);
      svg.classList.toggle('is-active', isActive);
      svg.classList.toggle('is-pending', !isTyped && !isActive);
      if (idx === justStampedIndex) {
        svg.classList.remove('is-just-stamped');
        void svg.getBoundingClientRect();
        svg.classList.add('is-just-stamped');
      }
    });
  }

  /** Populate countable tokens on the paper answer sheet when prompting a number 0-9 */
  function renderNumberCountBadges(item) {
    if (!paperCountBadges) return;
    if (typeof item.count !== 'number') {
      paperCountBadges.setAttribute('hidden', '');
      paperCountBadges.hidden = true;
      paperCountBadges.innerHTML = '';
      return;
    }

    paperCountBadges.removeAttribute('hidden');
    paperCountBadges.hidden = false;
    paperCountBadges.innerHTML = '';

    if (item.count === 0) {
      const pill = document.createElement('span');
      pill.className = 'zero-hero-pill';
      pill.textContent = '0 • ZERO ACORNS!';
      paperCountBadges.appendChild(pill);
      return;
    }

    for (let i = 0; i < item.count; i++) {
      const star = document.createElement('span');
      star.className = 'count-star';
      star.textContent = '★';
      paperCountBadges.appendChild(star);
    }
  }

  /** Render single letter/number glyph on paper (optionally as "D d" lowercase pair) */
  function renderSinglePaperGlyph(item = state.currentItem) {
    if (!item || isMultiCharItem(item)) return;
    const isUpperLetter = /^[A-Z]$/.test(item.key);
    const displayText =
      state.showLowercase && isUpperLetter
        ? `${item.key} ${item.key.toLowerCase()}`
        : item.key;

    promptTarget.textContent = displayText;
    paperLetterText.textContent = displayText;
    paperLetterShadow.textContent = displayText;

    if (state.showLowercase && isUpperLetter) {
      paperLetterText.setAttribute('font-size', '112');
      paperLetterText.setAttribute('y', '134');
      paperLetterShadow.setAttribute('font-size', '112');
      paperLetterShadow.setAttribute('y', '140');
    } else {
      paperLetterText.setAttribute('font-size', '158');
      paperLetterText.setAttribute('y', '144');
      paperLetterShadow.setAttribute('font-size', '158');
      paperLetterShadow.setAttribute('y', '150');
    }
  }

  /** Set up a crisp Black & White question prompt */
  function startNewPrompt({
    speakPrompt = false,
    animateFeed = false,
    afterSuccess = false
  } = {}) {
    clearTimeout(state.buzzTimer);
    clearTimeout(state.celebrateTimer);
    clearTimeout(state.celebrateArmsTimer);
    body.classList.remove('is-pressing-celebrate');
    state.phase = 'prompting';
    if (afterSuccess) {
      resetHandsImmediate();
    } else {
      returnAllHandsToRest();
    }

    state.wrongCountThisTurn = 0;
    state.charIndex = 0;
    state.currentItem = nextItem();

    const item = state.currentItem;
    const multiChar = isMultiCharItem(item);

    window.hermesAudio.setCelebrating(false);
    body.dataset.state = 'prompting';
    body.style.setProperty('--accent-hue', String(item.accentHue || 36));

    // Clear old confetti
    confettiLayer.innerHTML = '';

    // Update top prompt banner
    promptPrefix.textContent = multiChar ? 'Spell:' : 'Type:';
    buzzFeedback.hidden = true;

    if (multiChar) {
      // SVGSVGElement does not reflect .hidden to the [hidden] HTML attribute; set explicitly & clear glyph text
      paperSingleSvg.setAttribute('hidden', '');
      paperSingleSvg.hidden = true;
      paperLetterText.textContent = '';
      paperLetterShadow.textContent = '';
      paperWordSlots.removeAttribute('hidden');
      paperWordSlots.hidden = false;
      buildWordPaperSlots(item.key);
      syncWordProgressUI();
    } else {
      paperWordSlots.setAttribute('hidden', '');
      paperWordSlots.hidden = true;
      paperWordSlots.innerHTML = '';
      paperSingleSvg.removeAttribute('hidden');
      paperSingleSvg.hidden = false;
      renderSinglePaperGlyph(item);
    }

    renderNumberCountBadges(item);
    paperPhrase.textContent = item.phrase;

    // Pre-stage critter & callouts (hidden until celebrating)
    critterStage.innerHTML = window.getHermesIllustration(item.key);
    calloutLeft.querySelector('span').textContent = item.callouts[0] || 'WOW!';
    calloutRight.querySelector('span').textContent = item.callouts[1] || 'COOL!';

    if (animateFeed) {
      paperSheet.classList.remove('is-feeding');
      void paperSheet.offsetWidth;
      paperSheet.classList.add('is-feeding');
      window.hermesAudio.playPaperFeed();
    }

    startHintTimersForActiveChar();
    updateKeyHighlights();
    announce(multiChar ? `Spell ${item.word}: ${item.key}` : `Type ${item.key}`);

    const streakSpeechCount = afterSuccess ? state.pendingStreakSpeechCount : 0;
    state.pendingStreakSpeechCount = 0;

    if (speakPrompt && state.hasInteracted) {
      const promptSpeech = afterSuccess
        ? VoiceScript.afterSuccess(item, streakSpeechCount)
        : VoiceScript.opening(item);
      state.hasGreeted = true;
      // After a win, queue behind the celebration line so it is never clipped
      window.hermesAudio.speak(promptSpeech, {
        mood: 'prompt',
        fast: state.fastMode,
        queue: afterSuccess,
        delayMs: state.fastMode ? 70 : 220
      });
    }
  }

  /** Spawn festive confetti, stars, and musical notes */
  function spawnConfettiBurst(count = 34) {
    const finalCount = state.calmMode ? Math.min(8, Math.max(4, Math.round(count / 4))) : count;
    for (let i = 0; i < finalCount; i++) {
      const el = document.createElement('span');
      el.className = 'confetti-piece';
      el.textContent = CONFETTI_GLYPHS[i % CONFETTI_GLYPHS.length];
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];

      const angle = (Math.PI * 2 * i) / finalCount + (Math.random() - 0.5) * 0.35;
      const dist =
        120 + Math.random() * Math.min(window.innerWidth, window.innerHeight) * 0.45;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 40;
      const rot = Math.round((Math.random() - 0.5) * 520);
      const dur = (
        state.fastMode ? 0.65 + Math.random() * 0.42 : 1.25 + Math.random() * 0.9
      ).toFixed(2);

      el.style.setProperty('--p-color', color);
      el.style.setProperty('--tx', `${tx.toFixed(0)}px`);
      el.style.setProperty('--ty', `${ty.toFixed(0)}px`);
      el.style.setProperty('--rot', `${rot}deg`);
      el.style.setProperty('--p-dur', `${dur}s`);

      confettiLayer.appendChild(el);
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }
  }

  /** Advance to the next letter inside a 3/4-letter word while keeping B&W prompt state */
  function advanceWordLetter() {
    clearTimeout(state.buzzTimer);
    state.phase = 'prompting';
    body.dataset.state = 'prompting';

    const stampedIdx = state.charIndex;
    state.charIndex += 1;
    state.wrongCountThisTurn = 0;
    buzzFeedback.hidden = true;

    const item = state.currentItem;
    const nextChar = getActiveTargetChar();
    promptPrefix.textContent = 'Spell:';
    syncWordProgressUI(stampedIdx);

    // Reset progressive 5s colour & 10s red arrow timers for the new target letter!
    startHintTimersForActiveChar();
    updateKeyHighlights();

    // Say the letter just typed back to the child ("F" ... "O" ...)
    window.hermesAudio.playLetterStep(stampedIdx);
    window.hermesAudio.speak(VoiceScript.letterEcho(item.key[stampedIdx]), {
      mood: 'echo',
      fast: state.fastMode
    });
    announce(`${item.key[stampedIdx]}. Now ${nextChar}`);
  }

  /** Handle Completed Answer -> Burst of Colour & Sound! */
  function triggerCelebration() {
    clearTimeout(state.buzzTimer);
    clearTimeout(state.celebrateTimer);
    clearTimeout(state.celebrateArmsTimer);
    clearHintTimers();
    hideArrow();

    const item = state.currentItem;
    state.phase = 'celebrating';
    state.hintStage = 'bw';
    state.warmthCount += 1;
    state.correctCount += 1;
    state.celebrateStartedAt = performance.now();
    const finishedAlphabet =
      state.mode === 'letters' &&
      state.order === 'sequential' &&
      item.key === 'Z';
    state.pendingAlphabetChampion = finishedAlphabet;

    if (state.correctCount > state.bestStreak) {
      if (state.hasResetStreak && state.bestStreak > 0) {
        state.isNewBestRun = true;
      }
      state.bestStreak = state.correctCount;
      saveSettings();
    }
    if (state.correctCount >= state.nextStreakMentionAt) {
      state.pendingStreakSpeechCount = state.correctCount;
      state.nextStreakMentionAt = state.correctCount + randomStreakInterval();
    }
    updateBackgroundColorProgress();
    updateStreakUI({ bumped: true });
    buzzFeedback.hidden = true;

    promptPrefix.textContent = 'Yay!';
    if (isMultiCharItem(item)) {
      syncWordProgressUI(item.key.length - 1);
    } else {
      renderSinglePaperGlyph(item);
    }

    const activeSide = getHandSideForKey(item.key[item.key.length - 1]);
    if (activeSide && handsState[activeSide].mode === 'pressing') {
      // Let Hermes finish pushing the winning button down before throwing arms up to cheer
      body.classList.add('is-pressing-celebrate');
      const finishMs = state.fastMode ? 160 : 215;
      state.celebrateArmsTimer = setTimeout(() => {
        body.classList.remove('is-pressing-celebrate');
        resetHandsImmediate();
      }, finishMs);
    } else {
      body.classList.remove('is-pressing-celebrate');
      resetHandsImmediate();
    }

    body.dataset.state = 'celebrating';
    updateKeyHighlights();
    spawnConfettiBurst(state.fastMode ? 22 : 40);

    window.hermesAudio.setCelebrating(true);
    window.hermesAudio.playSuccess(item.sfx, { fast: state.fastMode });
    const multiChar = isMultiCharItem(item);
    const celebrateSpeech = multiChar
      ? VoiceScript.wordSolved(item)
      : VoiceScript.singleSolved(item);
    window.hermesAudio.speak(celebrateSpeech, {
      mood: 'cheer',
      fast: state.fastMode,
      // Words echo the final letter immediately; single letters let the DING ring first
      delayMs: multiChar ? 60 : state.fastMode ? 40 : 360
    });
    announce(`Correct! ${item.phrase}`);

    const holdMs = state.fastMode
      ? isMultiCharItem(item) || typeof item.count === 'number'
        ? 1100
        : 950
      : isMultiCharItem(item) || typeof item.count === 'number'
        ? 4150
        : 3750;
    state.celebrateTimer = setTimeout(() => {
      if (finishedAlphabet) {
        state.pendingAlphabetChampion = false;
        showAlphabetChampionStep();
      } else {
        startNewPrompt({ speakPrompt: true, animateFeed: true, afterSuccess: true });
      }
    }, holdMs);
  }

  /** Handle Incorrect Answer -> Playful Buzz + Shake + 1-Slip Streak Grace + Cumulative Room Colour! */
  function triggerBuzz(pressedRaw) {
    clearTimeout(state.buzzTimer);

    state.phase = 'buzzing';
    state.wrongCountThisTurn += 1;
    if (state.wrongCountThisTurn >= 2) {
      if (state.bestStreak > 0) {
        state.hasResetStreak = true;
      }
      state.correctCount = 0;
      state.isNewBestRun = false;
      state.pendingStreakSpeechCount = 0;
      state.nextStreakMentionAt = randomStreakInterval();
      updateStreakUI();
    }

    const item = state.currentItem;
    const targetChar = getActiveTargetChar();
    const displayPressed =
      pressedRaw === ' '
        ? 'Space'
        : /^[a-zA-Z0-9]$/.test(pressedRaw)
          ? pressedRaw.toUpperCase()
          : '';

    promptPrefix.textContent = isMultiCharItem(item)
      ? 'Try again! Spell:'
      : 'Try again! Type:';
    if (!isMultiCharItem(item)) {
      renderSinglePaperGlyph(item);
    }

    buzzFeedback.textContent = displayPressed
      ? `Oops, that was ${displayPressed}! Find ${targetChar}!`
      : `Oops! Try again — find ${targetChar}!`;
    buzzFeedback.hidden = false;

    // Retrigger CSS shake animation even on consecutive wrong tries
    body.dataset.state = 'prompting';
    void sceneRig.offsetWidth;
    body.dataset.state = 'buzzing';

    updateKeyHighlights();
    window.hermesAudio.playBuzz();
    window.hermesAudio.speak(VoiceScript.oops(item, targetChar, pressedRaw), {
      mood: 'oops',
      fast: state.fastMode,
      delayMs: 120,
      isBuzz: true
    });
    announce(`Try again. Find ${charLabel(targetChar)}`);

    // Relax Hermes' squinting eyes back to curious prompting face after shake
    state.buzzTimer = setTimeout(() => {
      if (state.phase === 'buzzing') {
        state.phase = 'prompting';
        body.dataset.state = 'prompting';
      }
    }, 780);
  }

  function handleAttempt(rawKey) {
    if (!state.currentItem) return;

    // During celebration, reward joyful key taps with sparkles instead of buzzing!
    if (state.phase === 'celebrating') {
      window.hermesAudio.playSparkleTap();
      spawnConfettiBurst(6);
      return;
    }

    window.hermesAudio.playClack();

    const normalized = rawKey.toUpperCase();
    const targetChar = getActiveTargetChar();

    if (normalized === targetChar) {
      if (
        isMultiCharItem(state.currentItem) &&
        state.charIndex < state.currentItem.key.length - 1
      ) {
        advanceWordLetter();
      } else {
        triggerCelebration();
      }
    } else {
      triggerBuzz(rawKey);
    }
  }

  // Global Single-Key Listener (No Enter/Return confirmation required!)
  window.addEventListener('keydown', (e) => {
    if (state.namePromptPhase !== 'done') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (IGNORED_KEYS.has(e.key)) return;

    // Do not intercept keys while parent options popover is open
    if (optionsPopover.matches(':popover-open')) return;

    // Allow keyboard Tab users to activate focused HUD / Settings buttons via Enter
    const active = document.activeElement;
    if (
      (e.key === 'Enter' || e.key === ' ') &&
      active &&
      active.closest('.top-hud, .settings-corner, #paper-replay-btn, #shop-bell-btn') &&
      active.matches(':focus-visible')
    ) {
      return;
    }

    // Prevent browser scrolling on Space, quick-find on '/', or Backspace nav
    if (
      e.key === ' ' ||
      e.key === '/' ||
      e.key === "'" ||
      e.key === 'Backspace' ||
      e.key === 'Enter'
    ) {
      e.preventDefault();
    }

    // Ignore held-down key auto-repeat so 4yo holding a key doesn't spam buzzes
    if (e.repeat) return;

    state.hasInteracted = true;
    window.hermesAudio.unlock();

    // Allow older kids to advance cleanly after 900ms of celebration via Space or Enter
    if (
      state.phase === 'celebrating' &&
      !state.pendingAlphabetChampion &&
      (e.key === ' ' || e.key === 'Enter') &&
      performance.now() - state.celebrateStartedAt >= 900
    ) {
      clearTimeout(state.celebrateTimer);
      startNewPrompt({ speakPrompt: true, animateFeed: true, afterSuccess: true });
      return;
    }

    // Ignore Enter/Backspace as silent non-buzz keys in case child taps Return out of habit
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
      window.hermesAudio.playClack();
      return;
    }

    if (e.key.length === 1) {
      flashKeyPress(e.key);
      handleAttempt(e.key);
    }
  });

  // Keep eye gaze, Red Arrow & Hermes' hinting hand aligned on viewport/fullscreen resize
  if ('ResizeObserver' in window && keysContainer) {
    const ro = new ResizeObserver(() => {
      updateEyeGaze();
      if (
        (state.hintStage === 'arrow' || state.hintStage === 'hand') &&
        state.phase !== 'celebrating'
      ) {
        syncArrowCoordinates();
      }
      if (state.hintStage === 'hand' && state.phase !== 'celebrating') {
        syncHandHint();
      }
    });
    ro.observe(keysContainer);
  }

  // Fullscreen Toggle
  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenUI() {
    const active = isFullscreenActive();
    body.classList.toggle('is-fullscreen', active);
    fullscreenBtn.setAttribute(
      'aria-label',
      active ? 'Exit full screen' : 'Enter full screen'
    );
  }

  async function toggleFullscreen() {
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    try {
      if (!isFullscreenActive()) {
        const root = document.documentElement;
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch (_) {
      // Ignore fullscreen rejection if restricted by iframe/embed
    }
    syncFullscreenUI();
  }

  fullscreenBtn.addEventListener('click', (e) => {
    if (e.detail > 0) fullscreenBtn.blur();
    toggleFullscreen();
  });

  document.addEventListener('fullscreenchange', syncFullscreenUI);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

  // Sound & Happy Thinking Music Toggles
  soundBtn.addEventListener('click', (e) => {
    if (e.detail > 0) soundBtn.blur();
    state.hasInteracted = true;
    state.soundOn = !state.soundOn;
    if (state.soundOn) {
      window.hermesAudio.unlock();
    }
    syncSoundUI();
    saveSettings();
  });

  if (musicBtn) {
    musicBtn.addEventListener('click', (e) => {
      if (e.detail > 0) musicBtn.blur();
      state.hasInteracted = true;
      state.musicOn = !state.musicOn;
      syncSoundUI();
      if (state.soundOn && state.musicOn) {
        window.hermesAudio.unlock();
      }
      saveSettings();
    });
  }

  // Unlock Web Audio & start gentle thinking music on first pointer interaction anywhere
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (
        e.target &&
        e.target.closest &&
        e.target.closest('#sound-toggle-btn, #music-toggle-btn')
      ) {
        return;
      }
      state.hasInteracted = true;
      if (state.soundOn) {
        window.hermesAudio.unlock();
        maybeSpeakGreetingOnFirstGesture();
      }
    },
    { passive: true }
  );

  // Parent Settings Listeners
  modeSelect.addEventListener('change', () => {
    state.mode = modeSelect.value;
    state.deck = [];
    state.seqIndex = 0;
    state.isInitialLoad = false;
    saveSettings();
    startNewPrompt({ speakPrompt: true, animateFeed: true });
  });

  orderSelect.addEventListener('change', () => {
    state.order = orderSelect.value;
    state.deck = [];
    state.seqIndex = 0;
    state.isInitialLoad = false;
    saveSettings();
    startNewPrompt({ speakPrompt: true, animateFeed: true });
  });

  if (musicTrackSelect) {
    musicTrackSelect.addEventListener('change', () => {
      state.hasInteracted = true;
      state.musicTrack = musicTrackSelect.value;
      syncMusicTrackUI();
      if (state.soundOn && state.musicOn) {
        window.hermesAudio.unlock();
      }
      saveSettings();
    });
  }

  if (lowercaseCheckbox) {
    lowercaseCheckbox.addEventListener('change', () => {
      state.showLowercase = lowercaseCheckbox.checked;
      saveSettings();
      if (state.currentItem && !isMultiCharItem(state.currentItem)) {
        renderSinglePaperGlyph(state.currentItem);
      }
    });
  }

  if (fastModeCheckbox) {
    fastModeCheckbox.addEventListener('change', () => {
      state.hasInteracted = true;
      state.fastMode = fastModeCheckbox.checked;
      syncFastModeUI();
      saveSettings();
      if (state.fastMode && state.phase === 'celebrating') {
        clearTimeout(state.celebrateTimer);
        if (state.pendingAlphabetChampion) {
          state.pendingAlphabetChampion = false;
          showAlphabetChampionStep();
        } else {
          startNewPrompt({ speakPrompt: true, animateFeed: true, afterSuccess: true });
        }
      }
    });
  }

  if (calmModeCheckbox) {
    calmModeCheckbox.addEventListener('change', () => {
      state.calmMode = calmModeCheckbox.checked;
      syncCalmModeUI();
      saveSettings();
    });
  }

  if (musicCheckbox) {
    musicCheckbox.addEventListener('change', () => {
      state.hasInteracted = true;
      state.musicOn = musicCheckbox.checked;
      syncSoundUI();
      if (state.soundOn && state.musicOn) {
        window.hermesAudio.unlock();
      }
      saveSettings();
    });
  }

  voiceCheckbox.addEventListener('change', () => {
    state.voiceOn = voiceCheckbox.checked;
    syncSoundUI();
    saveSettings();
  });

  hintCheckbox.addEventListener('change', () => {
    state.showHint = hintCheckbox.checked;
    saveSettings();
    updateKeyHighlights();
  });

  skipBtn.addEventListener('click', () => {
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    optionsPopover.hidePopover?.();
    optionsBtn?.blur();
    startNewPrompt({ speakPrompt: true, animateFeed: true });
  });

  if (optionsBtn) {
    optionsBtn.addEventListener('click', (e) => {
      if (e.detail > 0) optionsBtn.blur();
    });
  }

  if (optionsPopover) {
    optionsPopover.addEventListener('toggle', (e) => {
      if (e.newState === 'closed') {
        optionsBtn?.blur();
      }
    });
  }

  function replayCurrentPrompt() {
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    if (state.currentItem && state.phase !== 'celebrating') {
      window.hermesAudio.playClack();
      const item = state.currentItem;
      const activeChar = getActiveTargetChar();
      window.hermesAudio.speak(VoiceScript.repeat(item, activeChar), {
        mood: 'prompt',
        fast: state.fastMode
      });
    }
  }

  // Clicking the paper or its Listen Again badge reads the full prompt & target aloud
  paperSheet.addEventListener('click', replayCurrentPrompt);

  if (paperReplayBtn) {
    paperReplayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.detail > 0) paperReplayBtn.blur();
      replayCurrentPrompt();
    });
  }

  function ringCounterBell() {
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    window.hermesAudio.playShopBell?.();
    if (counterBellGroup) {
      counterBellGroup.classList.remove('is-ringing');
      void counterBellGroup.getBoundingClientRect();
      counterBellGroup.classList.add('is-ringing');
    }
  }

  if (shopBellBtn) {
    shopBellBtn.addEventListener('click', (e) => {
      if (e.detail > 0) shopBellBtn.blur();
      ringCounterBell();
    });
  }

  /* =========================================================
     VOICE ENGINE WARMUP STATUS PILL
     ========================================================= */
  let warmupShowTimer = 0;

  function syncVoiceWarmupPill(status) {
    if (!voiceWarmupPill) return;
    clearTimeout(warmupShowTimer);
    if (status === 'loading') {
      warmupShowTimer = setTimeout(() => {
        if (window.hermesPiperTTS?.status === 'loading') {
          voiceWarmupPill.hidden = false;
        }
      }, 400);
    } else {
      voiceWarmupPill.hidden = true;
    }
  }

  window.addEventListener('hermes-tts-status', (e) => {
    syncVoiceWarmupPill(e.detail?.status);
  });
  if (window.hermesPiperTTS?.status) {
    syncVoiceWarmupPill(window.hermesPiperTTS.status);
  }

  /* =========================================================
     STARTUP WELCOME BELL, NAME PROMPT, ACTIVITY PICKER & CHAMPION MODAL
     ========================================================= */
  let hasSpokenInitialGreeting = false;
  let hasRetriedGreetingOnGesture = false;

  const NEW_SHOP_WELCOME =
    'Well hello there! Welcome to my little antique shop! I am Hermes, the curious old typewriter on the counter. What is your name?';

  function speakInitialGreeting() {
    window.hermesAudio.speak(NEW_SHOP_WELCOME, {
      mood: 'prompt',
      onStart: () => {
        hasSpokenInitialGreeting = true;
      }
    });
  }

  function maybeSpeakGreetingOnFirstGesture() {
    if (
      state.namePromptPhase === 'entry' &&
      !hasSpokenInitialGreeting &&
      !hasRetriedGreetingOnGesture
    ) {
      hasRetriedGreetingOnGesture = true;
      speakInitialGreeting();
    }
  }

  function activityQuestionSpeech(name, { returning = false } = {}) {
    const who = name || playerName();
    if (returning) {
      return `Welcome back to the shop, ${who}! What would you like to work on today?`;
    }
    return `Lovely to meet you, ${who}! What would you like to work on today? The alphabet in order, random letters, letters and numbers, three letter words, four letter words, five letter words, or all available words?`;
  }

  function hideAllModalSteps() {
    if (welcomeBellStep) welcomeBellStep.hidden = true;
    if (nameEntryStep) nameEntryStep.hidden = true;
    if (nameConfirmStep) nameConfirmStep.hidden = true;
    if (activityPickerStep) activityPickerStep.hidden = true;
    if (alphabetChampionStep) alphabetChampionStep.hidden = true;
  }

  function showWelcomeBellStep() {
    state.namePromptPhase = 'welcome';
    namePromptDialog?.classList.remove('is-activity-step');
    namePromptDialog?.setAttribute('aria-labelledby', 'welcome-bell-title');
    hideAllModalSteps();
    if (welcomeBellStep) welcomeBellStep.hidden = false;
    enterShopBtn?.focus();
  }

  function enterShopFromBell() {
    if (state.namePromptPhase !== 'welcome') return;
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    window.hermesAudio.playShopBell?.();
    setTimeout(() => {
      if (state.namePromptPhase === 'welcome') {
        showNameEntryStep({ speakGreeting: true });
      }
    }, 280);
  }

  function showNameEntryStep({ speakGreeting = false } = {}) {
    state.namePromptPhase = 'entry';
    state.pendingPlayerName = '';
    namePromptDialog?.classList.remove('is-activity-step');
    namePromptDialog?.setAttribute('aria-labelledby', 'name-prompt-title');
    hideAllModalSteps();
    if (nameEntryStep) nameEntryStep.hidden = false;
    if (nameEntryError) nameEntryError.hidden = true;
    if (playerNameInput) {
      playerNameInput.value = '';
      playerNameInput.focus();
    }
    if (speakGreeting) {
      speakInitialGreeting();
    } else {
      window.hermesAudio.speak('What is your name?', { mood: 'prompt' });
    }
  }

  function showNameConfirmStep(name) {
    state.namePromptPhase = 'confirm';
    state.pendingPlayerName = name;
    namePromptDialog?.classList.remove('is-activity-step');
    namePromptDialog?.setAttribute('aria-labelledby', 'name-confirm-title');
    hideAllModalSteps();
    if (nameConfirmStep) nameConfirmStep.hidden = false;
    if (nameConfirmValue) nameConfirmValue.textContent = name;
    nameYesBtn?.focus();
    window.hermesAudio.speak(
      `${name}? Is that right? Press Y for Yes or N for No`,
      { mood: 'prompt' }
    );
    if (!state.currentItem) {
      window.hermesAudio.preload?.(activityQuestionSpeech(name));
    } else {
      window.hermesAudio.preload?.(`Lovely to meet you, ${name}!`, {
        fast: state.fastMode
      });
    }
  }

  function showActivityPickerStep({ returning = false } = {}) {
    state.namePromptPhase = 'activity';
    namePromptDialog?.classList.add('is-activity-step');
    namePromptDialog?.setAttribute('aria-labelledby', 'activity-picker-title');
    hideAllModalSteps();
    if (activityPickerStep) activityPickerStep.hidden = false;
    if (activityTitlePrefix) {
      activityTitlePrefix.textContent = returning
        ? 'Welcome back,'
        : 'What would you like to work on,';
    }
    if (activityPlayerName) activityPlayerName.textContent = playerName();
    if (activityTitleSuffix) {
      activityTitleSuffix.textContent = returning ? '!' : '?';
    }
    if (switchPlayerBtn) {
      switchPlayerBtn.hidden = !returning;
    }
    if (switchPlayerName) {
      switchPlayerName.textContent = playerName();
    }
    activityOptionsGrid?.querySelector('.activity-option-btn')?.focus();
    window.hermesAudio.speak(activityQuestionSpeech(playerName(), { returning }), {
      mood: 'prompt'
    });
  }

  function showAlphabetChampionStep() {
    state.namePromptPhase = 'champion';
    namePromptDialog?.classList.remove('is-activity-step');
    namePromptDialog?.setAttribute('aria-labelledby', 'alphabet-champion-title');
    hideAllModalSteps();
    if (alphabetChampionStep) alphabetChampionStep.hidden = false;
    if (championPlayerName) championPlayerName.textContent = playerName();
    if (namePromptDialog && !namePromptDialog.open) {
      namePromptDialog.showModal?.();
    }
    spawnConfettiBurst(52);
    window.hermesAudio.playAlphabetFanfare?.();
    window.hermesAudio.speak(
      `Hooray, ${playerName()}! You typed the whole alphabet from A to Z! Proper brilliant!`,
      { mood: 'cheer', fast: state.fastMode, delayMs: 220 }
    );
    championAgainBtn?.focus();
  }

  function selectStartupActivity(activityId) {
    const choice = STARTUP_ACTIVITIES[activityId];
    if (!choice || state.namePromptPhase !== 'activity') return;
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    window.hermesAudio.playClack();

    state.mode = choice.mode;
    state.order = choice.order;
    state.deck = [];
    state.seqIndex = 0;
    state.isInitialLoad = false;
    if (modeSelect) modeSelect.value = state.mode;
    if (orderSelect) orderSelect.value = state.order;
    saveSettings();

    state.namePromptPhase = 'done';
    namePromptDialog?.classList.remove('is-activity-step');
    namePromptDialog?.close();
    startNewPrompt({ speakPrompt: true, animateFeed: true });
  }

  function updateStreakUI({ bumped = false } = {}) {
    if (streakCountEl) {
      streakCountEl.textContent = String(state.correctCount);
    }
    if (streakPill && bumped) {
      streakPill.classList.remove('is-bump');
      void streakPill.offsetWidth;
      streakPill.classList.add('is-bump');
    }
    if (bestStreakPill && bestStreakCountEl) {
      const showBest = state.hasResetStreak && state.bestStreak > 0;
      bestStreakPill.hidden = !showBest;
      bestStreakCountEl.textContent = String(state.bestStreak);
      bestStreakPill.classList.toggle('is-new-record', state.isNewBestRun);
    }
  }

  function updateBackgroundColorProgress() {
    const stage = Math.min(state.warmthCount, FULL_COLOR_STAGE_COUNT);
    const ratio = stage / FULL_COLOR_STAGE_COUNT;
    const pct = Math.round(ratio * 1000) / 10;
    const excitement =
      stage === 0
        ? 'calm'
        : stage <= 3
          ? 'warm'
          : stage <= 7
            ? 'grooving'
            : 'party';
    body.style.setProperty('--bg-color-progress', String(ratio));
    body.style.setProperty('--bg-color-pct', `${pct}%`);
    body.style.setProperty('--dance-amp', String(ratio));
    body.dataset.colorStage = String(stage);
    body.dataset.excitement = excitement;
    body.classList.toggle('is-bg-animating', stage >= 6);
  }

  function confirmPlayerName() {
    if (state.namePromptPhase !== 'confirm') return;
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    window.hermesAudio.playClack();
    window.setHermesPlayerName(state.pendingPlayerName);
    if (state.currentItem) {
      state.namePromptPhase = 'done';
      namePromptDialog?.classList.remove('is-activity-step');
      namePromptDialog?.close();
      window.hermesAudio.speak(`Lovely to meet you, ${playerName()}!`, {
        mood: 'cheer',
        fast: state.fastMode
      });
    } else if (activityPickerStep) {
      showActivityPickerStep({ returning: false });
    } else {
      state.namePromptPhase = 'done';
      namePromptDialog?.close();
      startNewPrompt({ speakPrompt: true, animateFeed: true });
    }
  }

  function rejectPlayerName() {
    if (state.namePromptPhase !== 'confirm') return;
    state.hasInteracted = true;
    window.hermesAudio.unlock();
    window.hermesAudio.playClack();
    showNameEntryStep({ speakGreeting: false });
  }

  function openNamePrompt({ isChange = false } = {}) {
    if (!namePromptDialog || typeof namePromptDialog.showModal !== 'function') {
      state.namePromptPhase = 'done';
      if (!state.currentItem) {
        startNewPrompt({ speakPrompt: false, animateFeed: false });
      }
      return;
    }
    if (!namePromptDialog.open) {
      namePromptDialog.showModal();
    }
    if (isChange) {
      showNameEntryStep({ speakGreeting: false });
    } else if (state.hasSavedPlayerName) {
      showActivityPickerStep({ returning: true });
    } else if (welcomeBellStep) {
      showWelcomeBellStep();
    } else {
      showNameEntryStep({ speakGreeting: true });
    }
  }

  if (changeActivityBtn) {
    changeActivityBtn.addEventListener('click', () => {
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      optionsPopover.hidePopover?.();
      optionsBtn?.blur();
      if (namePromptDialog && !namePromptDialog.open) {
        namePromptDialog.showModal();
      }
      showActivityPickerStep({ returning: true });
    });
  }

  if (changeNameBtn) {
    changeNameBtn.addEventListener('click', () => {
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      optionsPopover.hidePopover?.();
      optionsBtn?.blur();
      openNamePrompt({ isChange: true });
    });
  }

  if (enterShopBtn) {
    enterShopBtn.addEventListener('click', enterShopFromBell);
  }

  if (switchPlayerBtn) {
    switchPlayerBtn.addEventListener('click', () => {
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      showNameEntryStep({ speakGreeting: false });
    });
  }

  if (championAgainBtn) {
    championAgainBtn.addEventListener('click', () => {
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      state.seqIndex = 0;
      state.namePromptPhase = 'done';
      namePromptDialog?.close();
      startNewPrompt({ speakPrompt: true, animateFeed: true });
    });
  }

  if (championPickBtn) {
    championPickBtn.addEventListener('click', () => {
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      showActivityPickerStep({ returning: true });
    });
  }

  if (namePromptDialog) {
    // Keep the startup dialog open until complete; allow Esc when opened mid-game
    namePromptDialog.addEventListener('cancel', (e) => {
      if (!state.currentItem) {
        e.preventDefault();
        return;
      }
      state.namePromptPhase = 'done';
    });

    namePromptDialog.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (state.namePromptPhase === 'welcome') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          enterShopFromBell();
        }
      } else if (state.namePromptPhase === 'confirm') {
        const key = e.key.toLowerCase();
        if (key === 'y') {
          e.preventDefault();
          e.stopPropagation();
          confirmPlayerName();
        } else if (key === 'n') {
          e.preventDefault();
          e.stopPropagation();
          rejectPlayerName();
        }
      } else if (state.namePromptPhase === 'activity') {
        const idx = Number(e.key) - 1;
        if (Number.isInteger(idx) && idx >= 0 && idx < ACTIVITY_SHORTCUT_IDS.length) {
          e.preventDefault();
          e.stopPropagation();
          selectStartupActivity(ACTIVITY_SHORTCUT_IDS[idx]);
        }
      } else if (state.namePromptPhase === 'champion' && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        championAgainBtn?.click();
      }
    });
  }

  if (activityOptionsGrid) {
    activityOptionsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest?.('.activity-option-btn');
      if (!btn || !btn.dataset.activity) return;
      selectStartupActivity(btn.dataset.activity);
    });
  }

  if (nameEntryForm) {
    nameEntryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      state.hasInteracted = true;
      window.hermesAudio.unlock();
      window.hermesAudio.playClack();
      const rawName = playerNameInput ? playerNameInput.value.trim() : '';
      if (!rawName) {
        if (nameEntryError) nameEntryError.hidden = false;
        playerNameInput?.focus();
        window.hermesAudio.speak('Please type your name.', { mood: 'oops' });
        return;
      }
      showNameConfirmStep(rawName);
    });
  }

  if (playerNameInput) {
    let namePreloadTimer = 0;
    playerNameInput.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.length === 1 || e.key === 'Backspace') {
        state.hasInteracted = true;
        window.hermesAudio.unlock();
        window.hermesAudio.playClack();
        maybeSpeakGreetingOnFirstGesture();
      }
    });
    playerNameInput.addEventListener('input', () => {
      if (nameEntryError) nameEntryError.hidden = true;
      clearTimeout(namePreloadTimer);
      const trimmed = playerNameInput.value.trim();
      if (!trimmed) return;
      namePreloadTimer = setTimeout(() => {
        window.hermesAudio.preload?.(
          `${trimmed}? Is that right? Press Y for Yes or N for No`
        );
        if (state.currentItem) {
          window.hermesAudio.preload?.(`Lovely to meet you, ${trimmed}!`, {
            fast: state.fastMode
          });
        } else {
          window.hermesAudio.preload?.(activityQuestionSpeech(trimmed));
        }
      }, 200);
    });
  }

  if (nameYesBtn) {
    nameYesBtn.addEventListener('click', confirmPlayerName);
  }

  if (nameNoBtn) {
    nameNoBtn.addEventListener('click', rejectPlayerName);
  }

  // Boot!
  loadSettings();
  updateBackgroundColorProgress();
  renderTypewriterKeys();
  openNamePrompt();
})();
