import {SoundEvent} from './types';

const BGM_PLAYLIST = [
  '/assets/aistudio/background1.mp3',
  '/assets/aistudio/background2.mp3',
  '/assets/aistudio/background3.mp3',
  '/assets/aistudio/background4.mp3',
] as const;

const BGM_VOLUME = 0.28;
const BGM_PLAYING_RATIO = 1.0;
const BGM_MENU_RATIO = 0.3;
const BGM_FADE_DURATION_SEC = 1.0;
const BGM_FADE_RATE = (BGM_PLAYING_RATIO - BGM_MENU_RATIO) / BGM_FADE_DURATION_SEC;

const MACHINE_AUDIO_PATHS = {
  grinder: '/assets/aistudio/grinder_e0393097.wav',
  oven: '/assets/aistudio/oven_0fdc474d.ogg',
} as const;

type MachineLoopKey = keyof typeof MACHINE_AUDIO_PATHS;

const SFX_AUDIO_PATHS = {
  cashRegister: '/assets/aistudio/cash-register.mp3',
  takeItem: '/assets/aistudio/take-item.mp3',
  newOrder: '/assets/aistudio/new-order.mp3',
  putItem: '/assets/aistudio/put-item.wav',
  switchCharacter: '/assets/aistudio/switch-character.wav',
  last5Sec: '/assets/aistudio/last-5-sec.wav',
} as const;

type SfxKey = keyof typeof SFX_AUDIO_PATHS;

class SfxPool {
  private pool: HTMLAudioElement[] = [];
  private index = 0;
  private defaultVolume: number;

  constructor(src: string, defaultVolume = 0.7, poolSize = 5) {
    this.defaultVolume = defaultVolume;
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      for (let i = 0; i < poolSize; i++) {
        const audio = new Audio(src);
        audio.preload = 'auto';
        this.pool.push(audio);
      }
    }
  }

  public play(volumeScale = 1.0): void {
    if (this.pool.length === 0) return;
    const audio = this.pool[this.index];
    this.index = (this.index + 1) % this.pool.length;
    try {
      audio.volume = Math.max(0, Math.min(1, this.defaultVolume * volumeScale));
      audio.currentTime = 0;
      const promise = audio.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Browser autoplay restriction or unmounted
    }
  }

  public stop(): void {
    for (const audio of this.pool) {
      if (!audio.paused) {
        audio.pause();
      }
      if (audio.currentTime !== 0) {
        audio.currentTime = 0;
      }
    }
  }
}

interface LoopTrack {
  audio: HTMLAudioElement | null;
  volume: number;
  desired: boolean;
  resetOnStop: boolean;
}

