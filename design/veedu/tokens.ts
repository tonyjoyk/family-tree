// Veedu design tokens. Generated from tokens.json (same values). See DESIGN.md for roles and rules.
// Colour roles: white grounds, near-black ink and primary, grey hairlines, four flat accents used sparingly.
// Text pairs meet 7:1 (run: node design/veedu/check-contrast.js). Sizes are in dp/px.
//
// Usage (React Native / Expo):
//   import { veedu } from "./tokens";
//   const s = StyleSheet.create({ title: { ...veedu.font.scale.title, fontFamily: veedu.font.expoFaces.bold, color: veedu.color.ink } });
// On native, pick the face from font.expoFaces by weight and drop fontWeight; on web font.family + fontWeight works.

export const veedu = {
  name: "Veedu",
  version: "1.0.0-beta",
  color: {
    bg: "#FFFFFF",
    surface: "#F5F6F8",
    surfacePressed: "#ECEEF2",
    ink: "#111111",
    inkMuted: "#4A4D55",
    inkPlaceholder: "#6B6F78",
    inkInverse: "#FFFFFF",
    hairline: "#E4E6EA",
    border: "#868A93",
    borderStrong: "#111111",
    primary: "#111111",
    primaryPressed: "#2E3036",
    primaryInk: "#FFFFFF",
    primaryDisabled: "#C9CCD2",
    accent: "#14B8A6",
    accentInk: "#085C55",
    accentTint: "#E2F6F3",
    link: "#1746B0",
    focus: "#1F5AE0",
    blue: "#1F5AE0",
    blueTint: "#E8EFFF",
    yellow: "#FFD23F",
    yellowTint: "#FFF6D6",
    coral: "#FF6B5E",
    coralTint: "#FFECE9",
    success: "#085C55",
    successFill: "#14B8A6",
    successTint: "#E2F6F3",
    danger: "#931C17",
    dangerTint: "#FDECEA",
    warnTint: "#FFF6D6",
    bannerBg: "#F5F6F8",
    memoryTint: "#ECEFF5",
    memoryInk: "#3F4C68",
    manTint: "#EEF3FF",
    manInk: "#5985E8",
    womanTint: "#FFF0F5",
    womanInk: "#D6628F",
    scrim: "rgba(17,17,17,0.45)"
  },
  font: {
    family: "Hanken Grotesk",
    fallback: "\"Hanken Grotesk\", \"Noto Sans Malayalam\", system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif",
    expoPackage: "@expo-google-fonts/hanken-grotesk",
    weights: {
      regular: "400",
      medium: "500",
      semibold: "600",
      bold: "700"
    },
    expoFaces: {
      regular: "HankenGrotesk_400Regular",
      medium: "HankenGrotesk_500Medium",
      semibold: "HankenGrotesk_600SemiBold",
      bold: "HankenGrotesk_700Bold"
    },
    scale: {
      display: {
        fontSize: 32,
        lineHeight: 38,
        fontWeight: "700",
        letterSpacing: -0.6
      },
      title: {
        fontSize: 26,
        lineHeight: 32,
        fontWeight: "700",
        letterSpacing: -0.4
      },
      heading: {
        fontSize: 20,
        lineHeight: 26,
        fontWeight: "700",
        letterSpacing: -0.2
      },
      name: {
        fontSize: 19,
        lineHeight: 24,
        fontWeight: "600",
        letterSpacing: -0.1
      },
      body: {
        fontSize: 17,
        lineHeight: 26,
        fontWeight: "400",
        letterSpacing: 0
      },
      bodyStrong: {
        fontSize: 17,
        lineHeight: 26,
        fontWeight: "600",
        letterSpacing: 0
      },
      meta: {
        fontSize: 16,
        lineHeight: 22,
        fontWeight: "400",
        letterSpacing: 0
      },
      button: {
        fontSize: 17,
        lineHeight: 24,
        fontWeight: "600",
        letterSpacing: 0
      },
      label: {
        fontSize: 16,
        lineHeight: 22,
        fontWeight: "600",
        letterSpacing: 0
      },
      overline: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: "700",
        letterSpacing: 0.8
      },
      tab: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: "600",
        letterSpacing: 0
      }
    }
  },
  space: {
    "0": 0,
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "5": 20,
    "6": 24,
    "8": 32,
    "10": 40,
    "12": 48,
    "16": 64,
    gutter: 20,
    section: 32
  },
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    full: 999,
    button: 8,
    field: 8,
    card: 12,
    sheet: 20
  },
  border: {
    hairline: 1,
    control: 1.5,
    selected: 2,
    focus: 3
  },
  size: {
    target: 48,
    button: 56,
    field: 56,
    avatar: 48,
    avatarLarge: 72,
    topBar: 56,
    tabBar: 64,
    icon: 24
  },
  shadow: {
    none: {
      shadowColor: "#111111",
      shadowOffset: {
        width: 0,
        height: 0
      },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
      css: "none"
    },
    sheet: {
      shadowColor: "#111111",
      shadowOffset: {
        width: 0,
        height: -4
      },
      shadowOpacity: 0.08,
      shadowRadius: 24,
      elevation: 8,
      css: "0 -4px 24px rgba(17,17,17,0.08)"
    }
  },
  familyTints: [
    {
      name: "mint",
      bg: "#E2F6F3",
      ink: "#111111",
      dot: "#14B8A6"
    },
    {
      name: "blue",
      bg: "#E8EFFF",
      ink: "#111111",
      dot: "#1F5AE0"
    },
    {
      name: "yellow",
      bg: "#FFF3C4",
      ink: "#111111",
      dot: "#FFD23F"
    },
    {
      name: "coral",
      bg: "#FFE7E3",
      ink: "#111111",
      dot: "#FF6B5E"
    },
    {
      name: "lilac",
      bg: "#EEE9FF",
      ink: "#111111",
      dot: "#7A5AF8"
    },
    {
      name: "slate",
      bg: "#ECEFF5",
      ink: "#111111",
      dot: "#5B6B8C"
    }
  ]
} as const;

export type Veedu = typeof veedu;
export type VeeduColor = keyof typeof veedu.color;
export type VeeduTextStyle = keyof typeof veedu.font.scale;

/** Stable tint for a family: pass the family index (order created) or any integer hash of its id. */
export const familyTint = (index: number) => veedu.familyTints[Math.abs(index) % veedu.familyTints.length];

export default veedu;
