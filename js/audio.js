/**
 * Web Audio API Vintage Typewriter & Cartoon Sound Synthesizer + Friendly Speech
 */
(function () {
  const AUDIO_ASSET_BASE = new URL(
    'vendor/audio/',
    (typeof document !== 'undefined' && document.baseURI) ||
      (typeof window !== 'undefined' && window.location && window.location.href) ||
      'http://localhost/'
  ).href;

  const MUSIC_TRACKS = {
    'hidden-agenda': 'hidden-agenda.mp3',
    'george-street-shuffle': 'george-street-shuffle.mp3',
    'fairytale-waltz': 'fairytale-waltz.mp3'
  };
  const DEFAULT_MUSIC_TRACK = 'hidden-agenda';

  const NOTE_HZ = {
    C3: 130.81,
    D3: 146.83,
    E3: 164.81,
    F3: 174.61,
    G3: 196.0,
    A3: 220.0,
    B3: 246.94,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    B5: 987.77,
    C6: 1046.5
  };

  // Cheerful 8-bar (64 eighth-note) C-major playground marimba + pizzicato bass loop (~106 BPM)
  const MUSIC_STEP_SEC = 60 / 106 / 2;
  const THINKING_BARS = [
    {
      bass: ['C3', 'G3'],
      chord: ['E4', 'G4'],
      melody: ['E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'E5']
    },
    {
      bass: ['A3', 'E3'],
      chord: ['C4', 'E4'],
      melody: ['C5', null, 'E5', 'G5', 'A5', 'G5', 'E5', null]
    },
    {
      bass: ['F3', 'C3'],
      chord: ['F4', 'A4'],
      melody: ['F5', 'A5', 'C6', 'A5', 'G5', 'F5', 'E5', 'D5']
    },
    {
      bass: ['G3', 'D3'],
      chord: ['D4', 'G4'],
      melody: ['G5', null, 'B5', 'A5', 'G5', null, 'D5', 'F5']
    },
    {
      bass: ['C3', 'G3'],
      chord: ['E4', 'G4'],
      melody: ['E5', 'G5', 'C6', 'B5', 'A5', 'G5', 'E5', 'C5']
    },
    {
      bass: ['E3', 'A3'],
      chord: ['E4', 'G4'],
      melody: ['G5', 'E5', 'D5', 'E5', 'C5', null, 'E5', 'G5']
    },
    {
      bass: ['D3', 'A3'],
      chord: ['F4', 'A4'],
      melody: ['F5', 'D5', 'F5', 'A5', 'G5', 'E5', 'F5', 'A5']
    },
    {
      bass: ['G3', 'D3'],
      chord: ['D4', 'F4'],
      melody: ['B5', 'G5', 'A5', 'B5', 'C6', null, 'G5', null]
    }
  ];
  const TOTAL_MUSIC_STEPS = THINKING_BARS.length * 8;

  class HermesAudio {
    constructor() {
      this.ctx = null;
      this.soundEnabled = true;
      this.musicEnabled = true;
      this.voiceEnabled = true;
      this.isCelebrating = false;
      this.isSpeechDucking = false;
      this.preferredVoice = null;
      this.voiceProfile = { pitch: 1.0, rate: 0.96 };
      this.lastBuzzSpeechAt = 0;

      this.musicBus = null;
      this.musicFilter = null;
      this.musicTrack = DEFAULT_MUSIC_TRACK;
      this._musicTimer = null;
      this._speechDuckTimer = null;
      this._nextMusicNoteTime = 0;
      this._musicStep = 0;
      this._musicRawCache = new Map();
      this._musicBufferCache = new Map();
      this._musicSource = null;
      this._musicTrackSeq = 0;
      this._musicOffsetByTrack = new Map();
      this._musicStartedAt = 0;
      this._musicBufferDuration = 0;
      this._useProceduralFallback = false;

      this._speechSeq = 0;
      this._speechChain = Promise.resolve();
      this._activeSpeechSource = null;
      this._activeSpeechCount = 0;
      this._pendingGestureSpeech = null;
      this._resumePromise = null;
      this._clipRawCache = new Map();
      this._clipBufferCache = new Map();
      this._speechTimer = null;

      this._initVoices();
      this._initVisibilityHandling();
      this._preloadStartupClips();
    }

    _preloadStartupClips() {
      if (this._canUsePackagedVoice()) {
        const startupLines = [
          'Well hello there! Welcome to my little antique shop! I am Hermes, the curious old typewriter on the counter. What is your name?',
          'What is your name?',
          'Please type your name.',
          'd is for Dog!'
        ];
        for (const line of startupLines) {
          const clipUrl = window.hermesPiperTTS.getClipUrl(line);
          if (clipUrl) {
            this._fetchClipBytes(clipUrl).catch(() => {});
          }
        }
        window.hermesPiperTTS.warmup?.();
      }
      if (this._canLoadMusicTracks()) {
        this._fetchMusicBytes(this.musicTrack).catch(() => {});
      }
    }

    _canUsePackagedVoice() {
      const hasAudioCtx =
        typeof window !== 'undefined' &&
        Boolean(window.AudioContext || window.webkitAudioContext);
      return Boolean(
        hasAudioCtx &&
          typeof window.hermesPiperTTS === 'object' &&
          window.hermesPiperTTS !== null &&
          window.hermesPiperTTS.isSupported?.()
      );
    }

    _ensureAudioContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      return this.ctx;
    }

    _initVoices() {
      // Fallback only for environments where Web Audio / WASM / HTTP packaged voice cannot run (e.g. file://).
      this._pickVoice = () => {
        if (!('speechSynthesis' in window)) return;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const britishMale =
          voices.find((v) => /^en-GB/i.test(v.lang) && /daniel|arthur|oliver|george|male/i.test(v.name)) ||
          voices.find((v) => /^en-GB/i.test(v.lang)) ||
          voices.find((v) => /^en/i.test(v.lang)) ||
          null;
        this.preferredVoice = britishMale;
        this.voiceProfile = { pitch: 1.0, rate: 0.96 };
      };
      this._pickVoice();
      if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = this._pickVoice;
      }
    }

    _initVisibilityHandling() {
      if (typeof document === 'undefined' || !document.addEventListener) return;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this._stopMusicScheduler();
        } else if (this.ctx && this.soundEnabled && this.musicEnabled) {
          this._startMusicScheduler();
        }
      });
    }

    unlock() {
      this._ensureAudioContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        if (!this._resumePromise) {
          this._resumePromise = this.ctx
            .resume()
            .then(() => {
              this._resumePromise = null;
              this._flushPendingGestureSpeech();
            })
            .catch(() => {
              this._resumePromise = null;
            });
        }
      } else if (this.ctx && this.ctx.state === 'running') {
        this._flushPendingGestureSpeech();
      }
      if (this.ctx) {
        this._ensureMusicBus();
        if (this.soundEnabled && this.musicEnabled) {
          this._startMusicScheduler();
        }
      }
    }

    setSoundEnabled(enabled) {
      this.soundEnabled = Boolean(enabled);
      if (!this.soundEnabled) {
        this._cancelPackagedSpeech();
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
      this._syncMusicPlayback();
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      this._syncMusicPlayback();
    }

    setMusicTrack(trackId) {
      const nextTrack = Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, trackId)
        ? trackId
        : DEFAULT_MUSIC_TRACK;
      if (this.musicTrack === nextTrack) return;
      this._stopMusicScheduler();
      this.musicTrack = nextTrack;
      this._useProceduralFallback = false;
      if (this._canLoadMusicTracks() && this.soundEnabled && this.musicEnabled) {
        this._fetchMusicBytes(nextTrack).catch(() => {});
      }
      this._syncMusicPlayback();
    }

    setCelebrating(active) {
      this.isCelebrating = Boolean(active);
      this._updateMusicBusGain();
    }

    setVoiceEnabled(enabled) {
      this.voiceEnabled = Boolean(enabled);
      if (!this.voiceEnabled) {
        this._cancelPackagedSpeech();
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
    }

    _normalizeSpeechText(text) {
      // Prevent OS speech synthesizers from saying "Capital F, Capital O, Capital X"
      // whenever an isolated uppercase letter appears in the utterance string.
      return String(text).replace(/\b([A-Z])\b/g, (match) => {
        if (match === 'I') return 'I';
        if (match === 'A') return 'ay';
        return match.toLowerCase();
      });
    }

    _duckMusicForSpeech(durationMs = 2400) {
      this.isSpeechDucking = true;
      this._updateMusicBusGain();
      clearTimeout(this._speechDuckTimer);
      this._speechDuckTimer = setTimeout(() => {
        if (this._activeSpeechCount <= 0) {
          this.isSpeechDucking = false;
          this._updateMusicBusGain();
        }
      }, durationMs);
    }

    _clearSpeechDucking() {
      clearTimeout(this._speechDuckTimer);
      if (this._activeSpeechCount <= 0) {
        this.isSpeechDucking = false;
        this._updateMusicBusGain();
      }
    }

    _cancelPackagedSpeech() {
      clearTimeout(this._speechTimer);
      this._speechSeq += 1;
      this._pendingGestureSpeech = null;
      if (this._activeSpeechSource) {
        const src = this._activeSpeechSource;
        this._activeSpeechSource = null;
        try {
          src.stop();
        } catch (_) {
          // Source may already be stopped
        }
      }
      this._activeSpeechCount = 0;
      this._speechChain = Promise.resolve();
      this._clearSpeechDucking();
    }

    _flushPendingGestureSpeech() {
      if (!this._pendingGestureSpeech) return;
      if (!this.soundEnabled || !this.voiceEnabled) {
        this._pendingGestureSpeech = null;
        return;
      }
      if (!this.ctx || this.ctx.state !== 'running') return;
      const pending = this._pendingGestureSpeech;
      this._pendingGestureSpeech = null;
      this._speakPackaged(pending.spokenText, pending.opts);
    }

    async _fetchClipBytes(url) {
      let pending = this._clipRawCache.get(url);
      if (!pending) {
        pending = fetch(url).then((res) => {
          if (!res.ok) throw new Error(`Clip fetch failed: ${res.status}`);
          return res.arrayBuffer();
        });
        this._clipRawCache.set(url, pending);
      }
      try {
        return await pending;
      } catch (err) {
        this._clipRawCache.delete(url);
        throw err;
      }
    }

    _lengthScaleForOptions({ fast = false } = {}) {
      // Adjust speaking pace natively inside Piper VITS without shifting pitch or timbre.
      return fast ? 0.88 : 1.0;
    }

    async _prepareSpeechBuffer(spokenText, { fast = false } = {}) {
      const piper = window.hermesPiperTTS;
      const clipUrl = piper.getClipUrl(spokenText);
      if (clipUrl) {
        const cached = this._clipBufferCache.get(clipUrl);
        if (cached) return cached;
        const raw = await this._fetchClipBytes(clipUrl);
        const decoded = await this.ctx.decodeAudioData(raw.slice(0));
        this._clipBufferCache.set(clipUrl, decoded);
        return decoded;
      }

      const lengthScale = this._lengthScaleForOptions({ fast });
      const samples = await piper.synthesize(spokenText, { lengthScale });
      if (!samples || !samples.length) return null;
      const sampleRate = piper.sampleRate || 22050;
      const audioBuffer = this.ctx.createBuffer(1, samples.length, sampleRate);
      audioBuffer.getChannelData(0).set(samples);
      return audioBuffer;
    }

    _playSpeechBuffer(buffer, { onStart = null, seq }) {
      if (!buffer || !this.ctx || seq !== this._speechSeq) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        if (!this.soundEnabled || !this.voiceEnabled || seq !== this._speechSeq) {
          resolve();
          return;
        }
        // Always play at pure 1.0x rate & 0 detune so Hermes's voice stays 100% consistent
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (this._activeSpeechSource === source) {
            this._activeSpeechSource = null;
          }
          this._activeSpeechCount = Math.max(0, this._activeSpeechCount - 1);
          this._clearSpeechDucking();
          resolve();
        };

        source.onended = finish;
        this._activeSpeechSource = source;
        this._activeSpeechCount += 1;

        const durationMs = Math.max(400, Math.ceil(buffer.duration * 1000) + 350);
        this._duckMusicForSpeech(durationMs);

        try {
          source.start(0);
          onStart?.();
        } catch (_) {
          finish();
        }
      });
    }

    _speakPackaged(spokenText, { mood = 'prompt', fast = false, queue = false, onStart = null }) {
      this._ensureAudioContext();
      if (!this.ctx || this.ctx.state !== 'running') {
        // Autoplay blocked until first user gesture: pre-warm audio and store pending utterance once
        const alreadyPendingSame =
          this._pendingGestureSpeech &&
          this._pendingGestureSpeech.spokenText === spokenText;
        if (!alreadyPendingSame) {
          if (!queue) {
            this._cancelPackagedSpeech();
          }
          this.preload(spokenText, { fast });
          this._pendingGestureSpeech = {
            spokenText,
            opts: { mood, fast, queue, onStart }
          };
        }
        if (this.ctx && this.ctx.state === 'suspended' && !this._resumePromise) {
          this._resumePromise = this.ctx
            .resume()
            .then(() => {
              this._resumePromise = null;
              this._flushPendingGestureSpeech();
            })
            .catch(() => {
              this._resumePromise = null;
            });
        }
        return;
      }

      if (!queue) {
        this._cancelPackagedSpeech();
      }
      const seq = this._speechSeq;

      // Start loading/synthesizing right away even if queued behind an active celebration line
      const bufferPromise = this._prepareSpeechBuffer(spokenText, { fast });

      this._speechChain = this._speechChain
        .catch(() => {})
        .then(async () => {
          if (seq !== this._speechSeq || !this.soundEnabled || !this.voiceEnabled) return;
          const buffer = await bufferPromise;
          if (!buffer || seq !== this._speechSeq || !this.soundEnabled || !this.voiceEnabled) {
            return;
          }
          await this._playSpeechBuffer(buffer, {
            onStart,
            seq
          });
        })
        .catch((err) => {
          // Never silently swap to a mismatched browser OS voice mid-session
          console.warn('[HermesTTS] Packaged speech error:', err?.message || err);
        });
    }

    _speakWithSpeechSynthesis(
      spokenText,
      { fast = false, queue = false, onStart = null } = {}
    ) {
      if (!('speechSynthesis' in window)) return;
      const base = this.voiceProfile || { pitch: 1.0, rate: 0.96 };
      const rate = base.rate * (fast ? 1.1 : 1);

      try {
        if (!this.preferredVoice && this._pickVoice) {
          this._pickVoice();
        }
        this._duckMusicForSpeech(2400);

        if (!queue) {
          window.speechSynthesis.cancel();
        }
        const utter = new SpeechSynthesisUtterance(spokenText);
        if (this.preferredVoice) {
          utter.voice = this.preferredVoice;
          utter.lang = this.preferredVoice.lang;
        }
        utter.rate = rate;
        utter.pitch = base.pitch;
        utter.volume = 1;
        utter.onstart = () => {
          this._duckMusicForSpeech(2400);
          onStart?.();
        };
        utter.onend = () => {
          if (window.speechSynthesis.pending) return;
          clearTimeout(this._speechDuckTimer);
          this.isSpeechDucking = false;
          this._updateMusicBusGain();
        };
        window.speechSynthesis.speak(utter);
      } catch (_) {
        // Ignore speech synthesis quirks gracefully
      }
    }

    preload(text, { fast = false } = {}) {
      if (!this.soundEnabled || !this.voiceEnabled) return;
      if (!this._canUsePackagedVoice()) return;
      const spokenText = this._normalizeSpeechText(text);
      const clipUrl = window.hermesPiperTTS.getClipUrl(spokenText);
      if (clipUrl) {
        this._fetchClipBytes(clipUrl).catch(() => {});
      } else {
        const lengthScale = this._lengthScaleForOptions({ fast });
        window.hermesPiperTTS.preload(spokenText, { lengthScale });
      }
    }

    /**
     * Speak in Hermes's consistent packaged character voice (Piper GB Northern English Male).
     * Falls back to Web Speech API only when Web Audio / WASM / HTTP is unavailable.
     * @param {string} text
     * @param {object} [opts]
     * @param {'prompt'|'cheer'|'echo'|'oops'} [opts.mood] Context label (kept uniform in timbre)
     * @param {boolean} [opts.fast] Speak a little quicker via native Piper length_scale (Fast Mode)
     * @param {boolean} [opts.queue] Wait for current speech to finish instead of cutting it off
     * @param {number} [opts.delayMs]
     * @param {boolean} [opts.isBuzz] Throttle repeated "oops" lines
     */
    speak(
      text,
      {
        mood = 'prompt',
        fast = false,
        queue = false,
        delayMs = 0,
        isBuzz = false,
        onStart = null
      } = {}
    ) {
      if (!this.soundEnabled || !this.voiceEnabled) return;
      const usePackaged = this._canUsePackagedVoice();
      if (!usePackaged && !('speechSynthesis' in window)) return;

      const now = performance.now();
      if (isBuzz && now - this.lastBuzzSpeechAt < 1800) {
        return;
      }
      if (isBuzz) {
        this.lastBuzzSpeechAt = now;
      }

      const spokenText = this._normalizeSpeechText(text);

      const run = () => {
        if (!this.soundEnabled || !this.voiceEnabled) return;
        if (this._canUsePackagedVoice()) {
          this._speakPackaged(spokenText, { mood, fast, queue, onStart });
        } else {
          this._speakWithSpeechSynthesis(spokenText, { mood, fast, queue, onStart });
        }
      };

      clearTimeout(this._speechTimer);
      if (delayMs > 0) {
        if (usePackaged) {
          this.preload(text, { fast });
        }
        this._speechTimer = setTimeout(run, delayMs);
      } else {
        run();
      }
    }

    /** Crisp mechanical typewriter key strike */
    playClack() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;

      // Short filtered mechanical click
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.022);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1900, t);
      filter.Q.setValueAtTime(1.8, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);

      // Platen rubber thud
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(165, t);
      thud.frequency.exponentialRampToValueAtTime(52, t + 0.035);
      thudGain.gain.setValueAtTime(0.22, t);
      thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      thud.connect(thudGain);
      thudGain.connect(this.ctx.destination);
      thud.start(t);
      thud.stop(t + 0.04);
    }

    /** Playful comic game-show buzz for wrong key ("Bzz-bzzt!") */
    playBuzz() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const pulses = [
        { start: 0, dur: 0.11, f1: 148, f2: 132 },
        { start: 0.13, dur: 0.22, f1: 122, f2: 96 }
      ];

      pulses.forEach(({ start, dur, f1, f2 }) => {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(f1, t + start);
        osc1.frequency.linearRampToValueAtTime(f2, t + start + dur);
        osc2.frequency.setValueAtTime(f1 * 1.01, t + start);
        osc2.frequency.linearRampToValueAtTime(f2 * 0.99, t + start + dur);

        // Warm low-pass so the buzz is comical and friendly for a 4-year-old
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(680, t + start);
        filter.Q.setValueAtTime(2.5, t + start);

        gain.gain.setValueAtTime(0.001, t + start);
        gain.gain.linearRampToValueAtTime(0.2, t + start + 0.015);
        gain.gain.setValueAtTime(0.18, t + start + dur - 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + start + dur);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(t + start);
        osc2.start(t + start);
        osc1.stop(t + start + dur + 0.01);
        osc2.stop(t + start + dur + 0.01);
      });
    }

    /** Typewriter carriage return bell DING + joyful fanfare + character motif */
    playSuccess(sfxType = 'sparkle', { fast = false } = {}) {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const decayScale = fast ? 0.6 : 1;

      // 1. Shimmering Vintage Typewriter Bell "DING!"
      const bellPartials = [
        { freq: 1760, amp: 0.24, decay: 1.05 * decayScale },
        { freq: 3520, amp: 0.12, decay: 0.65 * decayScale },
        { freq: 5180, amp: 0.07, decay: 0.38 * decayScale }
      ];
      bellPartials.forEach(({ freq, amp, decay }) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(amp, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + decay);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.02);
      });

      // 2. Cheerful Cartoon Colour-Burst Marimba/Brass Arpeggio
      const stepSec = fast ? 0.045 : 0.075;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, idx) => {
        const st = t + (fast ? 0.035 : 0.06) + idx * stepSec;
        const dur = (idx === notes.length - 1 ? 0.55 : 0.22) * (fast ? 0.68 : 1);
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        sub.type = 'sine';
        osc.frequency.setValueAtTime(freq, st);
        sub.frequency.setValueAtTime(freq * 2, st);

        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.2, st + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, st + dur);

        osc.connect(gain);
        sub.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(st);
        sub.start(st);
        osc.stop(st + dur + 0.02);
        sub.stop(st + dur + 0.02);
      });

      // 3. Playful Character Sound Effect
      this._playCritterMotif(sfxType, t + (fast ? 0.21 : 0.38));
    }

    _playCritterMotif(type, start) {
      if (!this.ctx) return;

      const tone = (freqStart, freqEnd, st, dur, wave = 'sine', vol = 0.16) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freqStart, st);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), st + dur);
        }
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(vol, st + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, st + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + dur + 0.02);
      };

      switch (type) {
        case 'ribbit': // Two bubbly pond frog croaks "Rib-bit!"
          tone(165, 295, start, 0.08, 'triangle', 0.18);
          tone(205, 390, start + 0.11, 0.11, 'triangle', 0.2);
          break;
        case 'crunch': // Crispy woodland acorn & autumn leaf nibble
          [0, 0.06, 0.13, 0.19].forEach((dt, i) => {
            const base = i % 2 === 0 ? 340 : 275;
            tone(base, base * 0.42, start + dt, 0.05, 'triangle', 0.17);
          });
          break;
        case 'bark': // Playful "Arf! Arf!"
          tone(340, 520, start, 0.09, 'triangle', 0.2);
          tone(520, 260, start + 0.06, 0.08, 'triangle', 0.18);
          tone(380, 580, start + 0.19, 0.1, 'triangle', 0.2);
          tone(580, 280, start + 0.25, 0.09, 'triangle', 0.18);
          break;
        case 'oink': // Cute piglet snort-oink
          tone(190, 145, start, 0.11, 'sawtooth', 0.12);
          tone(210, 155, start + 0.14, 0.13, 'sawtooth', 0.12);
          break;
        case 'moo': // Warm friendly cow "Moooo"
          tone(185, 165, start, 0.36, 'sawtooth', 0.11);
          break;
        case 'bee': // Happy honeybee buzz
          tone(260, 295, start, 0.14, 'sawtooth', 0.1);
          tone(295, 250, start + 0.14, 0.16, 'sawtooth', 0.1);
          break;
        case 'hoot': // Wise owl "Hoo-hoo!"
          tone(460, 410, start, 0.15, 'sine', 0.18);
          tone(440, 380, start + 0.2, 0.22, 'sine', 0.18);
          break;
        case 'zap': // Comic electric zap!
          tone(1450, 220, start, 0.14, 'sawtooth', 0.14);
          tone(1680, 310, start + 0.12, 0.16, 'sawtooth', 0.14);
          break;
        case 'rocket': // Rising space zoom
          tone(220, 980, start, 0.32, 'triangle', 0.16);
          break;
        case 'splash':
        case 'bubble': // Bubbly water bloops
          [320, 480, 680, 920].forEach((f, i) => {
            tone(f * 0.75, f * 1.35, start + i * 0.055, 0.08, 'sine', 0.16);
          });
          break;
        case 'boing': // Cartoon spring boing!
          tone(190, 640, start, 0.28, 'sine', 0.2);
          break;
        case 'chirp': // Tweet-tweet!
          tone(1400, 2200, start, 0.07, 'sine', 0.14);
          tone(1500, 2500, start + 0.1, 0.09, 'sine', 0.14);
          break;
        case 'meow':
          tone(680, 920, start, 0.12, 'triangle', 0.15);
          tone(920, 520, start + 0.12, 0.2, 'triangle', 0.15);
          break;
        case 'train': // Choo-choo whistle fifth!
          tone(440, 440, start, 0.18, 'triangle', 0.14);
          tone(587.3, 587.3, start, 0.18, 'sine', 0.14);
          tone(440, 440, start + 0.22, 0.26, 'triangle', 0.14);
          tone(587.3, 587.3, start + 0.22, 0.26, 'sine', 0.14);
          break;
        case 'giggle': // Playful 4-chirp bouncing cartoon giggle
          [
            [540, 700, 0],
            [620, 820, 0.075],
            [700, 960, 0.15],
            [640, 860, 0.225]
          ].forEach(([f1, f2, dt]) => {
            tone(f1, f2, start + dt, 0.065, 'sine', 0.15);
            tone(f1 * 1.25, f2 * 1.2, start + dt + 0.008, 0.05, 'triangle', 0.07);
          });
          break;
        case 'trumpet': { // Cheerful cartoon elephant trumpet
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1650, start);
          filter.Q.setValueAtTime(2.2, start);

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.14, start + 0.03);
          gain.gain.setValueAtTime(0.13, start + 0.28);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.39);

          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          osc1.type = 'sawtooth';
          osc2.type = 'triangle';
          osc1.frequency.setValueAtTime(290, start);
          osc1.frequency.linearRampToValueAtTime(620, start + 0.1);
          osc1.frequency.linearRampToValueAtTime(510, start + 0.2);
          osc1.frequency.linearRampToValueAtTime(790, start + 0.36);

          osc2.frequency.setValueAtTime(293, start);
          osc2.frequency.linearRampToValueAtTime(625, start + 0.1);
          osc2.frequency.linearRampToValueAtTime(514, start + 0.2);
          osc2.frequency.linearRampToValueAtTime(796, start + 0.36);

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);
          osc1.start(start);
          osc2.start(start);
          osc1.stop(start + 0.4);
          osc2.stop(start + 0.4);
          break;
        }
        case 'roar': { // Warm friendly cartoon roar / rumble (gentle, not scary)
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(480, start);
          filter.Q.setValueAtTime(1.4, start);

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.16, start + 0.045);
          gain.gain.setValueAtTime(0.14, start + 0.24);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.39);

          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          osc1.type = 'sawtooth';
          osc2.type = 'triangle';
          osc1.frequency.setValueAtTime(150, start);
          osc1.frequency.exponentialRampToValueAtTime(86, start + 0.38);
          osc2.frequency.setValueAtTime(110, start);
          osc2.frequency.exponentialRampToValueAtTime(66, start + 0.38);

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);
          osc1.start(start);
          osc2.start(start);
          osc1.stop(start + 0.4);
          osc2.stop(start + 0.4);
          break;
        }
        case 'monkey': // Playful "ooh-ooh-aah-aah!"
          [
            [420, 690, 0],
            [460, 740, 0.085],
            [590, 950, 0.17],
            [530, 840, 0.255]
          ].forEach(([f1, f2, dt]) => {
            tone(f1, f2, start + dt, 0.08, 'triangle', 0.16);
          });
          break;
        case 'xylophone':
        case 'sparkle':
        default:
          [1046.5, 1174.7, 1318.5, 1568.0].forEach((f, i) => {
            tone(f, f, start + i * 0.045, 0.16, 'sine', 0.12);
          });
          break;
      }
    }

    /** Crisp rising marimba ding when stamping intermediate letters of a 3/4/5-letter word */
    playLetterStep(stepIndex = 0) {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // C5 E5 G5 B5 C6
      const freq = notes[Math.min(stepIndex, notes.length - 1)];
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }

    /** Extra joyful xylophone sparkle if child taps keys during celebration */
    playSparkleTap() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    /** Gentle carriage zip when advancing to a fresh black & white sheet */
    playPaperFeed() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        const st = t + i * 0.032;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320 + i * 85, st);
        gain.gain.setValueAtTime(0.08, st);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.026);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(st);
        osc.stop(st + 0.03);
      }
    }

    /** Antique brass counter service bell ("Ting!") */
    playShopBell() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;

      // Crisp metallic plunger strike transient
      const striker = this.ctx.createOscillator();
      const strikerGain = this.ctx.createGain();
      striker.type = 'triangle';
      striker.frequency.setValueAtTime(2400, t);
      striker.frequency.exponentialRampToValueAtTime(920, t + 0.025);
      strikerGain.gain.setValueAtTime(0.14, t);
      strikerGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      striker.connect(strikerGain);
      strikerGain.connect(this.ctx.destination);
      striker.start(t);
      striker.stop(t + 0.035);

      const partials = [
        { freq: 1568, amp: 0.24, decay: 1.15 },
        { freq: 3136, amp: 0.12, decay: 0.78 },
        { freq: 4725, amp: 0.07, decay: 0.48 },
        { freq: 6210, amp: 0.035, decay: 0.28 }
      ];
      partials.forEach(({ freq, amp, decay }) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(amp, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + decay);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.02);
      });
    }

    /** Triumphant Alphabet Champion fanfare on completing A -> Z */
    playAlphabetFanfare() {
      if (!this.soundEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const melody = [
        { freq: NOTE_HZ.C5, dt: 0, dur: 0.14 },
        { freq: NOTE_HZ.E5, dt: 0.11, dur: 0.14 },
        { freq: NOTE_HZ.G5, dt: 0.22, dur: 0.14 },
        { freq: NOTE_HZ.C6, dt: 0.34, dur: 0.18 },
        { freq: NOTE_HZ.G5, dt: 0.5, dur: 0.14 },
        { freq: NOTE_HZ.C6, dt: 0.64, dur: 0.45 }
      ];

      melody.forEach(({ freq, dt, dur }) => {
        const st = t + dt;
        const osc = this.ctx.createOscillator();
        const chime = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        chime.type = 'sine';
        osc.frequency.setValueAtTime(freq, st);
        chime.frequency.setValueAtTime(freq * 2, st);
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.linearRampToValueAtTime(0.2, st + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, st + dur);
        osc.connect(gain);
        chime.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(st);
        chime.start(st);
        osc.stop(st + dur + 0.02);
        chime.stop(st + dur + 0.02);
      });

      // Warm final major chord ringing 0.85s
      const chordStart = t + 0.64;
      [NOTE_HZ.C5, NOTE_HZ.E5, NOTE_HZ.G5, NOTE_HZ.C6].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, chordStart);
        gain.gain.setValueAtTime(0.001, chordStart);
        gain.gain.linearRampToValueAtTime(0.11, chordStart + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, chordStart + 0.85);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(chordStart);
        osc.stop(chordStart + 0.88);
      });
    }

    /** Create dedicated master bus for background thinking music (lowpass filter reserved for synth fallback) */
    _ensureMusicBus() {
      if (!this.ctx || this.musicBus) return;
      this.musicBus = this.ctx.createGain();
      const initialGain =
        this.soundEnabled && this.musicEnabled ? this._targetMusicGain() : 0.0001;
      this.musicBus.gain.setValueAtTime(initialGain, this.ctx.currentTime);

      if (typeof this.ctx.createBiquadFilter === 'function') {
        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.setValueAtTime(2350, this.ctx.currentTime);
        this.musicFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);
        this.musicFilter.connect(this.musicBus);
      }

      this.musicBus.connect(this.ctx.destination);
    }

    _targetMusicGain() {
      if (!this.soundEnabled || !this.musicEnabled) return 0.0001;
      if (this.isCelebrating) return 0.045;
      if (this.isSpeechDucking) return 0.075;
      return 0.22;
    }

    _updateMusicBusGain() {
      if (!this.ctx || !this.musicBus) return;
      const target = this._targetMusicGain();
      const now = this.ctx.currentTime;
      if (typeof this.musicBus.gain.setTargetAtTime === 'function') {
        this.musicBus.gain.setTargetAtTime(target, now, 0.08);
      } else {
        this.musicBus.gain.setValueAtTime(target, now);
      }
    }

    _syncMusicPlayback() {
      this._updateMusicBusGain();
      if (!this.soundEnabled || !this.musicEnabled) {
        this._stopMusicScheduler();
      } else if (this.ctx && (typeof document === 'undefined' || !document.hidden)) {
        this._startMusicScheduler();
      }
    }

    _canLoadMusicTracks() {
      const isFileProtocol =
        typeof window !== 'undefined' &&
        window.location &&
        window.location.protocol === 'file:';
      return !isFileProtocol && typeof fetch === 'function';
    }

    async _fetchMusicBytes(trackId) {
      const file = MUSIC_TRACKS[trackId] || MUSIC_TRACKS[DEFAULT_MUSIC_TRACK];
      const url = `${AUDIO_ASSET_BASE}${file}`;
      let pending = this._musicRawCache.get(url);
      if (!pending) {
        pending = fetch(url).then((res) => {
          if (!res.ok) throw new Error(`Music fetch failed: ${res.status}`);
          return res.arrayBuffer();
        });
        this._musicRawCache.set(url, pending);
      }
      try {
        return await pending;
      } catch (err) {
        this._musicRawCache.delete(url);
        throw err;
      }
    }

    async _loadMusicBuffer(trackId) {
      const cached = this._musicBufferCache.get(trackId);
      if (cached) return cached;
      const raw = await this._fetchMusicBytes(trackId);
      const decoded = await this.ctx.decodeAudioData(raw.slice(0));
      this._musicBufferCache.set(trackId, decoded);
      return decoded;
    }

    _startMusicScheduler() {
      if (!this.ctx || !this.soundEnabled || !this.musicEnabled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      this._ensureMusicBus();
      this._updateMusicBusGain();

      if (!this._canLoadMusicTracks() || this._useProceduralFallback) {
        this._startProceduralMusicScheduler();
        return;
      }
      if (this._musicSource) return;

      const trackId = this.musicTrack;
      const seq = ++this._musicTrackSeq;

      this._loadMusicBuffer(trackId)
        .then((buffer) => {
          if (
            seq !== this._musicTrackSeq ||
            !this.ctx ||
            !this.soundEnabled ||
            !this.musicEnabled ||
            (typeof document !== 'undefined' && document.hidden)
          ) {
            return;
          }
          if (this._musicSource) return;

          const duration = buffer.duration || 0;
          const savedOffset = this._musicOffsetByTrack.get(trackId) || 0;
          const offset = duration > 0 ? savedOffset % duration : 0;

          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(this.musicBus);
          source.start(0, offset);

          this._musicSource = source;
          this._musicStartedAt = this.ctx.currentTime - offset;
          this._musicBufferDuration = duration;
        })
        .catch((err) => {
          if (seq !== this._musicTrackSeq) return;
          console.warn('[HermesAudio] Music load fallback to synth:', err?.message || err);
          this._useProceduralFallback = true;
          this._startProceduralMusicScheduler();
        });
    }

    _startProceduralMusicScheduler() {
      if (!this.ctx || this._musicTimer) return;
      this._ensureMusicBus();
      this._updateMusicBusGain();

      if (this._nextMusicNoteTime < this.ctx.currentTime) {
        this._nextMusicNoteTime = this.ctx.currentTime + 0.06;
      }

      const tick = () => {
        this._musicTimer = null;
        if (!this.soundEnabled || !this.musicEnabled || !this.ctx) return;
        if (typeof document !== 'undefined' && document.hidden) return;

        // Clamp if audio clock jumped forward while suspended
        if (this._nextMusicNoteTime < this.ctx.currentTime - 0.1) {
          this._nextMusicNoteTime = this.ctx.currentTime + 0.05;
        }

        // Schedule happy thinking music notes 0.30s ahead on Web Audio clock
        while (this._nextMusicNoteTime < this.ctx.currentTime + 0.3) {
          this._scheduleMusicStep(this._musicStep, this._nextMusicNoteTime);
          this._nextMusicNoteTime += MUSIC_STEP_SEC;
          this._musicStep = (this._musicStep + 1) % TOTAL_MUSIC_STEPS;
        }

        this._musicTimer = setTimeout(tick, 125);
      };

      tick();
    }

    _stopMusicScheduler() {
      this._musicTrackSeq += 1;
      if (this._musicSource) {
        const src = this._musicSource;
        this._musicSource = null;
        if (this.ctx && this._musicBufferDuration > 0) {
          const elapsed = Math.max(0, this.ctx.currentTime - this._musicStartedAt);
          this._musicOffsetByTrack.set(
            this.musicTrack,
            elapsed % this._musicBufferDuration
          );
        }
        try {
          src.stop();
        } catch (_) {
          // Source may already be stopped
        }
        try {
          src.disconnect();
        } catch (_) {
          // Ignore disconnect errors
        }
      }
      if (this._musicTimer) {
        clearTimeout(this._musicTimer);
        this._musicTimer = null;
      }
    }

    /** Synthesize one eighth-note step of the cheerful marimba + pizzicato bass loop */
    _scheduleMusicStep(step, st) {
      if (!this.ctx || !this.musicBus) return;
      const dest = this.musicFilter || this.musicBus;

      const barIndex = Math.floor(step / 8) % THINKING_BARS.length;
      const beatStep = step % 8;
      const bar = THINKING_BARS[barIndex];

      // 1. Bouncy Pizzicato Bass on beats 1 and 3 (beatStep 0 and 4)
      if (beatStep === 0 || beatStep === 4) {
        const bassNote = bar.bass[beatStep === 0 ? 0 : 1];
        const bassHz = NOTE_HZ[bassNote];
        if (bassHz) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(bassHz, st);
          gain.gain.setValueAtTime(0.0008, st);
          gain.gain.linearRampToValueAtTime(0.19, st + 0.016);
          gain.gain.exponentialRampToValueAtTime(0.0008, st + 0.34);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(st);
          osc.stop(st + 0.36);
        }
      }

      // 2. Light Sunny Off-Beat Chord Pluck on beats 2 and 4 (beatStep 2 and 6)
      if (beatStep === 2 || beatStep === 6) {
        bar.chord.forEach((chordNote) => {
          const hz = NOTE_HZ[chordNote];
          if (!hz) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(hz, st);
          gain.gain.setValueAtTime(0.0008, st);
          gain.gain.linearRampToValueAtTime(0.055, st + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0008, st + 0.14);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(st);
          osc.stop(st + 0.16);
        });
      }

      // 3. Cheerful Toy Marimba / Celesta Lead Melody
      const melNote = bar.melody[beatStep];
      const melHz = melNote ? NOTE_HZ[melNote] : 0;
      if (melHz) {
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const overGain = this.ctx.createGain();

        osc.type = 'triangle';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(melHz, st);
        overtone.frequency.setValueAtTime(melHz * 2, st);

        gain.gain.setValueAtTime(0.0008, st);
        gain.gain.linearRampToValueAtTime(0.16, st + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, st + 0.25);

        overGain.gain.setValueAtTime(0.0008, st);
        overGain.gain.linearRampToValueAtTime(0.036, st + 0.008);
        overGain.gain.exponentialRampToValueAtTime(0.0008, st + 0.13);

        osc.connect(gain);
        overtone.connect(overGain);
        gain.connect(dest);
        overGain.connect(dest);

        osc.start(st);
        overtone.start(st);
        osc.stop(st + 0.27);
        overtone.stop(st + 0.15);
      }
    }
  }

  window.hermesAudio = new HermesAudio();
})();