export interface LoopPlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  grinderActive: boolean;
  ovenActive: boolean;
  dt?: number;
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _musicVolume = 1.0;
  private autoplayBlocked = false;
  private bgmTracks: Array<HTMLAudioElement | null> = BGM_PLAYLIST.map(() => null);
  private bgmIndex = 0;
  private bgmDesired = true;
  private bgmResetOnStop = false;
  private bgmDuckRatio = BGM_MENU_RATIO;
  private bgmTargetDuckRatio = BGM_MENU_RATIO;
  private tracks: Record<MachineLoopKey, LoopTrack> = {
    grinder: {audio: null, volume: 0.42, desired: false, resetOnStop: true},
    oven: {audio: null, volume: 0.4, desired: false, resetOnStop: true},
  };
  private sfxPools: Record<SfxKey, SfxPool> = {
    cashRegister: new SfxPool(SFX_AUDIO_PATHS.cashRegister, 0.55, 4),
    takeItem: new SfxPool(SFX_AUDIO_PATHS.takeItem, 0.9, 6),
    newOrder: new SfxPool(SFX_AUDIO_PATHS.newOrder, 0.75, 4),
    putItem: new SfxPool(SFX_AUDIO_PATHS.putItem, 0.55, 6),
    switchCharacter: new SfxPool(SFX_AUDIO_PATHS.switchCharacter, 0.6, 4),
    last5Sec: new SfxPool(SFX_AUDIO_PATHS.last5Sec, 0.75, 2),
  };

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = value;
    this.applyTrackStates();
  }

  public get musicVolume(): number {
    return this._musicVolume;
  }

  public set musicVolume(value: number) {
    this._musicVolume = Math.max(0, Math.min(1, value));
    this.applyTrackStates();
  }

  private getEffectiveBgmVolume(): number {
    if (this._muted) return 0;
    return Math.max(0, Math.min(1, BGM_VOLUME * this._musicVolume * this.bgmDuckRatio));
  }

  public getBgmIndex(): number {
    return this.bgmIndex;
  }

  public getBgmDuckRatio(): number {
    return this.bgmDuckRatio;
  }

  public selectBgmTrack(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= BGM_PLAYLIST.length) return;
    if (index === this.bgmIndex) return;

    const prevAudio = this.bgmTracks[this.bgmIndex];
    if (prevAudio) {
      if (!prevAudio.paused) {
        prevAudio.pause();
      }
      if (prevAudio.currentTime !== 0) {
        prevAudio.currentTime = 0;
      }
    }

    this.bgmIndex = index;
    const nextAudio = this.ensureBgmTrack(index);
    if (nextAudio && nextAudio.currentTime !== 0) {
      nextAudio.currentTime = 0;
    }

    this.applyTrackStates();
  }

  private ensureBgmTrack(index: number): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (index < 0 || index >= BGM_PLAYLIST.length) return null;

    let audio = this.bgmTracks[index];
    if (!audio) {
      audio = new Audio(BGM_PLAYLIST[index]);
      audio.loop = false;
      audio.preload = 'auto';
      audio.volume = this.getEffectiveBgmVolume();
      audio.addEventListener('ended', () => {
        if (audio && audio.currentTime !== 0) {
          audio.currentTime = 0;
        }
        if (this.bgmIndex !== index) return;
        this.bgmIndex = (index + 1) % BGM_PLAYLIST.length;
        this.applyTrackStates();
      });
      this.bgmTracks[index] = audio;
    }
    return audio;
  }

  private ensureTrack(key: MachineLoopKey): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    const track = this.tracks[key];
    if (!track.audio) {
      const audio = new Audio(MACHINE_AUDIO_PATHS[key]);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = track.volume;
      track.audio = audio;
    }
    return track.audio;
  }

  public preloadLoops(): void {
    for (let i = 0; i < BGM_PLAYLIST.length; i++) {
      this.ensureBgmTrack(i);
    }
    this.ensureTrack('grinder');
    this.ensureTrack('oven');
  }

  public unlock(): void {
    this.autoplayBlocked = false;
    this.ensureContext(true);
    this.applyTrackStates();
  }

  public syncLoops(state: LoopPlaybackState): void {
    const grinderDesired = state.isPlaying && !state.isPaused && state.grinderActive;
    const ovenDesired = state.isPlaying && !state.isPaused && state.ovenActive;

    // Keep background music playing continuously across all game states without resetting
    this.bgmResetOnStop = false;
    this.bgmDesired = true;
    this.bgmTargetDuckRatio = state.isPlaying ? BGM_PLAYING_RATIO : BGM_MENU_RATIO;

    const dt = state.dt !== undefined ? Math.max(0, Math.min(state.dt, 0.1)) : 0;
    if (dt > 0 && this.bgmDuckRatio !== this.bgmTargetDuckRatio) {
      const step = BGM_FADE_RATE * dt;
      if (this.bgmDuckRatio < this.bgmTargetDuckRatio) {
        this.bgmDuckRatio = Math.min(this.bgmTargetDuckRatio, this.bgmDuckRatio + step);
      } else {
        this.bgmDuckRatio = Math.max(this.bgmTargetDuckRatio, this.bgmDuckRatio - step);
      }
    }

    // Reset machine loops when machine stops, but keep position if only paused
    this.tracks.grinder.resetOnStop = !state.isPaused || !state.grinderActive;
    this.tracks.grinder.desired = grinderDesired;

    this.tracks.oven.resetOnStop = !state.isPaused || !state.ovenActive;
    this.tracks.oven.desired = ovenDesired;

    this.applyTrackStates();
  }

  public stopMachineLoops(): void {
    this.sfxPools.last5Sec.stop();
    for (const key of Object.keys(this.tracks) as MachineLoopKey[]) {
      const track = this.tracks[key];
      track.desired = false;
      track.resetOnStop = true;
      if (track.audio) {
        if (!track.audio.paused) {
          track.audio.pause();
        }
        if (track.audio.currentTime !== 0) {
          track.audio.currentTime = 0;
        }
      }
    }
  }

  public stopAllLoops(): void {
    this.sfxPools.last5Sec.stop();
    this.bgmDesired = false;
    this.bgmResetOnStop = true;
    this.bgmIndex = 0;
    for (const audio of this.bgmTracks) {
      if (audio) {
        if (!audio.paused) {
          audio.pause();
        }
        if (audio.currentTime !== 0) {
          audio.currentTime = 0;
        }
      }
    }

    this.stopMachineLoops();
  }

  private applyTrackStates(): void {
    const shouldPlayBgm = this.bgmDesired && !this._muted;
    const effectiveBgmVolume = this.getEffectiveBgmVolume();

    for (let i = 0; i < this.bgmTracks.length; i++) {
      const audio = this.bgmTracks[i];
      if (!audio) continue;
      if (!shouldPlayBgm || i !== this.bgmIndex) {
        if (!audio.paused) {
          audio.pause();
        }
        if (this.bgmResetOnStop && audio.currentTime !== 0) {
          audio.currentTime = 0;
        } else if (i !== this.bgmIndex && audio.currentTime !== 0) {
          audio.currentTime = 0;
        }
      }
    }

    if (!shouldPlayBgm && this.bgmResetOnStop) {
      this.bgmIndex = 0;
    }

    if (shouldPlayBgm && !this.autoplayBlocked) {
      const activeBgm = this.ensureBgmTrack(this.bgmIndex);
      if (activeBgm) {
        if (activeBgm.muted) activeBgm.muted = false;
        if (Math.abs(activeBgm.volume - effectiveBgmVolume) > 0.0005) {
          activeBgm.volume = effectiveBgmVolume;
        }
        if (activeBgm.paused) {
          const playPromise = activeBgm.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              this.autoplayBlocked = true;
            });
          }
        }
      }
    }

    for (const key of Object.keys(this.tracks) as MachineLoopKey[]) {
      const track = this.tracks[key];
      const shouldPlay = track.desired && !this._muted;

      if (shouldPlay) {
        if (this.autoplayBlocked) continue;
        const audio = this.ensureTrack(key);
        if (!audio) continue;
        if (audio.muted) audio.muted = false;
        if (audio.volume !== track.volume) audio.volume = track.volume;
        if (audio.paused) {
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              this.autoplayBlocked = true;
            });
          }
        }
      } else if (track.audio) {
        if (!track.audio.paused) {
          track.audio.pause();
        }
        if (track.resetOnStop && track.audio.currentTime !== 0) {
          track.audio.currentTime = 0;
        }
      }
    }
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this._muted && !allowWhenMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public play(event: SoundEvent): void {
    if (this._muted) return;

    switch (event) {
      case 'PREP_STEP':
        this.sfxPools.putItem.play();
        break;
      case 'PICK_UP':
        this.sfxPools.takeItem.play();
        break;
      case 'SERVE_PIZZA':
        this.sfxPools.putItem.play();
        break;
      case 'CUSTOMER_ORDER':
        this.sfxPools.newOrder.play();
        break;
      case 'CASH_PAY':
        this.sfxPools.cashRegister.play();
        break;
      case 'CUSTOMER_STARVED':
        this.tone(330, 0.12, 'triangle', 0.08);
        this.tone(247, 0.16, 'triangle', 0.08, 0.11);
        this.tone(185, 0.22, 'sine', 0.07, 0.23);
        break;
      case 'SHIFT_END':
        this.sfxPools.last5Sec.play();
        break;
      case 'SWITCH_CHEF':
        this.sfxPools.switchCharacter.play();
        break;
      case 'INSPECTOR_ARRIVE':
        this.tone(440, 0.09, 'triangle', 0.08);
        this.tone(554, 0.12, 'triangle', 0.08, 0.09);
        break;
      case 'INSPECTOR_SUSPICIOUS':
        this.tone(370, 0.11, 'sawtooth', 0.06);
        this.tone(349, 0.16, 'sawtooth', 0.06, 0.11);
        break;
      case 'INSPECTOR_DISCOVERY':
        this.tone(220, 0.14, 'sawtooth', 0.1);
        this.tone(311, 0.14, 'sawtooth', 0.1, 0.12);
        this.tone(185, 0.32, 'sawtooth', 0.11, 0.24);
        break;
      case 'BUMP':
        this.tone(190, 0.08, 'triangle', 0.06);
        break;
    }
  }
}

export const soundManager = new SoundManager();
