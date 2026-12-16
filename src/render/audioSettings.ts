import { loadProfile, saveProfile } from '../platform/storage';
import { music } from './music';
import { setSoundEnabled, soundEnabled } from './sfx';

/** Audio is one button that cycles: everything on, sound effects only, everything off. */
export type AudioMode = 'all' | 'sfx' | 'off';

export function audioMode(): AudioMode {
  if (!soundEnabled()) return 'off';
  return music.isEnabled() ? 'all' : 'sfx';
}

export function applyAudio(sound: boolean, withMusic: boolean): void {
  setSoundEnabled(sound);
  music.setEnabled(sound && withMusic);
}

/** Advance all -> sfx -> off -> all, apply it and save it. */
export function cycleAudio(): AudioMode {
  const next: AudioMode = { all: 'sfx', sfx: 'off', off: 'all' }[audioMode()] as AudioMode;
  const sound = next !== 'off';
  const withMusic = next === 'all';
  applyAudio(sound, withMusic);
  saveProfile({ ...loadProfile(), sound, music: withMusic });
  return next;
}

export const AUDIO_ICON = { all: 'sound', sfx: 'sfx', off: 'mute' } as const;

export const AUDIO_TIP: Record<AudioMode, string> = {
  all: 'Music and sound on. Click for sound effects only. (M)',
  sfx: 'Sound effects only. Click to mute everything. (M)',
  off: 'Muted. Click to turn music and sound back on. (M)',
};
