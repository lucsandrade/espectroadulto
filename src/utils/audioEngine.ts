import type {SoundPreset} from '../types';

type Listener = (state: AudioEngineState) => void;

export interface AudioEngineState {
  preset: SoundPreset;
  volume: number; // 0 to 1
  timerMinutes: number | null;
  remainingSeconds: number | null;
}

class SensoryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private listeners = new Set<Listener>();
  private timerInterval: number | null = null;

  private state: AudioEngineState = {
    preset: 'none',
    volume: 0.35,
    timerMinutes: null,
    remainingSeconds: null,
  };

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({...this.state});
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioEngineState {
    return {...this.state};
  }

  private emit(): void {
    const snapshot = {...this.state};
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const durationSeconds = 8;
    const sampleRate = ctx.sampleRate;
    const frameCount = sampleRate * durationSeconds;
    const buffer = ctx.createBuffer(2, frameCount, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      }
      // Smooth crossfade loop seam to prevent any click on loop boundary
      const fadeSamples = Math.floor(sampleRate * 0.15);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const endIdx = frameCount - fadeSamples + i;
        data[i] = data[i] * t + data[endIdx] * (1 - t);
      }
    }
    return buffer;
  }

  private createSoftRainBuffer(ctx: AudioContext): AudioBuffer {
    const durationSeconds = 10;
    const sampleRate = ctx.sampleRate;
    const frameCount = sampleRate * durationSeconds;
    const buffer = ctx.createBuffer(2, frameCount, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      // Paul Kellet pink-noise approximation for warm rain texture
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
        // Subtle gentle raindrop texture without harsh spikes
        const droplet = Math.random() > 0.9994 ? (Math.random() * 2 - 1) * 0.18 : 0;
        data[i] = Math.max(-0.9, Math.min(0.9, pink + droplet));
      }
      const fadeSamples = Math.floor(sampleRate * 0.2);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const endIdx = frameCount - fadeSamples + i;
        data[i] = data[i] * t + data[endIdx] * (1 - t);
      }
    }
    return buffer;
  }

  private clearTimer(): void {
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private stopNodes(immediate = false): void {
    const oldSource = this.sourceNode;
    const oldGain = this.masterGain;
    const oldLfo = this.lfoNode;

    this.sourceNode = null;
    this.masterGain = null;
    this.lfoNode = null;

    if (!oldSource || !oldGain || !this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      if (immediate) {
        oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        window.setTimeout(() => {
          try {
            oldSource.stop();
            oldLfo?.stop();
            oldSource.disconnect();
            oldGain.disconnect();
          } catch {
            // Already stopped
          }
        }, 120);
      } else {
        oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.55);
        window.setTimeout(() => {
          try {
            oldSource.stop();
            oldLfo?.stop();
            oldSource.disconnect();
            oldGain.disconnect();
          } catch {
            // Already stopped
          }
        }, 620);
      }
    } catch {
      try {
        oldSource.stop();
        oldLfo?.stop();
      } catch {
        // Ignore
      }
    }
  }

  play(preset: Exclude<SoundPreset, 'none'>): void {
    if (this.state.preset === preset) {
      this.stop();
      return;
    }

    this.stopNodes(true);
    const ctx = this.ensureContext();

    const source = ctx.createBufferSource();
    source.buffer =
      preset === 'brown' ? this.createBrownNoiseBuffer(ctx) : this.createSoftRainBuffer(ctx);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    if (preset === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.6;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 1450;
      filter.Q.value = 0.4;
    }

    const masterGain = ctx.createGain();
    const now = ctx.currentTime;
    masterGain.gain.setValueAtTime(0.0001, now);
    const targetVolume = Math.max(0.001, this.state.volume * (preset === 'brown' ? 0.65 : 0.55));
    masterGain.gain.linearRampToValueAtTime(targetVolume, now + 0.75);

    if (preset === 'rain') {
      // Gentle slow modulation simulating soft breeze in steady rain
      const modGain = ctx.createGain();
      modGain.gain.value = 0.92;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.08;

      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);
      source.connect(filter);
      filter.connect(modGain);
      modGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      lfo.start();
      this.lfoNode = lfo;
    } else {
      source.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);
    }

    source.start();

    this.sourceNode = source;
    this.masterGain = masterGain;
    this.state.preset = preset;

    if (this.state.timerMinutes) {
      this.startCountdown(this.state.timerMinutes);
    }
    this.emit();
  }

  stop(): void {
    this.clearTimer();
    this.stopNodes(false);
    this.state.preset = 'none';
    this.state.remainingSeconds = null;
    this.emit();
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.state.volume = clamped;
    if (this.masterGain && this.ctx && this.state.preset !== 'none') {
      const now = this.ctx.currentTime;
      const scale = this.state.preset === 'brown' ? 0.65 : 0.55;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, clamped * scale), now + 0.15);
    }
    this.emit();
  }

  setTimer(minutes: number | null): void {
    this.state.timerMinutes = minutes;
    this.clearTimer();
    if (minutes && this.state.preset !== 'none') {
      this.startCountdown(minutes);
    } else {
      this.state.remainingSeconds = null;
    }
    this.emit();
  }

  private startCountdown(minutes: number): void {
    this.clearTimer();
    this.state.remainingSeconds = minutes * 60;
    this.timerInterval = window.setInterval(() => {
      if (this.state.remainingSeconds === null) return;
      if (this.state.remainingSeconds <= 1) {
        this.stop();
      } else {
        this.state.remainingSeconds -= 1;
        this.emit();
      }
    }, 1000);
  }
}

export const audioEngine = new SensoryAudioEngine();
