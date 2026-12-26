import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

/** Bordered text tag: "In memory", "Married in, from the Chiramel family", or the inverse NEW tag. */
export function Tag({ label, inverse, filled }: { label: string; inverse?: boolean; filled?: boolean }) {
  const t = useTheme();
  const fg = inverse ? t.color.focusText : t.color.text;
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderWidth: 1.5,
        borderColor: fg,
        borderRadius: t.radius,
        paddingHorizontal: 8,
        paddingVertical: 1,
        backgroundColor: filled ? t.color.text : 'transparent',
      }}>
      <Txt variant="secondary" bold color={filled ? t.color.background : fg} style={{ lineHeight: 20 }}>
        {label}
      </Txt>
    </View>
  );
}
