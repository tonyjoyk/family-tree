import { Text, type TextProps, type TextStyle } from 'react-native';

import { lh, useTheme, type ThemeTokens } from '@/theme';

export type TxtVariant = 'display' | 'name' | 'large' | 'body' | 'secondary' | 'tag';

/**
 * The only text component. Sizes come from the theme type scale.
 * Font scaling is always on (never set allowFontScaling={false}).
 */
export function Txt({
  variant = 'body',
  bold,
  underline,
  color,
  style,
  ...rest
}: TextProps & { variant?: TxtVariant; bold?: boolean; underline?: boolean; color?: string }) {
  const t = useTheme();
  return <Text {...rest} style={[textStyle(t, variant, bold, underline, color), style]} />;
}

export function textStyle(t: ThemeTokens, variant: TxtVariant, bold?: boolean, underline?: boolean, color?: string): TextStyle {
  const size = t.size[variant === 'secondary' ? 'secondary' : variant];
  const isBold = bold ?? (variant === 'display' || variant === 'name' || variant === 'tag');
  return {
    fontFamily: t.font.family,
    fontSize: size,
    lineHeight: lh(t, size),
    fontWeight: isBold ? t.font.bold : t.font.regular,
    color: color ?? t.color.text,
    textDecorationLine: underline ? 'underline' : 'none',
  };
}
