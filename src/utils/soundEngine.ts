import * as Tone from 'tone';
import { MoodType } from '../types/game';

class SoundEngine {
  private audioReady = false;
  private isMuted = false;
  private isHorrorMode = false;
  private isOmenMode = false;
  private isDanceMusicActive = false;
  private bgmSynth: Tone.PolySynth | null = null;
  private horrorSynth: Tone.PolySynth | null = null;
  private sfxSynth: Tone.Synth | null = null;
  private voiceSynth: Tone.Synth | null = null;
  private bgmLoop: Tone.Loop | null = null;
  private horrorLoop: Tone.Loop | null = null;

  public async init() {
    if (this.audioReady) return;
    try {
      await Tone.start();
      this.bgmSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.02, decay: 0.25, sustain: 0.12, release: 0.6 },
      }).toDestination();
      this.bgmSynth.volume.value = -17;

      this.horrorSynth = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 1.4,
        modulationIndex: 8,
        envelope: { attack: 0.12, decay: 0.5, sustain: 0.4, release: 1.2 },
      }).toDestination();
      this.horrorSynth.volume.value = -12;

      this.sfxSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.15, sustain: 0.05, release: 0.3 },
      }).toDestination();
      this.sfxSynth.volume.value = -11;

      this.voiceSynth = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.006, decay: 0.055, sustain: 0.01, release: 0.04 },
      }).toDestination();
      this.voiceSynth.volume.value = -15;

      const melody = ['C5', 'E5', 'G5', 'B5', 'A5', 'G5', 'E5', 'D5', 'F5', 'A5', 'G5', 'E5', 'D5', 'G5', 'C5', null];
      const furElise = ['E5', 'D#5', 'E5', 'D#5', 'E5', 'B4', 'D5', 'C5', 'A4', null, 'C4', 'E4', 'A4', 'B4', null, 'E4', 'G#4', 'B4', 'C5', null];
      const omenMelody = ['C5', 'Eb5', 'Gb5', 'B5', 'Ab5', 'G5', 'Eb5', 'Db5', 'F5', 'Ab5', 'Gb5', 'E5', 'Db5', 'G5', 'C5', null];

      let step = 0;
      this.bgmLoop = new Tone.Loop((time) => {
        if (!this.isMuted && !this.isHorrorMode && this.bgmSynth) {
          const pool = this.isDanceMusicActive ? furElise : this.isOmenMode ? omenMelody : melody;
          const note = pool[step % pool.length];
          if (note) this.bgmSynth.triggerAttackRelease(note, '8n', time);
        }
        step++;
      }, '4n');

      const horrorNotes = ['C2', 'Db2', 'F#4', null, 'B1', 'C5', 'F#4', null];
      let hStep = 0;
      this.horrorLoop = new Tone.Loop((time) => {
        if (!this.isMuted && this.isHorrorMode && this.horrorSynth) {
          const note = horrorNotes[hStep % horrorNotes.length];
          if (note) this.horrorSynth.triggerAttackRelease(note, '2n', time);
        }
        hStep++;
      }, '2n');

      Tone.getTransport().bpm.value = 98;
      this.bgmLoop.start(0);
      this.horrorLoop.start(0);
      Tone.getTransport().start();
      this.audioReady = true;
    } catch {
      // Audio context blocked or unsupported; stay silent gracefully
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public setHorrorMode(active: boolean) {
    this.isHorrorMode = active;
  }

  public setOmenMode(active: boolean) {
    this.isOmenMode = active;
  }

  public setDanceMusic(active: boolean) {
    this.isDanceMusicActive = active;
    if (this.audioReady) {
      Tone.getTransport().bpm.value = active ? 126 : 98;
    }
  }

  public playVoiceBlip(mood: MoodType, horror: boolean) {
    if (this.isMuted || !this.audioReady || !this.voiceSynth) return;
    try {
      const now = Tone.now();
      if (horror) {
        this.voiceSynth.oscillator.type = 'sawtooth';
        this.voiceSynth.triggerAttackRelease(95 + Math.random() * 140, '32n', now);
      } else {
        this.voiceSynth.oscillator.type = 'triangle';
        const scales: Record<MoodType, number[]> = {
          flirty: [440, 494, 554, 659],
          shy: [523, 587, 659, 784],
          happy: [587, 659, 784, 880],
          sad: [293, 330, 349, 392],
          shock: [659, 784, 987, 1046],
          horror: [120, 140, 160, 180],
        };
        const pool = scales[mood] || scales.flirty;
        const freq = pool[Math.floor(Math.random() * pool.length)] * (this.isOmenMode ? 0.94 : 1);
        this.voiceSynth.triggerAttackRelease(freq, '32n', now);
      }
    } catch {
      // Ignore timing overlap
    }
  }

  public playSfx(
    type: 'click' | 'pet' | 'love' | 'kiss' | 'sad' | 'fanfare' | 'switch' | 'glitch' | 'heartbeat' | 'jumpscare' | 'shutter'
  ) {
    if (this.isMuted || !this.audioReady || !this.sfxSynth) return;
    try {
      const now = Tone.now();
      if (type === 'click') {
        this.sfxSynth.triggerAttackRelease('E5', '32n', now);
      } else if (type === 'shutter') {
        this.sfxSynth.triggerAttackRelease('C6', '32n', now);
        this.sfxSynth.triggerAttackRelease('G5', '32n', now + 0.05);
      } else if (type === 'pet') {
        this.sfxSynth.triggerAttackRelease('G5', '16n', now);
        this.sfxSynth.triggerAttackRelease('C6', '16n', now + 0.08);
      } else if (type === 'love') {
        this.sfxSynth.triggerAttackRelease('C5', '16n', now);
        this.sfxSynth.triggerAttackRelease('E5', '16n', now + 0.08);
        this.sfxSynth.triggerAttackRelease('G5', '8n', now + 0.16);
      } else if (type === 'kiss') {
        this.sfxSynth.triggerAttackRelease('G5', '32n', now);
        this.sfxSynth.triggerAttackRelease('E6', '16n', now + 0.07);
      } else if (type === 'sad') {
        this.sfxSynth.triggerAttackRelease('E4', '8n', now);
        this.sfxSynth.triggerAttackRelease('C4', '4n', now + 0.15);
      } else if (type === 'fanfare') {
        this.sfxSynth.triggerAttackRelease('C5', '16n', now);
        this.sfxSynth.triggerAttackRelease('E5', '16n', now + 0.09);
        this.sfxSynth.triggerAttackRelease('G5', '16n', now + 0.18);
        this.sfxSynth.triggerAttackRelease('C6', '4n', now + 0.27);
      } else if (type === 'switch') {
        this.sfxSynth.triggerAttackRelease('A5', '16n', now);
        this.sfxSynth.triggerAttackRelease('E6', '16n', now + 0.06);
      } else if (type === 'glitch') {
        if (this.horrorSynth) this.horrorSynth.triggerAttackRelease(['C2', 'Db2', 'F#3'], '4n', now);
        this.sfxSynth.triggerAttackRelease('G#5', '32n', now + 0.05);
      } else if (type === 'heartbeat') {
        this.sfxSynth.triggerAttackRelease('C2', '16n', now);
        this.sfxSynth.triggerAttackRelease('B1', '16n', now + 0.16);
      } else if (type === 'jumpscare') {
        if (this.horrorSynth) this.horrorSynth.triggerAttackRelease(['C2', 'Db2', 'Eb3', 'F#4', 'G4'], '2n', now);
        this.sfxSynth.triggerAttackRelease('C6', '8n', now);
      }
    } catch {
      // Ignore timing overlap
    }
  }
}

export const soundEngine = new SoundEngine();
