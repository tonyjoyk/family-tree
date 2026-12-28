import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

export { KeyboardAvoidingView };

/**
 * The keyboard on arrival at Search (Tony, 27 Dec 2026). iPhone Safari opens the keyboard only for a
 * focus that happens inside the person's tap, and the Search field does not exist yet when the tab
 * is tapped. So, on the web, the tab's press focuses a tiny invisible stand-in field at once (the
 * keyboard opens for it), and the Search screen moves the focus to its own field as soon as it is
 * on screen; moving focus from one field to another keeps the keyboard open. Where a browser still
 * says no, the cursor is in the field and one tap opens the keyboard. Native apps need none of this.
 */
let standIn: HTMLInputElement | null = null;
let before: Element | null = null;
let dropTimer: ReturnType<typeof setTimeout> | null = null;

function drop() {
  if (dropTimer) clearTimeout(dropTimer);
  dropTimer = null;
  const el = standIn;
  standIn = null;
  if (!el) return;
  // Still holding the focus (the Search field never came): give it back to where it was, then let go.
  if (document.activeElement === el) {
    el.blur();
    if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
  }
  before = null;
  el.remove();
}

/** On the tab's press: hold the keyboard open in a stand-in field until the real field takes it. */
export function holdKeyboard(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  drop();
  before = document.activeElement;
  const el = document.createElement('input');
  // Named like the field it stands in for, so a screen reader that catches it says something true.
  el.setAttribute('aria-label', 'Search for a person');
  el.setAttribute('data-standin', '');
  el.setAttribute('tabindex', '-1');
  el.setAttribute('autocomplete', 'off');
  // 16 px so iPhone Safari does not zoom the page; 1 px and transparent so nothing shows.
  el.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px;pointer-events:none;';
  document.body.appendChild(el);
  el.focus({ preventScroll: true });
  standIn = el;
  // If the Search field never comes (the tap went nowhere), let the stand-in go.
  dropTimer = setTimeout(drop, 3000);
}

/**
 * On the Search screen's arrival: the field takes the focus (and the keyboard) from the stand-in.
 * Returns anything typed into the stand-in meanwhile, for the field to start with.
 */
export function takeKeyboard(field: { focus(): void } | null | undefined): string {
  const typed = standIn?.value ?? '';
  if (standIn) before = null; // the focus goes to the field, not back
  field?.focus();
  drop();
  return typed;
}

/**
 * Tapping the Search tab while on Search puts the cursor back in the field (QA, live run of 0560aa5),
 * inside the tap so the keyboard opens. The newest Search screen on the stack answers. Coming back to
 * Search from a result does not focus it: the person is browsing the results.
 */
const againHandlers: (() => void)[] = [];

export function onSearchTabAgain(fn: () => void): () => void {
  againHandlers.push(fn);
  return () => {
    const i = againHandlers.lastIndexOf(fn);
    if (i >= 0) againHandlers.splice(i, 1);
  };
}

export function searchTabAgain(): void {
  againHandlers[againHandlers.length - 1]?.();
}

/**
 * How much of the screen the on-screen keyboard covers, on the web (0 with none). Android Chrome
 * resizes the page for the keyboard (the viewport meta's `interactive-widget=resizes-content`), so
 * there it is 0; iPhone Safari only shrinks the visual viewport, so sheets lift themselves by this
 * much (DESIGN.md: sheets and docks stay above the keyboard). Native uses KeyboardAvoidingView.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const read = () => {
      const covered = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      setInset(covered > 80 ? covered : 0);
    };
    read();
    vv.addEventListener('resize', read);
    vv.addEventListener('scroll', read);
    return () => {
      vv.removeEventListener('resize', read);
      vv.removeEventListener('scroll', read);
    };
  }, []);
  return inset;
}
