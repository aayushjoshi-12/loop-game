import { parseProgress, type Progress } from '../core';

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
