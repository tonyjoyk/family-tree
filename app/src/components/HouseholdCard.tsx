import { Pressable, View } from 'react-native';

import type { HouseholdModel } from '@/kinship';
import { useTheme } from '@/theme';

import { PersonCard } from './PersonCard';
import { Txt } from './Txt';

/**
 * Household card on Home (P3): one border, the blood relative and their spouse
 * as full rows, then "See Achachan's family, 7 people", which re-centres on
 * the blood relative. No children and no hint lines on Home.
 */
export function HouseholdCard({ household, onOpen }: { household: HouseholdModel; onOpen: (personId: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ borderWidth: t.border.hair, borderColor: t.color.border, borderRadius: t.radius, marginBottom: 12, backgroundColor: t.color.background }}>
      {household.rows.map((row, i) => (
        <View key={row.personId} style={i > 0 ? { borderTopWidth: 1, borderTopColor: t.color.divider } : undefined}>
          <PersonCard card={row} bare onPress={onOpen} />
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpen(household.headId)}
        style={({ pressed }) => ({
          minHeight: t.target,
          justifyContent: 'center',
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderTopWidth: t.border.hair,
          borderTopColor: t.color.border,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Txt variant="body" bold underline>
          {household.seeLabel}
        </Txt>
      </Pressable>
    </View>
  );
}
