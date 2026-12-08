/**
 * Packaged Local Neural Text-to-Speech Engine (Piper VITS ONNX + ONNX Runtime Web + Phonemizer.js)
 * Voice: en_GB-northern_english_male-medium (Single-speaker British English, 22.05 kHz)
 * Runs 100% client-side across desktop and mobile browsers so Hermes always has the exact same voice.
 *
 * Credits & Licenses (see THIRD_PARTY_NOTICES.md):
 * - Piper TTS & piper-voices (MIT License / OpenSLR 83 CC-BY-SA 4.0)
 * - ONNX Runtime Web (MIT License, Microsoft Corporation)
 * - Phonemizer.js (Apache-2.0, Xenova) & eSpeak NG (GPL-3.0)
 */
(function () {
  const ASSET_BASE = new URL(
    'vendor/piper-tts/',
    (typeof document !== 'undefined' && document.baseURI) ||
      (typeof window !== 'undefined' && window.location && window.location.href) ||
      'http://localhost/'
  ).href;

  const MODEL_FILE = 'en_GB-northern_english_male-medium.onnx';
  const CONFIG_FILE = 'en_GB-northern_english_male-medium.onnx.json';
  const DEFAULT_SAMPLE_RATE = 22050;
  const DEFAULT_ESPEAK_VOICE = 'en-gb-x-rp';
  const DEFAULT_NOISE_SCALE = 0.6;
  const DEFAULT_NOISE_W = 0.72;
  const SHORT_NOISE_SCALE = 0.45;
  const SHORT_NOISE_W = 0.55;
  const SENTENCE_GAP_SEC = 0.16;
  const TARGET_RMS = 0.16;
  const MAX_PEAK = 0.88;
  const MAX_GAIN = 4.0;
  const MAX_PCM_CACHE_ENTRIES = 96;
  const CACHE_NAME = 'hermes-piper-v1';

  function normalizeClipKey(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  // Pre-rendered MP3 clips generated from the exact same Piper Northern English Male model & pipeline
  const STATIC_CLIPS = new Map([
    [
      normalizeClipKey(
        'Well hello there! Welcome to my little antique shop! I am Hermes, the curious old typewriter on the counter. What is your name?'
      ),
      'clips/intro.mp3'
    ],
    [normalizeClipKey('What is your name?'), 'clips/ask-name.mp3'],
    [normalizeClipKey('Please type your name.'), 'clips/type-name.mp3']
  ]);

  // Single-letter echoes (a-z)
  for (let code = 97; code <= 122; code++) {
    const letter = String.fromCharCode(code);
    STATIC_CLIPS.set(letter, `clips/echo-${letter}.mp3`);
  }
  STATIC_CLIPS.set('ay', 'clips/echo-a.mp3');
  STATIC_CLIPS.set('eigh', 'clips/echo-a.mp3');

  // Letter solved celebrations ("A is for Apple!" ... "Z is for Zebra!")
  const LETTER_WORDS = [
    ['a', 'Apple'],
    ['b', 'Baby'],
    ['c', 'Cat'],
    ['d', 'Dog'],
    ['e', 'Elephant'],
    ['f', 'Food'],
    ['g', 'Giraffe'],
    ['h', 'Hippo'],
    ['i', 'Ice Cream'],
    ['j', 'Jellyfish'],
    ['k', 'Kangaroo'],
    ['l', 'Lion'],
    ['m', 'Monkey'],
    ['n', 'Nest'],
    ['o', 'Octopus'],
    ['p', 'Penguin'],
    ['q', 'Queen'],
    ['r', 'Rocket'],
    ['s', 'Sun'],
    ['t', 'Train'],
    ['u', 'Unicorn'],
    ['v', 'Volcano'],
    ['w', 'Whale'],
    ['x', 'Xylophone'],
    ['y', 'Yo-Yo'],
    ['z', 'Zebra']
  ];
  for (const [letter, word] of LETTER_WORDS) {
    const clip = `clips/letter-${letter}.mp3`;
    STATIC_CLIPS.set(normalizeClipKey(`${letter} is for ${word}!`), clip);
    if (letter === 'a') {
      STATIC_CLIPS.set(normalizeClipKey(`ay is for ${word}!`), clip);
      STATIC_CLIPS.set(normalizeClipKey(`eigh is for ${word}!`), clip);
    }
  }

  // Woodland number celebrations (0-9)
  const NUMBER_SPOKEN = [
    ['0', '0! Zero Acorns in the Basket!'],
    ['1', '1! One Wise Owl!'],
    ['2', '2! Two Red Foxes!'],
    ['3', '3! Three Spiky Hedgehogs!'],
    ['4', '4! Four Hopping Frogs!'],
    ['5', '5! Five Busy Bees!'],
    ['6', '6! Six Spotted Ladybugs!'],
    ['7', '7! Seven Forest Mushrooms!'],
    ['8', '8! Eight Glowing Fireflies!'],
    ['9', '9! Nine Golden Acorns!']
  ];
  for (const [digit, phrase] of NUMBER_SPOKEN) {
    STATIC_CLIPS.set(normalizeClipKey(phrase), `clips/num-${digit}.mp3`);
  }

  function normalizeTextForPiper(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim()
      // app.js maps standalone 'A' -> 'ay' for OS TTS, which eSpeak en-gb reads as /aɪ/ ("eye").
      // Map standalone 'ay' -> 'eigh' (/eɪ/) and isolated letter 'a' contexts -> 'eigh'.
      .replace(/\bay\b/gi, 'eigh')
      .replace(/\b([Aa])\s+(is\s+for)\b/g, 'eigh $2')
      .replace(/\b(the\s+letter)\s+a\b/gi, '$1 eigh')
      .replace(/\b(letter\s+is)\s+a\b/gi, '$1 eigh')
      // Natural English stress ("INK-well" rather than "ink-WELL")
      .replace(/\binkwell\b/gi, 'ink well');
  }

  function splitSentences(text) {
    const normalized = normalizeTextForPiper(text);
    if (!normalized) return [];
    const rawMatches = normalized.match(/[^.!?]+[.!?]*/g) || [normalized];
    const sentences = [];
    for (const raw of rawMatches) {
      const trimmed = raw.trim();
      if (!trimmed || /^[.!?,;:]+$/.test(trimmed)) continue;
      sentences.push(/[.!?;:]$/.test(trimmed) ? trimmed : `${trimmed}.`);
    }
    return sentences;
  }

  async function sentenceToPiperIpa(sentence, phonemizeFn, espeakVoice) {
    // Handle standalone single letters (e.g. "r." in "r. Car!" or echoes) cleanly
    const singleMatch = sentence.match(/^([a-zA-Z]|eigh)([.!?])?$/i);
    if (singleMatch) {
      const token = singleMatch[1].toLowerCase();
      const punct = singleMatch[2] || '.';
      if (token === 'r') return { ipa: `ˈɑːɹ${punct}`, isShort: true };
      if (token === 'a' || token === 'eigh') return { ipa: `ˈeɪ${punct}`, isShort: true };
      const clauses = await phonemizeFn(token, espeakVoice);
      const joined = Array.isArray(clauses) ? clauses.join(' ').trim() : String(clauses || '').trim();
      return { ipa: `${joined}${punct}`, isShort: true };
    }

    const parts = sentence.match(/[^,.!?;:]+|[,.!?;:]+/g) || [];
    let ipa = '';
    for (const part of parts) {
      if (/^[,.!?;:]+$/.test(part)) {
        ipa += `${part[0]} `;
      } else {
        const seg = part.trim();
        if (!seg) continue;
        const clauses = await phonemizeFn(seg, espeakVoice);
        if (Array.isArray(clauses) && clauses.length) {
          ipa += clauses.join(', ');
        }
      }
    }
    const cleanIpa = ipa.trim();
    return { ipa: cleanIpa, isShort: cleanIpa.length <= 8 };
  }

  function ipaToPhonemeIds(ipa, idMap, { padStart = false } = {}) {
    const bos = idMap['^'] || [1];
    const pad = idMap['_'] || [0];
    const eos = idMap['$'] || [2];
    const space = idMap[' '] || [3];

    const ids = [...bos, ...pad];
    if (padStart) {
      ids.push(...space, ...pad);
    }
    for (const ch of ipa.normalize('NFD')) {
      const mapped = idMap[ch];
      if (mapped) {
        ids.push(...mapped, ...pad);
      }
    }
    ids.push(...eos);
    return ids;
  }

  function trimAudioEdges(audio, sampleRate) {
    const thresh = 0.002;
    let start = -1;
    let end = -1;
    for (let i = 0; i < audio.length; i++) {
      if (Math.abs(audio[i]) > thresh) {
        if (start === -1) start = i;
        end = i;
      }
    }
    if (start === -1 || end === -1) return audio;
    const startPad = Math.round(sampleRate * 0.015);
    const endPad = Math.round(sampleRate * 0.03);
    const from = Math.max(0, start - startPad);
    const to = Math.min(audio.length, end + endPad + 1);
    return audio.slice(from, to);
  }

  function normalizeLoudness(samples) {
    if (!samples || !samples.length) return samples;
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i];
      sumSq += v * v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
    if (peak < 1e-4) return samples;

    const rms = Math.sqrt(sumSq / samples.length);
    let gain = rms > 1e-4 ? TARGET_RMS / rms : 1;
    if (peak * gain > MAX_PEAK) {
      gain = MAX_PEAK / peak;
    }
    gain = Math.min(gain, MAX_GAIN);

    const out = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      out[i] = Math.max(-0.98, Math.min(0.98, samples[i] * gain));
    }

    // 4ms fade-in/fade-out prevents boundary clicks
    const fade = Math.min(88, Math.floor(out.length / 8));
    for (let i = 0; i < fade; i++) {
      const ramp = i / fade;
      out[i] *= ramp;
      out[out.length - 1 - i] *= ramp;
    }
    return out;
  }

  function concatChunks(chunks, sampleRate) {
    if (!chunks.length) return new Float32Array(0);
    if (chunks.length === 1) return chunks[0];
    const gap = Math.round(sampleRate * SENTENCE_GAP_SEC);
    const total =
      chunks.reduce((sum, chunk) => sum + chunk.length, 0) +
      gap * (chunks.length - 1);
    const out = new Float32Array(total);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
      out.set(chunks[i], offset);
      offset += chunks[i].length;
      if (i < chunks.length - 1) offset += gap;
    }
    return out;
  }

  async function fetchWithRetry(url, attempts = 2) {
    let lastError;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} fetching ${url}`);
        }
        return res;
      } catch (err) {
        lastError = err;
        if (attempt < attempts - 1) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        }
      }
    }
    throw lastError;
  }

  async function fetchCachedAsset(url) {
    if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
      try {
        const cache = await window.caches.open(CACHE_NAME);
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          return hit;
        }
        const fresh = await fetchWithRetry(url, 2);
        cache.put(url, fresh.clone()).catch(() => {});
        return fresh;
      } catch (_) {
        // Fallback smoothly in restricted / private contexts without Cache Storage
      }
    }
    return fetchWithRetry(url, 2);
  }

  class HermesPiperTTS {
    constructor() {
      this.sampleRate = DEFAULT_SAMPLE_RATE;
      this.assetBase = ASSET_BASE;
      this.voiceId = 'en_GB-northern_english_male-medium';
      this.status = 'idle';
      this._statePromise = null;
      this._inferQueue = Promise.resolve();
      this._pcmCache = new Map();
      this._inFlight = new Map();
    }

    _setStatus(status) {
      if (this.status === status) return;
      this.status = status;
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('hermes-tts-status', { detail: { status } }));
      }
    }

    isSupported() {
      const isFileProtocol =
        typeof window !== 'undefined' &&
        window.location &&
        window.location.protocol === 'file:';
      return (
        !isFileProtocol &&
        typeof WebAssembly === 'object' &&
        typeof fetch === 'function' &&
        typeof Float32Array === 'function' &&
        typeof BigInt64Array === 'function'
      );
    }

    getClipUrl(text) {
      const key = normalizeClipKey(text);
      if (!key) return null;
      const direct = STATIC_CLIPS.get(key);
      if (direct) return this.assetBase + direct;
      if (key.length === 1 && /^[a-z]$/.test(key)) {
        return `${this.assetBase}clips/echo-${key}.mp3`;
      }
      return null;
    }

    async ensureReady() {
      if (!this.isSupported()) {
        throw new Error('Packaged Piper TTS requires HTTP(S) and WebAssembly support');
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
      this.ensureReady().catch((err) => {
        console.warn('[HermesTTS] Warmup deferred:', err?.message || err);
      });
    }

    async _loadEngine() {
      this._setStatus('loading');
      try {
        const [ort, phonemizerMod, configRes, modelRes] = await Promise.all([
          import(`${this.assetBase}ort.wasm.bundle.min.mjs`),
          import(`${this.assetBase}phonemizer.mjs`),
          fetchCachedAsset(`${this.assetBase}${CONFIG_FILE}`),
          fetchCachedAsset(`${this.assetBase}${MODEL_FILE}`)
        ]);

        const [config, modelBuf] = await Promise.all([
          configRes.json(),
          modelRes.arrayBuffer()
        ]);

        // Static hosting (GitHub Pages) has no COOP/COEP headers, so force single-threaded WASM
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;
        ort.env.wasm.wasmPaths = this.assetBase;

        const modelBytes = new Uint8Array(modelBuf);
        const session = await ort.InferenceSession.create(modelBytes, {
          executionProviders: ['wasm']
        });

        const sampleRate = config?.audio?.sample_rate || DEFAULT_SAMPLE_RATE;
        this.sampleRate = sampleRate;
        this._setStatus('ready');

        return {
          ort,
          phonemize: phonemizerMod.phonemize,
          session,
          sampleRate,
          espeakVoice: config?.espeak?.voice || DEFAULT_ESPEAK_VOICE,
          idMap: config?.phoneme_id_map || {},
          noiseScale: config?.inference?.noise_scale ?? DEFAULT_NOISE_SCALE,
          lengthScale: config?.inference?.length_scale ?? 1.0,
          noiseW: config?.inference?.noise_w ?? DEFAULT_NOISE_W
        };
      } catch (err) {
        this._setStatus('error');
        throw err;
      }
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

    preload(text, { lengthScale = 1.0 } = {}) {
      if (!this.isSupported()) return;
      const trimmed = String(text || '').trim();
      if (!trimmed || this.getClipUrl(trimmed)) return;
      this.synthesize(trimmed, { lengthScale }).catch(() => {});
    }

    async synthesize(text, { lengthScale = 1.0 } = {}) {
      const clampedScale = Math.max(0.75, Math.min(1.25, Number(lengthScale) || 1.0));
      const normalizedKey = `${normalizeClipKey(text)}@@${clampedScale.toFixed(2)}`;
      const cached = this._pcmCache.get(normalizedKey);
      if (cached) return cached;

      const existing = this._inFlight.get(normalizedKey);
      if (existing) return existing;

      const task = this._runSynthesize(String(text || ''), clampedScale)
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

    async _runSynthesize(text, lengthScale) {
      const engine = await this.ensureReady();
      this.sampleRate = engine.sampleRate;

      const sentences = splitSentences(text);
      if (!sentences.length) return new Float32Array(0);

      const audioChunks = [];
      for (const sentence of sentences) {
        const { ipa, isShort } = await sentenceToPiperIpa(
          sentence,
          engine.phonemize,
          engine.espeakVoice
        );
        if (!ipa) continue;

        const inputIds = ipaToPhonemeIds(ipa, engine.idMap, { padStart: isShort });
        const effectiveLength = (isShort ? 1.05 : engine.lengthScale) * lengthScale;
        const noiseScale = isShort ? SHORT_NOISE_SCALE : DEFAULT_NOISE_SCALE;
        const noiseW = isShort ? SHORT_NOISE_W : DEFAULT_NOISE_W;

        // Serialize ONNX session.run calls for single-threaded WASM safety
        const result = await (this._inferQueue = this._inferQueue
          .catch(() => {})
          .then(async () => {
            const inputTensor = new engine.ort.Tensor(
              'int64',
              BigInt64Array.from(inputIds, (v) => BigInt(v)),
              [1, inputIds.length]
            );
            const lengthTensor = new engine.ort.Tensor(
              'int64',
              BigInt64Array.from([BigInt(inputIds.length)]),
              [1]
            );
            const scalesTensor = new engine.ort.Tensor(
              'float32',
              new Float32Array([noiseScale, effectiveLength, noiseW]),
              [3]
            );

            let outputs;
            try {
              outputs = await engine.session.run({
                input: inputTensor,
                input_lengths: lengthTensor,
                scales: scalesTensor
              });
              const first = outputs.output ?? Object.values(outputs)[0];
              if (!first) {
                throw new Error('Piper ONNX inference returned no outputs');
              }
              const raw =
                first.data instanceof Float32Array
                  ? new Float32Array(first.data)
                  : new Float32Array(first.data);
              return trimAudioEdges(raw, engine.sampleRate);
            } finally {
              inputTensor.dispose?.();
              lengthTensor.dispose?.();
              scalesTensor.dispose?.();
              if (outputs) {
                for (const tensor of Object.values(outputs)) {
                  tensor?.dispose?.();
                }
              }
            }
          }));

        audioChunks.push(result);
      }

      return normalizeLoudness(concatChunks(audioChunks, engine.sampleRate));
    }
  }

  window.hermesPiperTTS = new HermesPiperTTS();
})();
