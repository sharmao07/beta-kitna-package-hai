/**
 * Game audio:
 *  - music + UI sound effects are synthesized with the Web Audio API (zero assets)
 *  - relative voices are pre-rendered Chotu-TTS v0.3 clips in /voices (static MP3s)
 *  - anything not in the manifest (e.g. a live LLM line) falls back to the
 *    browser's built-in speech synthesis, so the game still speaks.
 */
const VOICE_BASE = `${import.meta.env?.BASE_URL || '/'}voices/`;

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.speechGain = null;
    this.muted = false;
    this.ambientTimer = null;
    this.ambientStarted = false;
    this.step = 0;
    this.droneNodes = [];
    this.balconyMode = false;

    // Chotu-TTS voice clips
    this.voiceManifest = null;
    this.voiceManifestPromise = null;
    this.voiceBuffers = new Map(); // "npcId|text" -> Promise<AudioBuffer>
    this.speechSource = null;
    this.speechToken = 0;
    this.prefetchedNpcs = new Set();
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.0;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.master);
    this.speechGain = this.ctx.createGain();
    this.speechGain.gain.value = 1.0;
    this.speechGain.connect(this.master);
  }

  async unlock() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        /* browsers can refuse until the next gesture; harmless */
      }
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
  }

  setBalconyMode(on) {
    this.balconyMode = on;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(on ? 0.075 : 0.14, this.ctx.currentTime, 0.4);
    }
  }

  /* --------------------------- primitives --------------------------- */

  tone({
    freq,
    type = 'sine',
    start = 0,
    dur = 0.25,
    gain = 0.1,
    freqEnd = null,
    filterFreq = null,
    dest = null,
    attack = 0.01,
  }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let lastNode = osc;
    if (filterFreq) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      osc.connect(filter);
      lastNode = filter;
    }
    lastNode.connect(g);
    g.connect(dest || this.sfxGain || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  pluck(freq, gain = 0.08, dur = 1.3, start = 0, dest = null) {
    const target = dest || this.musicGain;
    this.tone({ freq, type: 'triangle', gain, dur: dur * 0.55, start, filterFreq: 1900, dest: target, attack: 0.012 });
    this.tone({ freq: freq * 2, type: 'sine', gain: gain * 0.28, dur: dur * 0.35, start, dest: target, attack: 0.008 });
    this.tone({ freq: freq * 0.5, type: 'sine', gain: gain * 0.35, dur: dur * 0.6, start, filterFreq: 700, dest: target, attack: 0.02 });
  }

  /* ----------------------------- music ------------------------------ */

  startAmbient() {
    this.init();
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(0.0001, now);
    this.musicGain.gain.exponentialRampToValueAtTime(this.balconyMode ? 0.075 : 0.14, now + 1.5);

    // Warm drone (Sa–Pa) with a gentle, breathing filter.
    const droneSpecs = [
      { freq: 73.42, gain: 0.09, type: 'sine' },
      { freq: 110.0, gain: 0.055, type: 'sine' },
      { freq: 146.83, gain: 0.045, type: 'triangle' },
    ];
    for (const spec of droneSpecs) {
      const osc = this.ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = spec.freq;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.4;
      const g = this.ctx.createGain();
      g.gain.value = spec.gain;
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      // slow filter LFO
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07 + Math.random() * 0.04;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(now);
      this.droneNodes.push(osc, lfo);
    }

    const raga = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
    const phrase = [0, 2, 3, 2, 1, 3, 4, 3, 2, 1, 0, 2, 3, 5, 4, 3];
    const rhythm = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
    this.step = 0;
    const tick = () => {
      if (!this.ctx || !this.ambientStarted) return;
      const i = this.step % phrase.length;
      if (rhythm[i]) {
        const semitoneOffset = phrase[i];
        const freq = raga[semitoneOffset % raga.length] * (phrase[i] >= 6 ? 0.5 : 1);
        this.pluck(freq, 0.062 + Math.random() * 0.012, 1.5, 0, this.musicGain);
      }
      if (this.step % 8 === 0) {
        // soft tanpura-like low pluck
        this.pluck(146.83, 0.075, 2.6, 0, this.musicGain);
      }
      if (this.step % 4 === 2) {
        // faint tabla-ish "dha"
        this.tone({ freq: 74, freqEnd: 46, type: 'sine', dur: 0.24, gain: 0.07, start: 0, dest: this.musicGain, attack: 0.012 });
      }
      this.step += 1;
    };
    tick();
    this.ambientTimer = window.setInterval(tick, 720);
  }

  stopAmbient() {
    this.ambientStarted = false;
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
    }
    for (const node of this.droneNodes) {
      try {
        node.stop(this.ctx.currentTime + 0.4);
      } catch {
        /* already stopped */
      }
    }
    this.droneNodes = [];
  }

  duckMusic(on) {
    if (!this.musicGain || !this.ctx) return;
    this.musicGain.gain.setTargetAtTime(on ? 0.07 : this.balconyMode ? 0.075 : 0.14, this.ctx.currentTime, 0.25);
  }

  /* ------------------------------ SFX ------------------------------- */

  click() {
    this.tone({ freq: 540, freqEnd: 700, type: 'sine', dur: 0.065, gain: 0.055 });
  }

  pop() {
    this.tone({ freq: 300, freqEnd: 480, type: 'sine', dur: 0.09, gain: 0.055 });
  }

  good() {
    this.tone({ freq: 587.33, type: 'triangle', dur: 0.24, gain: 0.06 });
    this.tone({ freq: 880, type: 'triangle', dur: 0.36, gain: 0.055, start: 0.09 });
    this.tone({ freq: 1174.66, type: 'sine', dur: 0.42, gain: 0.03, start: 0.17 });
  }

  bad() {
    this.tone({ freq: 196, freqEnd: 110, type: 'sawtooth', dur: 0.3, gain: 0.035, filterFreq: 600 });
    this.tone({ freq: 98, freqEnd: 74, type: 'triangle', dur: 0.36, gain: 0.06 });
  }

  alert() {
    for (let i = 0; i < 3; i += 1) {
      this.tone({ freq: 880, type: 'square', dur: 0.11, gain: 0.022, start: i * 0.17, filterFreq: 1600 });
      this.tone({ freq: 660, type: 'square', dur: 0.11, gain: 0.022, start: i * 0.17 + 0.08, filterFreq: 1600 });
    }
  }

  chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone({ freq, type: 'sine', dur: 1.4 - i * 0.16, gain: 0.055, start: i * 0.13 });
      this.tone({ freq: freq * 2.01, type: 'sine', dur: 0.7, gain: 0.018, start: i * 0.13 });
    });
  }

  bell() {
    // Dinner bell: bright strike + long shimmer partials.
    const partials = [
      [523.25, 0.08, 2.2],
      [783.99, 0.045, 1.7],
      [1046.5, 0.035, 1.4],
      [1318.5, 0.02, 1.0],
    ];
    for (const [freq, gain, dur] of partials) {
      this.tone({ freq, type: 'sine', dur, gain });
    }
    for (const [freq, gain, dur] of partials) {
      this.tone({ freq, type: 'sine', dur: dur * 0.8, gain: gain * 0.55, start: 0.55 });
    }
  }

  ring() {
    // Fake call: two old-school ring bursts.
    for (let burst = 0; burst < 2; burst += 1) {
      const base = burst * 0.95;
      for (let i = 0; i < 8; i += 1) {
        const freq = i % 2 === 0 ? 880 : 1100;
        this.tone({ freq, type: 'sine', dur: 0.07, gain: 0.04, start: base + i * 0.055 });
      }
    }
  }

  breath() {
    // Soft filtered noise swell for the balcony.
    if (!this.ctx) return;
    const duration = 1.6;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * duration, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.7;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.085, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  /* --------------------------- Chotu-TTS ---------------------------- */

  loadVoiceManifest() {
    if (this.voiceManifest) return Promise.resolve(this.voiceManifest);
    if (!this.voiceManifestPromise) {
      this.voiceManifestPromise = fetch(`${VOICE_BASE}manifest.json`)
        .then((res) => {
          if (!res.ok) throw new Error(`voice manifest HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          this.voiceManifest = data?.clips && typeof data.clips === 'object' ? data.clips : {};
          return this.voiceManifest;
        })
        .catch(() => {
          // Static hosting without /voices, flaky network, etc. Browser TTS takes over.
          this.voiceManifest = {};
          this.voiceManifestPromise = null;
          return this.voiceManifest;
        });
    }
    return this.voiceManifestPromise;
  }

  loadVoiceClip(key, info) {
    const cached = this.voiceBuffers.get(key);
    if (cached) return cached;
    this.init();
    if (!this.ctx) return Promise.reject(new Error('Web Audio unavailable'));
    const promise = fetch(`${VOICE_BASE}${info.file}`)
      .then((res) => {
        if (!res.ok) throw new Error(`voice clip HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((data) => this.ctx.decodeAudioData(data))
      .catch((error) => {
        // Let a later attempt retry instead of caching the failure forever.
        this.voiceBuffers.delete(key);
        throw error;
      });
    this.voiceBuffers.set(key, promise);
    return promise;
  }

  /** Warm this relative's scripted clips in the background when conversation starts. */
  prefetchVoice(npcOrId) {
    const id = typeof npcOrId === 'string' ? npcOrId : npcOrId?.id;
    if (!id || this.prefetchedNpcs.has(id) || typeof window === 'undefined') return;
    this.prefetchedNpcs.add(id);
    this.loadVoiceManifest().then((manifest) => {
      this.init();
      if (!this.ctx) return;
      const prefix = `${id}|`;
      let count = 0;
      for (const [key, info] of Object.entries(manifest)) {
        if (!key.startsWith(prefix) || !info?.file) continue;
        this.loadVoiceClip(key, info).catch(() => {});
        count += 1;
        if (count >= 30) break;
      }
    });
  }

  /* ------------------------------ TTS ------------------------------- */

  /**
   * Speak a relative's line. Prefers the pre-rendered Chotu-TTS clip; falls
   * back to browser speech synthesis for live-generated lines or missing clips.
   * Returns the clip duration in seconds when a Chotu clip starts, else null.
   */
  async speak(text, npc, voiceOn = true) {
    if (!voiceOn || typeof window === 'undefined') return null;
    this.stopSpeaking();
    const token = this.speechToken;
    const cleanText = String(text || '');
    const npcId = npc?.id;
    const key = npcId ? `${npcId}|${cleanText}` : '';

    if (key) {
      try {
        const manifest = await this.loadVoiceManifest();
        const info = manifest[key];
        if (info) {
          this.init();
          if (this.ctx && this.ctx.state === 'suspended') {
            try {
              await this.ctx.resume();
            } catch {
              /* browser can keep the context suspended until the next gesture */
            }
          }
          const buffer = await this.loadVoiceClip(key, info);
          if (token !== this.speechToken || !this.ctx || this.muted) return null;
          if (this.ctx.state === 'suspended') {
            try {
              await this.ctx.resume();
            } catch {
              /* fall through and let the browser try anyway */
            }
          }
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.speechGain || this.master || this.ctx.destination);
          this.speechSource = source;
          source.onended = () => {
            if (this.speechSource === source) this.speechSource = null;
          };
          source.start();
          return buffer.duration || info.duration || null;
        }
      } catch {
        /* missing/broken clip: fall back to browser speech below */
      }
    }

    if (token !== this.speechToken) return null;
    this.speakBrowser(cleanText, npc);
    return null;
  }

  speakBrowser(text, npc) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(String(text || '').replace(/…/g, '...'));
      utterance.pitch = npc?.voice?.pitch ?? 1;
      utterance.rate = npc?.voice?.rate ?? 1;
      utterance.volume = 0.95;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const indian = voices.find((v) => /en[-_]IN/i.test(v.lang));
      const english = voices.find((v) => /^en/i.test(v.lang));
      const chosen = indian || english || voices[0];
      if (chosen) utterance.voice = chosen;
      // Pick slightly different voices for variety when the platform exposes several English voices.
      if (!indian && voices.length > 3 && npc?.id) {
        const idx = Math.abs(npc.id.charCodeAt(0) + npc.id.length) % Math.min(5, voices.length);
        if (voices[idx]) utterance.voice = voices[idx];
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      /* TTS is a nice-to-have; never let it break the game */
    }
  }

  stopSpeaking() {
    this.speechToken += 1;
    if (this.speechSource) {
      const source = this.speechSource;
      this.speechSource = null;
      source.onended = null;
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
      try {
        source.disconnect();
      } catch {
        /* already disconnected */
      }
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      /* noop */
    }
  }
}
