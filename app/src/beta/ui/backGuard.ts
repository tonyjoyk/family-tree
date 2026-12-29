import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/**
 * The phone's Back and the browser's Back ask first while something typed would be lost (QA, 28 Dec
 * 2026: an elder pressed the Android Back mid-way through adding a relative and lost it all).
 *
 * In the app the form already asks on its own Back (navigation `beforeRemove`, which also covers the
 * native hardware Back). On the web the phone's and the browser's Back are a history pop that the
 * router applies directly, so `beforeRemove` never runs. While a guard is active this module catches
 * that pop before the router sees it, steps forward again so the page stays, and calls `ask(leave)`;
 * `leave()` goes back for real. The app's own navigation (the router's `history.go`) is never caught.
 * Closing the tab asks through the browser's own `beforeunload`. The keyboard's own first Back
 * (Android closes the keyboard) is not a history pop, so it is untouched.
 *
 * The listener must run before the router's: listeners on one target run in the order they were added,
 * so it is added when this module loads (the root layout imports it first) and serves every guard.
 */
interface Guard {
  active: () => boolean;
  ask: (leave: () => void) => void;
}

const guards: Guard[] = [];
let appGoAt = 0;
let swallow = false;
let released = false;

const activeGuard = (): Guard | undefined => [...guards].reverse().find((g) => g.active());

function install() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.history) return;
  const go = window.history.go.bind(window.history);
  // The router moves through history with `go`; a person's Back button never calls it.
  window.history.go = (delta?: number) => {
    appGoAt = Date.now();
    go(delta);
  };
  window.addEventListener(
    'popstate',
    (e) => {
      if (swallow) {
        // Our own step forward, back onto the page: the router must not see it.
        swallow = false;
        e.stopImmediatePropagation();
        return;
      }
      if (released) {
        released = false;
        return;
      }
      // The newest guard that is active: a screen underneath another one is never active (code review M2).
      const g = activeGuard();
      if (!g || Date.now() - appGoAt < 1000) return;
      e.stopImmediatePropagation();
      swallow = true;
      window.history.forward();
      g.ask(() => {
        released = true;
        window.history.back();
      });
    },
    true,
  );
  window.addEventListener('beforeunload', (e) => {
    if (!activeGuard()) return;
    e.preventDefault();
    e.returnValue = '';
  });
}

install();

/**
 * While `active()` is true, the phone's Back, the browser's Back and closing the tab ask with
 * `ask(leave)`. `active()` must be false while the screen is not in front (`navigation.isFocused()`).
 */
export function useBackGuard(active: () => boolean, ask: (leave: () => void) => void) {
  const latest = useRef<Guard>({ active, ask });
  latest.current.active = active;
  latest.current.ask = ask;
  useEffect(() => {
    const g: Guard = { active: () => latest.current.active(), ask: (leave) => latest.current.ask(leave) };
    guards.push(g);
    return () => {
      const i = guards.indexOf(g);
      if (i >= 0) guards.splice(i, 1);
    };
  }, []);
}
