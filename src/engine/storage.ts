import { createSeedState, DEFAULT_ROLL_NUMBER, STATE_VERSION } from './seed';
import type { AppState } from './types';

export const STORAGE_KEY = 'skillswap_app_state_v1';

export function loadPersistedState(): AppState {
  if (typeof window === 'undefined') {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedState();
      savePersistedState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      parsed.version !== STATE_VERSION ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger) ||
      typeof parsed.activeMemberId !== 'string'
    ) {
      const fresh = createSeedState();
      savePersistedState(fresh);
      return fresh;
    }
    const cleanRoll =
      typeof parsed.rollNumber === 'string' &&
      parsed.rollNumber.trim() &&
      parsed.rollNumber.trim() !== '2026CS042'
        ? parsed.rollNumber.trim()
        : DEFAULT_ROLL_NUMBER;
    return {
      ...parsed,
      rollNumber: cleanRoll,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      aiProgressByMember: parsed.aiProgressByMember ?? {},
    } as AppState;
  } catch {
    const fresh = createSeedState();
    savePersistedState(fresh);
    return fresh;
  }
}

export function savePersistedState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues silently
  }
}

export function resetPersistedState(preserveRollNumber?: string, preserveTheme?: 'dark' | 'light'): AppState {
  const fresh = createSeedState(Date.now(), preserveRollNumber || DEFAULT_ROLL_NUMBER);
  const next: AppState = {
    ...fresh,
    theme: preserveTheme ?? 'dark',
  };
  savePersistedState(next);
  return next;
}
