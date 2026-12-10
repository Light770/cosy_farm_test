import type { SavedState } from './types';

const STORAGE_KEY = 'cloverpatch.save.v1';

/**
 * Thin persistence boundary kept isolated so swapping to Tauri v2's
 * plugin-store or filesystem plugin later touches only this file.
 */
export function loadSave(): SavedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    if (parsed.version !== 1 || typeof parsed.day !== 'number' || typeof parsed.coins !== 'number') {
      return null;
    }
    return parsed as SavedState;
  } catch {
    return null;
  }
}

export function persistSave(state: SavedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private browsing errors quietly.
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors quietly.
  }
}

