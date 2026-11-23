/**
 * Packaged Local Neural Text-to-Speech Engine (VoiPi / KittenTTS + ONNX Runtime Web + Phonemizer.js)
 * Runs 100% client-side across desktop and mobile browsers so Hermes always has the exact same voice.
 *
 * Credits & Licenses (see THIRD_PARTY_NOTICES.md):
 * - VoiPi (MIT License, Pooya Parsa) - KittenTTS pipeline & text processing
 * - KittenTTS & kitten-tts-nano-0.8-int8 (Apache-2.0, KittenML)
 * - ONNX Runtime Web (MIT License, Microsoft Corporation)
 * - Phonemizer.js (Apache-2.0, Xenova) & eSpeak NG (GPL-3.0)
 */
(function () {
  const ASSET_BASE = new URL(
    'vendor/voipi-kitten-tts/',
    (typeof document !== 'undefined' && document.baseURI) ||
      (typeof window !== 'undefined' && window.location && window.location.href) ||
      'http://localhost/'
  ).href;

  const SAMPLE_RATE = 24000;
  const MAX_CHUNK_CHARS = 400;
  const AUDIO_EDGE_THRESHOLD = 7e-4;
  const AUDIO_START_PAD = 240;
  const AUDIO_END_PAD = 480;
  const AUDIO_END_SILENCE_PAD = 720;
  const VOICE_EMBED_ROWS = 400;
  const VOICE_EMBED_DIM = 256;
  const MAX_PCM_CACHE_ENTRIES = 64;

  // Exact KittenTTS / VoiPi symbol table
  const PAD = '$';
  const PUNCTUATION = ';:,.!?\xa1\xbf\u2014\u2026"\xab\xbb"" ';
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const LETTERS_IPA =
    '\u0251\u0250\u0252\xe6\u0253\u0299\u03b2\u0254\u0255\xe7\u0257\u0256\xf0\u02a4\u0259\u0258\u025a\u025b\u025c\u025d\u025e\u025f\u0284\u0261\u0260\u0262\u029b\u0266\u0267\u0127\u0265\u029c\u0268\u026a\u029d\u026d\u026c\u026b\u026e\u029f\u0271\u026f\u0270\u014b\u0273\u0272\u0274\xf8\u0275\u0278\u03b8\u0153\u0276\u0298\u0279\u027a\u027e\u027b\u0280\u0281\u027d\u0282\u0283\u0288\u02a7\u0289\u028a\u028b\u2c71\u028c\u0263\u0264\u028d\u03c7\u028e\u028f\u0291\u0290\u0292\u0294\u02a1\u0295\u02a2\u01c0\u01c1\u01c2\u01c3\u02c8\u02cc\u02d0\u02d1\u02bc\u02b4\u02b0\u02b1\u02b2\u02b7\u02e0\u02e4\u02de\u2193\u2191\u2192\u2197\u2198\'\u0329\'\u1d7b';
  const SYMBOLS = [PAD, ...PUNCTUATION, ...LETTERS, ...LETTERS_IPA];
  const SYMBOL_TO_ID = new Map(SYMBOLS.map((symbol, index) => [symbol, index]));

  // Pre-rendered MP3 clips for zero-latency startup prompts and single-letter echoes
  const STATIC_CLIPS = new Map([
    [
      'Well hello there, young scholar! I am Hermes the wise old typewriter. Pray tell, what is your name?',
      'clips/intro.mp3'
    ],
    ['What is your name?', 'clips/ask-name.mp3'],
    ['Please type your name.', 'clips/type-name.mp3']
  ]);
  for (let code = 97; code <= 122; code++) {
    const letter = String.fromCharCode(code);
    STATIC_CLIPS.set(letter, `clips/echo-${letter}.mp3`);
  }
  STATIC_CLIPS.set('ay', 'clips/echo-a.mp3');
  STATIC_CLIPS.set('eigh', 'clips/echo-a.mp3');

  function ensurePunctuation(text) {
    const trimmed = text.trim();
    if (!trimmed) return trimmed;
    return /[.!?,;:]$/.test(trimmed) ? trimmed : `${trimmed},`;
  }

  function splitText(text) {
    const sentences = String(text).split(/[.!?]+/);
    const chunks = [];
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;
      if (trimmed.length <= MAX_CHUNK_CHARS) {
        chunks.push(ensurePunctuation(trimmed));
        continue;
      }
      const words = trimmed.split(/\s+/);
      let current = '';
      for (const word of words) {
        const next = current ? `${current} ${word}` : word;
        if (next.length <= MAX_CHUNK_CHARS) {
          current = next;
        } else {
          if (current) chunks.push(ensurePunctuation(current));
          current = word;
        }
      }
      if (current) chunks.push(ensurePunctuation(current));
    }
    const fallback = ensurePunctuation(String(text).trim());
    return chunks.length ? chunks : fallback ? [fallback] : [];
  }

  function normalizeForPhonemizer(text) {
    // app.js maps standalone 'A' -> 'ay' for OS speechSynthesis, which eSpeak reads as /aɪ/.
    // Map standalone 'ay' -> 'eigh' (/eɪ/) and isolated 'a is for' -> 'eigh is for' for eSpeak NG.
    return String(text)
      .replace(/\bay\b/gi, 'eigh')
      .replace(/\b([Aa])\s+(is\s+for)\b/g, 'eigh $2')
      .replace(/\bi\b/g, 'I');
  }

  function tokenizePhonemes(text) {
    const regex = /[\p{L}\p{M}\p{N}_]+|[^\p{L}\p{M}\p{N}_\s]/gu;
    return (String(text).match(regex) ?? []).join(' ');
  }

  function cleanText(text) {
    const ids = [0];
    for (const char of text) {
      const id = SYMBOL_TO_ID.get(char);
      if (id != null) ids.push(id);
    }
    ids.push(10, 0);
    return ids;
  }

  function trimAudioEdges(audio) {
    let start = -1;
    let end = -1;
    for (let i = 0; i < audio.length; i++) {
      const value = Math.abs(audio[i]);
      if (start === -1 && value > AUDIO_EDGE_THRESHOLD) start = i;
      if (value > AUDIO_EDGE_THRESHOLD) end = i;
    }
    if (start === -1 || end === -1) return audio;
    const from = Math.max(0, start - AUDIO_START_PAD);
    const to = Math.min(audio.length, end + AUDIO_END_PAD + 1);
    const trimmed = audio.slice(from, to);
    const padded = new Float32Array(trimmed.length + AUDIO_END_SILENCE_PAD);
    padded.set(trimmed);
    return padded;
  }

  function concatFloat32(chunks) {
    const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const out = new Float32Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  function normalizeQuietSpeech(samples) {
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }
    if (peak > 0.001 && peak < 0.32) {
      const gain = Math.min(10, 0.45 / peak);
      for (let i = 0; i < samples.length; i++) {
        samples[i] *= gain;
      }
    }
    return samples;
  }

  class HermesVoipiTTS {
    constructor() {
      this.sampleRate = SAMPLE_RATE;
      this.assetBase = ASSET_BASE;
      this._statePromise = null;
      this._inferQueue = Promise.resolve();
      this._pcmCache = new Map();
      this._inFlight = new Map();
    }

    isSupported() {
      return (
        typeof WebAssembly === 'object' &&
        typeof fetch === 'function' &&
        typeof Float32Array === 'function' &&
        typeof BigInt64Array === 'function'
      );
    }

    getClipUrl(text) {
      const raw = String(text || '').trim();
      if (!raw) return null;
      const direct = STATIC_CLIPS.get(raw);
      if (direct) return this.assetBase + direct;
      if (raw.length === 1 && /^[a-zA-Z]$/.test(raw)) {
        return `${this.assetBase}clips/echo-${raw.toLowerCase()}.mp3`;
      }
      const lower = raw.toLowerCase();
      if (lower === 'ay' || lower === 'eigh') {
        return `${this.assetBase}clips/echo-a.mp3`;
      }
      return null;
    }

    async ensureReady() {
      if (!this.isSupported()) {
        throw new Error('WebAssembly / fetch unavailable for packaged TTS');
      }
      if (!this._statePromise) {
        this._statePromise = this._loadEngine().catch((err) => {
          this._statePromise = null;
          throw err;
        });
      }
      return this._statePromise;
    }

    warmup() {
      if (!this.isSupported()) return;
      this.ensureReady().catch(() => {});
    }

    async _loadEngine() {
      const [ort, phonemizerMod, configRes, modelRes, voiceRes] = await Promise.all([
        import(`${this.assetBase}ort.wasm.bundle.min.mjs`),
        import(`${this.assetBase}phonemizer.mjs`),
        fetch(`${this.assetBase}config.json`),
        fetch(`${this.assetBase}kitten_tts_nano_v0_8.onnx`),
        fetch(`${this.assetBase}voice-leo.bin`)
      ]);

      if (!configRes.ok || !modelRes.ok || !voiceRes.ok) {
        throw new Error('Failed to fetch packaged KittenTTS assets');
      }

      const [config, modelBuf, voiceBuf] = await Promise.all([
        configRes.json(),
        modelRes.arrayBuffer(),
        voiceRes.arrayBuffer()
      ]);

      // GitHub Pages has no COOP/COEP headers, so force single-threaded WASM execution
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmPaths = this.assetBase;

      const modelBytes = new Uint8Array(modelBuf);
      const session = await ort.InferenceSession.create(modelBytes, {
        executionProviders: ['wasm']
      });

      const voiceData = new Float32Array(voiceBuf);
      const voiceId = config.voice_aliases?.Leo || 'expr-voice-5-m';
      const speedPrior = config.speed_priors?.[voiceId] ?? 0.8;

      return {
        ort,
        phonemize: phonemizerMod.phonemize,
        session,
        voiceData,
        speedPrior,
        sampleRate: config.sample_rate || SAMPLE_RATE
      };
    }

    _cacheSet(key, samples) {
      if (this._pcmCache.has(key)) {
        this._pcmCache.delete(key);
      } else if (this._pcmCache.size >= MAX_PCM_CACHE_ENTRIES) {
        const oldest = this._pcmCache.keys().next().value;
        if (oldest !== undefined) this._pcmCache.delete(oldest);
      }
      this._pcmCache.set(key, samples);
    }

    preload(text, { speed = 1 } = {}) {
      if (!this.isSupported()) return;
      const trimmed = String(text || '').trim();
      if (!trimmed || this.getClipUrl(trimmed)) return;
      this.synthesize(trimmed, { speed }).catch(() => {});
    }

    async synthesize(text, { speed = 1 } = {}) {
      const normalizedKey = `${String(text || '').trim()}@@${speed}`;
      const cached = this._pcmCache.get(normalizedKey);
      if (cached) return cached;

      const existing = this._inFlight.get(normalizedKey);
      if (existing) return existing;

      const task = this._runSynthesize(String(text || ''), speed)
        .then((samples) => {
          this._cacheSet(normalizedKey, samples);
          return samples;
        })
        .finally(() => {
          this._inFlight.delete(normalizedKey);
        });

      this._inFlight.set(normalizedKey, task);
      return task;
    }

    async _runSynthesize(text, speed) {
      const engine = await this.ensureReady();
      this.sampleRate = engine.sampleRate;

      const chunks = splitText(normalizeForPhonemizer(text));
      if (!chunks.length) return new Float32Array(0);

      const audioChunks = [];
      for (const chunk of chunks) {
        const [ipa] = await engine.phonemize(chunk, 'en-us');
        const phonemes = tokenizePhonemes(ipa || '');
        const inputIds = cleanText(phonemes);
        const refId = Math.min(chunk.length, VOICE_EMBED_ROWS - 1);
        const style = engine.voiceData.slice(
          refId * VOICE_EMBED_DIM,
          (refId + 1) * VOICE_EMBED_DIM
        );
        const effectiveSpeed = speed * engine.speedPrior;

        // Serialize ONNX session.run calls for single-threaded WASM safety
        const result = await (this._inferQueue = this._inferQueue
          .catch(() => {})
          .then(async () => {
            const inputTensor = new engine.ort.Tensor(
              'int64',
              BigInt64Array.from(inputIds, (v) => BigInt(v)),
              [1, inputIds.length]
            );
            const styleTensor = new engine.ort.Tensor('float32', style, [1, VOICE_EMBED_DIM]);
            const speedTensor = new engine.ort.Tensor(
              'float32',
              new Float32Array([effectiveSpeed]),
              [1]
            );

            const outputs = await engine.session.run({
              input_ids: inputTensor,
              style: styleTensor,
              speed: speedTensor
            });
            const first = outputs.waveform ?? Object.values(outputs)[0];
            if (!first) {
              throw new Error('KittenTTS inference returned no outputs');
            }
            const raw =
              first.data instanceof Float32Array
                ? first.data
                : new Float32Array(first.data);
            return trimAudioEdges(raw);
          }));

        audioChunks.push(result);
      }

      return normalizeQuietSpeech(concatFloat32(audioChunks));
    }
  }

  window.hermesVoipiTTS = new HermesVoipiTTS();
})();
