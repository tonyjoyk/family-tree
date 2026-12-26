/**
 * Design tokens. The values are the Round 2 black and white kit
 * (`design/wireframes/round2/kit.css`, UX spec section 5.1).
 *
 * Components read semantic roles (`color.text`, `color.focusBackground`),
 * never raw values, so a brand route from the mood boards can be applied by
 * writing one more `ThemeTokens` object and passing it to <ThemeProvider>.
 * Keep the shape; change the values.
 */
export interface ThemeTokens {
  name: string;
  color: {
    /** Text, borders and icons. */
    text: string;
    /** Screen and card background. */
    background: string;
    /** Card and button borders (3:1 against background at least). */
    border: string;
    /** Dividers only, never text. */
    divider: string;
    /** Photo placeholders only. */
    photoFill: string;
    /** The centre block (FocusCard): inverse. */
    focusBackground: string;
    focusText: string;
    /** Filled primary button. One per screen. */
    primaryBackground: string;
    primaryText: string;
    /** Links: bold and underlined, in this colour. */
    link: string;
    /** Current tab pill. */
    tabActiveBackground: string;
    tabActiveText: string;
  };
  font: {
    /** Noto Sans in the kit. v1 uses the system font until a font is bundled. */
    family: string | undefined;
    regular: '400';
    bold: '700';
  };
  /** Type scale: Simple, one step up. Nothing below 16 except caps tags. */
  size: {
    display: number; // 28: name on FocusCard and Details
    name: number; // 22: name on cards, page title
    large: number; // 20: "You call" on FocusCard, buttons, inputs
    body: number; // 18: "You call" on cards, section headers
    secondary: number; // 16: relationship line, hints, links
    tag: number; // 14: caps tags only
  };
  lineHeight: number;
  space: {
    pad: number; // 16: bar and card padding
    edge: number; // 8: card margin from the screen edge
    gap: number; // 8: between cards
  };
  radius: number;
  /** Minimum touch targets. */
  target: number; // 56: cards, buttons, sheet rows
  targetSmall: number; // 48: inline links, crumbs
  avatar: { small: number; card: number; medium: number; focus: number };
  border: { hair: number; strong: number; heavy: number };
}

export const bwKit: ThemeTokens = {
  name: 'Black and white kit (Round 2)',
  color: {
    text: '#000000',
    background: '#ffffff',
    border: '#000000',
    divider: '#9a9a9a',
    photoFill: '#e4e4e4',
    focusBackground: '#000000',
    focusText: '#ffffff',
    primaryBackground: '#000000',
    primaryText: '#ffffff',
    link: '#000000',
    tabActiveBackground: '#000000',
    tabActiveText: '#ffffff',
  },
  font: { family: undefined, regular: '400', bold: '700' },
  size: { display: 28, name: 22, large: 20, body: 18, secondary: 16, tag: 14 },
  lineHeight: 1.4,
  space: { pad: 16, edge: 8, gap: 8 },
  radius: 4,
  target: 56,
  targetSmall: 48,
  avatar: { small: 32, card: 56, medium: 64, focus: 88 },
  border: { hair: 1, strong: 2, heavy: 3 },
};

/** Line height in points for a font size. */
export const lh = (t: ThemeTokens, size: number) => Math.round(size * t.lineHeight);

/**
 * The same tokens with every text size multiplied, as the phone's text-size
 * setting does on Android and iOS (font scaling is always on). The web has no
 * such setting, so the web build reads `?textScale=2` once at start to show
 * 200% text (O10, kit `body.t200`). Touch targets and avatars stay the same.
 */
export function withTextScale(t: ThemeTokens, scale: number): ThemeTokens {
  if (!scale || scale === 1) return t;
  const size = Object.fromEntries(Object.entries(t.size).map(([k, v]) => [k, Math.round(v * scale)])) as ThemeTokens['size'];
  return { ...t, name: `${t.name}, text ${Math.round(scale * 100)}%`, size };
}
