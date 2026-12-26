import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

/**
 * Buttons use verbs ("View or edit details", "Save"). One primary (filled)
 * button per screen. `inverse` is the outlined button on the dark centre block.
 */
export function Button({
  label,
  onPress,
  kind = 'secondary',
  inverse,
  small,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary';
  inverse?: boolean;
  small?: boolean;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const filled = kind === 'primary';
  // On the dark centre block: filled is light with dark text, outlined is dark with a light border.
  const bg = inverse ? (filled ? t.color.focusText : t.color.focusBackground) : filled ? t.color.primaryBackground : t.color.background;
  const fg = inverse ? (filled ? t.color.focusBackground : t.color.focusText) : filled ? t.color.primaryText : t.color.text;
  const border = inverse ? t.color.focusText : t.color.border;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          minHeight: small ? t.targetSmall : t.target,
          borderRadius: t.radius,
          borderColor: border,
          borderWidth: t.border.strong,
          backgroundColor: bg,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Txt variant={small ? 'body' : 'large'} bold color={fg} style={{ textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, width: '100%' },
});
