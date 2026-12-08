// Procedural Web Audio soundscape for the Japanese Autumn Garden:
// - Gentle breeze (modulated pink noise)
// - Soft pond water & occasional water droplets
// - Peaceful pentatonic koto/felt-piano notes + warm ambient pad
// - Occasional distant birds chirping

class GardenAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isStarted = false;
  private muted = false;
  private noteTimer: number | null = null;
  private birdTimer: number | null = null;
  private waterTimer: number | null = null;
  private padOscs: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;

  // D major pentatonic scale across two peaceful octaves
  private readonly scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];

  public start(): void {
    if (this.isStarted) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.setupWindAndWaterBed();
    this.setupWarmPad();
    this.scheduleNextNote();
    this.scheduleNextBird();
    this.scheduleWaterDroplet();

    this.isStarted = true;
    this.applyMuteState();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.applyMuteState();
  }

  public getMuted(): boolean {
    return this.muted;
  }

  private applyMuteState(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0.0001 : 0.42;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.45);
  }

  private createPinkNoiseBuffer(seconds = 4): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    return buffer;
  }

  private setupWindAndWaterBed(): void {
    if (!this.ctx || !this.masterGain) return;

    const noiseBuffer = this.createPinkNoiseBuffer(5);
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    // Gentle breeze filter
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.2;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.16;

    // Slow LFO for natural wind breathing
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.masterGain);

    // Subtle pond stream layer
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'highpass';
    waterFilter.frequency.value = 1200;

    const waterGain = this.ctx.createGain();
    waterGain.gain.value = 0.035;

    noise.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this.masterGain);

    noise.start();
    this.noiseSource = noise;
    this.padOscs.push(lfo);
  }

  private setupWarmPad(): void {
    if (!this.ctx || !this.masterGain) return;
    const freqs = [146.83, 220.0]; // D3 + A3 warm fifth drone

    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;

      const padFilter = this.ctx!.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 480;

      const gain = this.ctx!.createGain();
      gain.gain.value = idx === 0 ? 0.055 : 0.035;

      osc.connect(padFilter);
      padFilter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start();
      this.padOscs.push(osc);
    });
  }

  private playKotoNote(freq: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    osc.type = 'triangle';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 2.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.25;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 3.5);
    harmonic.stop(now + 3.5);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chirps = Math.random() > 0.45 ? 2 : 3;

    for (let i = 0; i < chirps; i++) {
      const start = now + i * 0.15 + Math.random() * 0.04;
      const baseFreq = 2400 + Math.random() * 1100;

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, start + 0.045);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, start + 0.11);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.026, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  private playWaterDroplet(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const f = 680 + Math.random() * 540;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.065);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private scheduleNextNote(): void {
    const delay = 1400 + Math.random() * 2100;
    this.noteTimer = window.setTimeout(() => {
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
      this.playKotoNote(freq);
      this.scheduleNextNote();
    }, delay);
  }

  private scheduleNextBird(): void {
    const delay = 3600 + Math.random() * 5200;
    this.birdTimer = window.setTimeout(() => {
      this.playBirdChirp();
      this.scheduleNextBird();
    }, delay);
  }

  private scheduleWaterDroplet(): void {
    const delay = 1800 + Math.random() * 3400;
    this.waterTimer = window.setTimeout(() => {
      this.playWaterDroplet();
      this.scheduleWaterDroplet();
    }, delay);
  }

  public dispose(): void {
    if (this.noteTimer) clearTimeout(this.noteTimer);
    if (this.birdTimer) clearTimeout(this.birdTimer);
    if (this.waterTimer) clearTimeout(this.waterTimer);
    this.padOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    try {
      this.noiseSource?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
    }
    this.isStarted = false;
  }
}

export const gardenAudio = new GardenAudioEngine();
