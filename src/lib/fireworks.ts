export const FIREWORKS_EVENT = 'ny:fireworks';

/** Launch a salute over the whole page */
export function launchFireworks(count = 6) {
  window.dispatchEvent(new CustomEvent(FIREWORKS_EVENT, { detail: { count } }));
}
