import { WorldId } from '../types/pai';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private currentWorld: WorldId = 'madinah';
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(music: boolean, sfx: boolean) {
    this.musicEnabled = music;
    this.sfxEnabled = sfx;
    if (!music) {
      this.stopMusic();
    } else {
      this.startMusic(this.currentWorld);
    }
  }

  public playTone(
    freq: number,
    duration = 0.14,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.001), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump() {
    this.playTone(280, 0.11, 'triangle', 0.07, 0);
    this.playTone(420, 0.12, 'triangle', 0.05, 0.05);
  }

  public playCoin() {
    this.playTone(784, 0.09, 'sine', 0.08, 0);
    this.playTone(1046.5, 0.18, 'sine', 0.08, 0.07);
  }

  public playBook() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.16, 'triangle', 0.07, i * 0.06);
    });
  }

  public playCorrect() {
    this.playTone(587.33, 0.12, 'triangle', 0.09, 0);
    this.playTone(783.99, 0.14, 'triangle', 0.09, 0.08);
    this.playTone(1174.66, 0.24, 'sine', 0.08, 0.16);
  }

  public playWrong() {
    this.playTone(240, 0.16, 'sawtooth', 0.04, 0);
    this.playTone(190, 0.22, 'sawtooth', 0.04, 0.12);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.08, idx * 0.09);
    });
  }

  public playPortal() {
    [330, 440, 554, 659, 880].forEach((n, idx) => {
      this.playTone(n, 0.18, 'sine', 0.06, idx * 0.07);
    });
  }

  public playChestOpen() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.075, i * 0.055);
    });
  }

  public playBuildPlace() {
    this.playTone(220, 0.09, 'square', 0.045, 0);
    this.playTone(440, 0.12, 'triangle', 0.07, 0.04);
    this.playTone(660, 0.15, 'sine', 0.06, 0.09);
  }

  public playEmote() {
    this.playTone(587.33, 0.09, 'sine', 0.06, 0);
    this.playTone(880, 0.13, 'triangle', 0.06, 0.06);
  }

  public playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', 0.08, i * 0.08);
    });
  }

  public playFootstep(surface: 'grass' | 'sand' | 'water' | 'space' | 'stone') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (surface === 'water') {
      const f = 320 + Math.random() * 180;
      this.playTone(f, 0.09, 'sine', 0.032, 0);
      this.playTone(f * 1.35, 0.07, 'sine', 0.025, 0.04);
      return;
    }
    if (surface === 'space') {
      this.playTone(135 + Math.random() * 25, 0.09, 'sine', 0.035, 0);
      return;
    }

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = surface === 'sand' ? 'bandpass' : 'lowpass';
    filter.frequency.value =
      surface === 'sand' ? 1750 : surface === 'stone' ? 920 : 620;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(surface === 'sand' ? 0.05 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public startMusic(world: WorldId) {
    this.currentWorld = world;
    this.stopMusic();
    if (!this.musicEnabled) return;

    const scales: Record<WorldId, number[]> = {
      madinah: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33],
      hijrah: [261.63, 277.18, 329.63, 349.23, 392.0, 415.3, 493.88, 523.25],
      nusantara: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
      samudra: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88],
      falak: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    };

    const patterns: Record<WorldId, number[]> = {
      madinah: [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 4, 3, 2, 3, 1, 0],
      hijrah: [0, 1, 2, 4, 2, 1, 0, 3, 4, 5, 4, 2, 1, 2, 0, 0],
      nusantara: [0, 2, 3, 4, 5, 4, 3, 2, 1, 2, 4, 3, 2, 0, 1, 0],
      samudra: [0, 2, 4, 5, 4, 2, 1, 0, 2, 3, 5, 4, 2, 1, 0, 0],
      falak: [0, 3, 4, 6, 4, 3, 2, 0, 1, 3, 5, 4, 3, 2, 0, 0],
    };

    const tempoMs: Record<WorldId, number> = {
      madinah: 600,
      hijrah: 640,
      nusantara: 560,
      samudra: 700,
      falak: 750,
    };

    this.stepIndex = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const scale = scales[this.currentWorld];
      const pat = patterns[this.currentWorld];
      const noteIdx = pat[this.stepIndex % pat.length];
      const freq = scale[noteIdx % scale.length];

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type =
        this.currentWorld === 'falak' || this.currentWorld === 'samudra'
          ? 'sine'
          : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.022, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.55);

      if (this.stepIndex % 4 === 0) {
        const bass = ctx.createOscillator();
        const bgain = ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(scale[0] / 2, now);
        bgain.gain.setValueAtTime(0.0001, now);
        bgain.gain.exponentialRampToValueAtTime(0.018, now + 0.08);
        bgain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        bass.connect(bgain);
        bgain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 1.15);
      }

      this.stepIndex++;
    }, tempoMs[world]);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audioEngine = new AudioEngine();

export function speakIndonesian(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.96;
    utter.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    if (idVoice) utter.voice = idVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore
  }
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
