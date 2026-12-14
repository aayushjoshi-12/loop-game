import { parseProfile, parseProgress, type Profile, type Progress } from '../core';

const KEY = 'loop.progress';

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(KEY));
  } catch {
    return parseProgress(null); // storage blocked (private mode, embedded iframe)
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress lives for this session only.
  }
}

const PROFILE_KEY = 'loop.profile';

export function loadProfile(): Profile {
  try {
    return parseProfile(localStorage.getItem(PROFILE_KEY));
  } catch {
    return parseProfile(null);
  }
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Storage blocked: settings last for this session only.
  }
}
