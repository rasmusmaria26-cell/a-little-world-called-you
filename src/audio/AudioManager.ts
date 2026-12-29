import { loadAudioConfig, sanitizeAudioConfig, saveAudioConfig } from '../shared/saveSystem.ts';
import type { AmbienceKey, AudioConfig, BgmTrackKey, SfxKey } from '../shared/types.ts';

export interface AudioStatus {
  unlocked: boolean;
  muted: boolean;
  volume: number;
  ambienceVolume: number;
  currentTrack: BgmTrackKey | null;
}

const FALLBACK_BGM_MELODIES: Record<
  BgmTrackKey,
  { notes: number[]; stepMs: number; wave: OscillatorType; gain: number }
> = {
  // Warm music-box pentatonic (C major / warm cozy)
  bgm_bedroom: {
    notes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0],
    stepMs: 650,
    wave: 'triangle',
    gain: 0.08,
  },
  // Light pastoral meadow breeze
  bgm_meadow: {
    notes: [329.63, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0],
    stepMs: 580,
    wave: 'sine',
    gain: 0.075,
  },
  // Gentle moonlight lake shimmer
  bgm_lake: {
    notes: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 293.66, 246.94],
    stepMs: 780,
    wave: 'sine',
    gain: 0.07,
  },
  // Romantic cherry blossom chime
  bgm_garden: {
    notes: [293.66, 369.99, 440.0, 587.33, 523.25, 440.0, 392.0, 329.63],
    stepMs: 620,
    wave: 'triangle',
    gain: 0.08,
  },
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private loadingPromises = new Map<string, Promise<boolean>>();

  private activeBgmSource: AudioBufferSourceNode | null = null;
  private activeAmbSource: AudioBufferSourceNode | null = null;
  private activeAmbKey: AmbienceKey | null = null;
  private pendingAmbKey: AmbienceKey | null = null;
  private birdChirpTimerId: ReturnType<typeof setInterval> | null = null;
  private fallbackTimerId: ReturnType<typeof setInterval> | null = null;
  private fallbackNoteIndex = 0;
  private activeFallbackOscs = new Set<OscillatorNode>();

  private isUnlocked = false;
  private currentTrack: BgmTrackKey | null = null;
  private pendingTrack: BgmTrackKey | null = null;
  private config: AudioConfig;

  constructor(initialConfig?: AudioConfig) {
    this.config = sanitizeAudioConfig(initialConfig ?? loadAudioConfig());
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const bgm = ctx.createGain();
      const amb = ctx.createGain();
      const sfx = ctx.createGain();

      bgm.gain.value = 0.55;
      amb.gain.value = this.config.ambienceVolume ?? 0.45;
      sfx.gain.value = 0.85;

      bgm.connect(master);
      amb.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.bgmGain = bgm;
      this.ambGain = amb;
      this.sfxGain = sfx;

      this.applyMasterGain();
      return ctx;
    } catch {
      return null;
    }
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const effective = this.config.muted ? 0 : this.config.volume;
    try {
      this.masterGain.gain.setValueAtTime(effective, this.ctx.currentTime);
    } catch {
      this.masterGain.gain.value = effective;
    }
  }

  /**
   * Must ONLY be called inside a user gesture handler (`pointerdown`, `keydown`, `touchstart`, or button click).
   */
  unlock(): void {
    const ctx = this.ensureContext();
    this.isUnlocked = true;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore browser autoplay policy errors safely in headless or restricted contexts.
      });
    }
    this.applyMasterGain();

    if (this.pendingTrack && this.pendingTrack !== this.currentTrack) {
      const trackToStart = this.pendingTrack;
      this.pendingTrack = null;
      this.playBgm(trackToStart);
    }
    if (this.pendingAmbKey) {
      const amb = this.pendingAmbKey;
      this.pendingAmbKey = null;
      this.playAmbience(amb);
    }
  }

  async loadAudioBuffer(key: string, url: string): Promise<boolean> {
    if (this.bufferCache.has(key)) {
      return true;
    }
    const existing = this.loadingPromises.get(key);
    if (existing) {
      return existing;
    }

    const task = (async () => {
      try {
        if (typeof fetch !== 'function') return false;
        const response = await fetch(url);
        if (!response.ok) return false;
        const arrayBuffer = await response.arrayBuffer();
        const ctx = this.ensureContext();
        if (!ctx) return false;
        const decoded = await ctx.decodeAudioData(arrayBuffer);
        this.bufferCache.set(key, decoded);
        if (
          key.startsWith('bgm_') &&
          this.isUnlocked &&
          this.currentTrack === key &&
          !this.activeBgmSource &&
          this.fallbackTimerId !== null
        ) {
          this.stopBgm();
          this.playBgm(key as BgmTrackKey);
        }
        if (
          key.startsWith('amb_') &&
          this.isUnlocked &&
          this.activeAmbKey === key &&
          !this.activeAmbSource
        ) {
          this.playAmbience(key as AmbienceKey);
        }
        return true;
      } catch {
        return false;
      } finally {
        this.loadingPromises.delete(key);
      }
    })();

    this.loadingPromises.set(key, task);
    return task;
  }

  hasBuffer(key: string): boolean {
    return this.bufferCache.has(key);
  }

  playBgm(track: BgmTrackKey): void {
    if (!this.isUnlocked) {
      this.pendingTrack = track;
      return;
    }

    if (this.currentTrack === track && (this.activeBgmSource || this.fallbackTimerId !== null)) {
      return;
    }

    this.stopBgm();
    this.currentTrack = track;
    this.pendingTrack = null;

    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) {
      return;
    }

    const buffer = this.bufferCache.get(track);
    if (buffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(this.bgmGain);
        source.start(0);
        this.activeBgmSource = source;
        return;
      } catch {
        this.activeBgmSource = null;
      }
    }

    this.startFallbackBgm(track);
  }

  private startFallbackBgm(track: BgmTrackKey): void {
    const pattern = FALLBACK_BGM_MELODIES[track];
    if (!pattern) return;

    this.fallbackNoteIndex = 0;
    const playStep = () => {
      if (this.currentTrack !== track) return;
      const ctx = this.ctx;
      const bgmGain = this.bgmGain;
      if (!ctx || !bgmGain || ctx.state !== 'running') return;
      if (this.config.muted || this.config.volume <= 0) return;

      const freq = pattern.notes[this.fallbackNoteIndex % pattern.notes.length];
      this.fallbackNoteIndex += 1;

      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();

        osc.type = pattern.wave;
        osc.frequency.setValueAtTime(freq, now);

        const durationSec = Math.max(0.25, (pattern.stepMs / 1000) * 0.85);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(pattern.gain, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(env);
        env.connect(bgmGain);

        this.activeFallbackOscs.add(osc);
        osc.onended = () => {
          this.activeFallbackOscs.delete(osc);
          try {
            osc.disconnect();
            env.disconnect();
          } catch {
            // Ignore cleanup errors.
          }
        };

        osc.start(now);
        osc.stop(now + durationSec + 0.02);
      } catch {
        // Ignore audio scheduling errors safely.
      }
    };

    playStep();
    this.fallbackTimerId = setInterval(playStep, pattern.stepMs);
  }

  stopBgm(): void {
    this.pendingTrack = null;
    this.currentTrack = null;

    if (this.activeBgmSource) {
      try {
        this.activeBgmSource.stop();
        this.activeBgmSource.disconnect();
      } catch {
        // Ignore if already stopped.
      }
      this.activeBgmSource = null;
    }

    if (this.fallbackTimerId !== null) {
      clearInterval(this.fallbackTimerId);
      this.fallbackTimerId = null;
    }

    for (const osc of this.activeFallbackOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeFallbackOscs.clear();
  }

  playSfx(key: SfxKey): void {
    if (!this.isUnlocked) return;
    if (this.config.muted || this.config.volume <= 0) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const buffer = this.bufferCache.get(key);
    if (buffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.sfxGain);
        source.start(0);
        return;
      } catch {
        // Fall through to synthesized tone.
      }
    }

    this.playFallbackSfx(key);
  }

  private playFallbackSfx(key: SfxKey): void {
    const ctx = this.ctx;
    const sfxGain = this.sfxGain;
    if (!ctx || !sfxGain) return;

    const playTone = (
      freq: number,
      delaySec: number,
      durationSec: number,
      wave: OscillatorType,
      peakGain: number
    ) => {
      try {
        const start = ctx.currentTime + delaySec;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, start);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(peakGain, start + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
        osc.connect(env);
        env.connect(sfxGain);
        osc.onended = () => {
          try {
            osc.disconnect();
            env.disconnect();
          } catch {
            // Ignore cleanup errors.
          }
        };
        osc.start(start);
        osc.stop(start + durationSec + 0.02);
      } catch {
        // Ignore scheduling errors.
      }
    };

    switch (key) {
      case 'sfx_letter_collect':
        playTone(523.25, 0, 0.14, 'triangle', 0.18);
        playTone(659.25, 0.08, 0.16, 'triangle', 0.18);
        playTone(783.99, 0.16, 0.25, 'sine', 0.2);
        break;
      case 'sfx_ui_click':
        playTone(660, 0, 0.06, 'sine', 0.12);
        break;
      case 'sfx_gate_locked':
        playTone(220, 0, 0.1, 'triangle', 0.14);
        playTone(196, 0.09, 0.14, 'triangle', 0.12);
        break;
      case 'sfx_area_transition':
        playTone(392.0, 0, 0.12, 'sine', 0.14);
        playTone(523.25, 0.09, 0.18, 'sine', 0.15);
        break;
      case 'sfx_birthday_ending':
        playTone(523.25, 0, 0.18, 'triangle', 0.18);
        playTone(659.25, 0.14, 0.18, 'triangle', 0.18);
        playTone(783.99, 0.28, 0.22, 'triangle', 0.2);
        playTone(1046.5, 0.44, 0.45, 'sine', 0.22);
        break;
      case 'sfx_water_splash':
        this.playWaterSplash();
        break;
      case 'sfx_camera_shutter':
        playTone(880, 0, 0.04, 'square', 0.06);
        playTone(1174.66, 0.055, 0.09, 'triangle', 0.12);
        break;
    }
  }

  private playWaterSplash(): void {
    const ctx = this.ctx;
    const sfxGain = this.sfxGain;
    if (!ctx || !sfxGain) return;
    try {
      const dur = 0.28;
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        const env = Math.sin((i / data.length) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + dur);
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors.
        }
      };
      src.start();
    } catch {
      // Ignore scheduling errors.
    }
  }

  /** Soft surface-aware footstep tap/rustle synced to the player walk cycle. */
  playFootstep(surface: 'wood' | 'grass' | 'stone'): void {
    if (!this.isUnlocked || this.config.muted || this.config.volume <= 0) return;
    const ctx = this.ensureContext();
    const sfxGain = this.sfxGain;
    if (!ctx || !sfxGain) return;

    try {
      const now = ctx.currentTime;
      if (surface === 'wood') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const baseFreq = 135 + Math.random() * 28;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(72, now + 0.045);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.06);
      } else {
        const dur = surface === 'grass' ? 0.065 : 0.04;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = surface === 'grass' ? 'bandpass' : 'highpass';
        filter.frequency.value = surface === 'grass' ? 1400 + Math.random() * 380 : 1900 + Math.random() * 400;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(surface === 'grass' ? 0.032 : 0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        src.start(now);
      }
    } catch {
      // Ignore scheduling errors.
    }
  }

  /** Delicate Undertale/cozy-indie typewriter voice blip with gentle random pitch jitter. */
  playTypeBlip(): void {
    if (!this.isUnlocked || this.config.muted || this.config.volume <= 0) return;
    const ctx = this.ensureContext();
    const sfxGain = this.sfxGain;
    if (!ctx || !sfxGain) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const freq = 560 + Math.random() * 140;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.028);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // Ignore scheduling errors.
    }
  }

  playAmbience(key: AmbienceKey | null): void {
    if (!key) {
      this.stopAmbience();
      return;
    }
    if (!this.isUnlocked) {
      this.pendingAmbKey = key;
      return;
    }
    if (this.activeAmbKey === key && this.activeAmbSource) {
      return;
    }

    this.stopAmbience();
    this.activeAmbKey = key;
    this.pendingAmbKey = null;

    const ctx = this.ensureContext();
    if (!ctx || !this.ambGain) return;

    const buffer = this.bufferCache.get(key);
    if (buffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(this.ambGain);
        source.start(0);
        this.activeAmbSource = source;
      } catch {
        this.activeAmbSource = null;
      }
    }

    // Layer gentle lively birdsong chirps in Meadow & Garden!
    if (key === 'amb_meadow' || key === 'amb_garden') {
      this.startBirdChirps(key === 'amb_meadow' ? 2800 : 5200);
    }
  }

  private startBirdChirps(intervalMs: number): void {
    if (this.birdChirpTimerId !== null) {
      clearInterval(this.birdChirpTimerId);
    }
    this.birdChirpTimerId = setInterval(() => {
      const ctx = this.ctx;
      const amb = this.ambGain;
      if (!ctx || !amb || ctx.state !== 'running') return;
      if (this.config.muted || this.config.volume <= 0) return;
      if ((this.config.ambienceVolume ?? 0.45) <= 0.01) return;
      if (Math.random() > 0.68) return;

      const chirpCount = Math.random() > 0.5 ? 2 : 1;
      for (let i = 0; i < chirpCount; i += 1) {
        const t = ctx.currentTime + i * 0.14;
        const baseFreq = 2100 + Math.random() * 900;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.11);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.045, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        osc.connect(env);
        env.connect(amb);
        osc.start(t);
        osc.stop(t + 0.14);
      }
    }, intervalMs);
  }

  stopAmbience(): void {
    this.activeAmbKey = null;
    this.pendingAmbKey = null;
    if (this.activeAmbSource) {
      try {
        this.activeAmbSource.stop();
        this.activeAmbSource.disconnect();
      } catch {
        // Ignore if already stopped.
      }
      this.activeAmbSource = null;
    }
    if (this.birdChirpTimerId !== null) {
      clearInterval(this.birdChirpTimerId);
      this.birdChirpTimerId = null;
    }
  }

  setAmbienceVolume(ambienceVolume: number): AudioConfig {
    this.config = saveAudioConfig({ ...this.config, ambienceVolume });
    if (this.ctx && this.ambGain) {
      const v = this.config.ambienceVolume ?? 0.45;
      try {
        this.ambGain.gain.setValueAtTime(v, this.ctx.currentTime);
      } catch {
        this.ambGain.gain.value = v;
      }
    }
    return { ...this.config };
  }

  setMuted(muted: boolean): AudioConfig {
    this.config = saveAudioConfig({ ...this.config, muted: Boolean(muted) });
    this.applyMasterGain();
    return { ...this.config };
  }

  setVolume(volume: number): AudioConfig {
    this.config = saveAudioConfig({ ...this.config, volume });
    this.applyMasterGain();
    return { ...this.config };
  }

  applyConfig(config: AudioConfig, persist = true): AudioConfig {
    this.config = persist
      ? saveAudioConfig(config)
      : sanitizeAudioConfig(config, this.config);
    this.applyMasterGain();
    if (this.ctx && this.ambGain) {
      this.ambGain.gain.value = this.config.ambienceVolume ?? 0.45;
    }
    return { ...this.config };
  }

  getConfig(): AudioConfig {
    return { ...this.config };
  }

  getStatus(): AudioStatus {
    return {
      unlocked: this.isUnlocked,
      muted: this.config.muted,
      volume: this.config.volume,
      ambienceVolume: this.config.ambienceVolume ?? 0.45,
      currentTrack: this.currentTrack,
    };
  }

  dispose(): void {
    this.stopBgm();
    this.stopAmbience();
    if (this.ctx) {
      this.ctx.close().catch(() => {
        // Ignore close errors.
      });
      this.ctx = null;
    }
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.bufferCache.clear();
  }
}

export const audioManager = new AudioManager();
