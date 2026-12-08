/**
 * DNDL 3.0 runtime is loaded from /vendor/dndl3/js/dndl.js as a deferred classic script.
 * It is optional in tests and in non-browser environments, so every call is guarded.
 */
interface DndlMotionApi {
  press(el: Element | null): Animation | null;
}

interface DndlApi {
  motion: DndlMotionApi;
}

declare global {
  interface Window {
    DNDL?: DndlApi;
  }
}

export function dndlPress(el: Element | null): void {
  window.DNDL?.motion.press(el);
}
