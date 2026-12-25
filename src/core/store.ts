import type { AppState, AppStore } from './types';

export function createStore(initial: AppState): AppStore {
  const state = { ...initial };
  const listeners = new Set<(s: AppState) => void>();
  return {
    state,
    set(patch) {
      Object.assign(state, patch);
      listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },
  };
}
