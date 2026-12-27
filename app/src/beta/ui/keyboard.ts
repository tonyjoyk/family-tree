import { Platform } from 'react-native';

/**
 * The keyboard on arrival at Search (Tony, 27 Dec 2026). iPhone Safari opens the keyboard only for a
 * focus that happens inside the person's tap, and the Search field does not exist yet when the tab
 * is tapped. So, on the web, the tab's press focuses a tiny invisible stand-in field at once (the
 * keyboard opens for it), and the Search screen moves the focus to its own field as soon as it is
 * on screen; moving focus from one field to another keeps the keyboard open. Where a browser still
 * says no, the cursor is in the field and one tap opens the keyboard. Native apps need none of this.
 */
let standIn: HTMLInputElement | null = null;
let dropTimer: ReturnType<typeof setTimeout> | null = null;

function drop() {
  if (dropTimer) clearTimeout(dropTimer);
  dropTimer = null;
  standIn?.remove();
  standIn = null;
}

/** On the tab's press: hold the keyboard open in a stand-in field until the real field takes it. */
export function holdKeyboard(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  drop();
  const el = document.createElement('input');
  el.setAttribute('aria-hidden', 'true');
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

/** On the Search screen's arrival: the field takes the focus (and the keyboard) from the stand-in. */
export function takeKeyboard(field: { focus(): void } | null | undefined): void {
  field?.focus();
  drop();
}
