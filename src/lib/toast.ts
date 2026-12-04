import { useSyncExternalStore } from 'react';

export interface ToastItem {
  id: number;
  text: string;
}

let items: ToastItem[] = [];
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((fn) => fn());

export function toast(text: string, ms = 3400) {
  const id = ++seq;
  items = [...items, { id, text }].slice(-3);
  emit();
  window.setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, ms);
}

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
};
const snapshot = () => items;

export function useToasts() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
