import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

/**
 * Photo, or the initial on grey, or the dashed silhouette for a placeholder.
 * `inverse` is for the centre block (light border on dark).
 */
export function Avatar({
  initial,
  photoUri,
  placeholder,
  size,
  inverse,
}: {
  initial: string;
  photoUri?: string;
  placeholder?: boolean;
  size: number;
  inverse?: boolean;
}) {
  const t = useTheme();
  const border = inverse ? t.color.focusText : t.color.border;
  const base = { width: size, height: size, borderRadius: size / 2, borderColor: border };
  if (placeholder) {
    const fg = inverse ? t.color.focusText : t.color.text;
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, base, { borderWidth: 2, borderStyle: 'dashed', backgroundColor: inverse ? t.color.focusBackground : t.color.background }]}>
        {/* Silhouette: head and shoulders */}
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: size * 0.26, height: size * 0.26, borderRadius: size, backgroundColor: fg }} />
          <View style={{ width: size * 0.46, height: size * 0.2, borderTopLeftRadius: size, borderTopRightRadius: size, backgroundColor: fg, marginTop: size * 0.03 }} />
        </View>
      </View>
    );
  }
  if (photoUri) {
    return <Image source={{ uri: photoUri }} style={[base, { borderWidth: 2 }]} contentFit="cover" accessibilityIgnoresInvertColors />;
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, base, { borderWidth: 1, backgroundColor: t.color.photoFill }]}>
      <Txt bold style={{ fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.44), color: t.color.text }}>
        {initial}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
