import { View } from 'react-native';

/**
 * Small icons drawn with Views, so the app needs no icon or SVG library yet.
 * Each takes the current text colour. Always pair an icon with words (spec 6.2).
 */
export function HomeIcon({ color, size = 18 }: { color: string; size?: number }) {
  const roof = size * 0.5;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: roof,
          borderRightWidth: roof,
          borderBottomWidth: roof * 0.8,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
        }}
      />
      <View style={{ width: size * 0.7, height: size * 0.45, backgroundColor: color }} />
    </View>
  );
}

export function SearchIcon({ color, size = 24 }: { color: string; size?: number }) {
  const r = size * 0.62;
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: size * 0.08, top: size * 0.08, width: r, height: r, borderRadius: r, borderWidth: 2.4, borderColor: color }} />
      <View
        style={{
          position: 'absolute',
          width: size * 0.38,
          height: 2.6,
          backgroundColor: color,
          left: size * 0.55,
          top: size * 0.76,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}

export function FamilyIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 }}>
      {[0.5, 0.4].map((s, i) => (
        <View key={i} style={{ alignItems: 'center' }}>
          <View style={{ width: size * s * 0.55, height: size * s * 0.55, borderRadius: size, borderWidth: 2, borderColor: color }} />
          <View style={{ width: size * s, height: size * s * 0.6, borderTopLeftRadius: size, borderTopRightRadius: size, borderWidth: 2, borderBottomWidth: 0, borderColor: color }} />
        </View>
      ))}
    </View>
  );
}

export function DatesIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'flex-end' }}>
      <View style={{ height: size * 0.8, borderWidth: 2, borderColor: color, borderRadius: 2, borderTopWidth: 5 }} />
    </View>
  );
}
