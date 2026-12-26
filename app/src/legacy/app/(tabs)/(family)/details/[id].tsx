import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Body, Button, Screen, TopBar, Txt } from '@/components';
import { callLine, displayName, lineWithAge } from '@/kinship';
import { personHref } from '@/navigation/trail';
import { useFamily } from '@/store';
import { useTheme } from '@/theme';

/**
 * Details (A7, D6, E2). STUB.
 *
 * Done here: the identity header and the "How you are related" chain, both
 * straight from the relations table.
 *
 * TODO(details), for the screen builder, per spec 2.2 and 3.4:
 * - Section cards in order: Names, How you are related, Dates, Family; for an
 *   in-memory person the Dates card comes first (E2).
 * - EDIT and + ADD links that open one-fact sheets (D7); save with
 *   `repo.updatePerson(id, patch)` and set the saved line with
 *   `setSavedLine("Saved. Chikku's birthday is 14 August 2021.")`.
 * - "You call him Kunjoottan (by his name)" when `callLine(...).byName`.
 * - The P13 row "Annu calls him / Kochachan" when the term is `spouseCalls`.
 * - Photo sheet (D8), "Add her name" sheet for placeholders (P11).
 * - "Remove this person" link and the D9 confirmation; `repo.removePerson(id)`.
 * - Sticky primary button "Show his family".
 */
export default function DetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { graph, relations } = useFamily();
  const t = useTheme();
  const person = graph.get(String(id));
  const rel = person ? relations.get(person.id) : undefined;
  if (!person || !rel) {
    return (
      <Screen>
        <TopBar title="Not found" showBack />
      </Screen>
    );
  }
  const call = callLine(person, rel.term);
  return (
    <Screen>
      <TopBar title={displayName(person)} showBack />
      <Body>
        <View style={{ paddingVertical: 12, paddingHorizontal: 8 }}>
          <Txt variant="display">{displayName(person)}</Txt>
          {call ? (
            <Txt variant="large">
              {call.lead}{' '}
              <Txt variant="large" bold>
                {call.word}
              </Txt>
            </Txt>
          ) : null}
          <Txt variant="body">{rel.isSelf ? 'This is you' : lineWithAge(rel)}</Txt>
        </View>
        {rel.chain.length ? (
          <View style={{ borderWidth: 1, borderColor: t.color.border, borderRadius: t.radius, marginVertical: 12 }}>
            <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: t.color.border }}>
              <Txt variant="body" bold accessibilityRole="header">
                How you are related
              </Txt>
            </View>
            {rel.chain.map((step, i) => (
              <View key={step.personId} style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8, minHeight: t.targetSmall, alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: t.color.divider }}>
                <Txt variant="secondary" bold style={{ width: 24 }}>
                  {i + 1}
                </Txt>
                <Txt variant="secondary" style={{ flex: 1 }}>
                  {step.text},{' '}
                  <Txt variant="body" bold>
                    {step.word}
                  </Txt>
                </Txt>
              </View>
            ))}
          </View>
        ) : null}
        <Txt variant="secondary" style={{ marginVertical: 12 }}>
          More details and editing are coming next.
        </Txt>
        <Button
          kind="primary"
          label={`Show ${person.gender === 'female' ? 'her' : person.gender === 'male' ? 'his' : 'their'} family`}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(personHref(person.id)))}
        />
      </Body>
    </Screen>
  );
}
