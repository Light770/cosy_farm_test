import type { SavedState } from './types';

const STORAGE_KEY = 'cloverpatch.save.v1';

/**
 * Couche de persistance isolée afin de pouvoir basculer plus tard vers
 * plugin-store ou le système de fichiers de Tauri v2 en ne modifiant que ce fichier.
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
    // Ignore silencieusement les limites de quota ou la navigation privée.
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore silencieusement les erreurs de suppression locale.
  }
}
