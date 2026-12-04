import { useSyncExternalStore } from 'react';
import { music } from './engine';

export function useMusic() {
  return useSyncExternalStore(music.subscribe, music.getSnapshot, music.getSnapshot);
}
