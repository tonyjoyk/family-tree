import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Avatar, Body, Screen, Txt } from '@/components';
import { displayName, initialOf, TERM_PACKS } from '@/kinship';
import { useFamily } from '@/store';
import { useTheme } from '@/theme';

/**
 * "Who is using the app?" (F1). Working, but plain.
 *
 * Done: the list of people who have used this phone plus the current viewer's
 * household (living, named, at most 7), the current row marked, and the switch
 * (Home then shows "Now showing Mariakutty's family.").
 *
 * Also here for now: "Words for relatives", the term pack for this phone
 * (kinship/packs). It belongs on a settings screen once there is one.
 *
 * TODO(who-is-using), for the screen builder: the bottom-sheet look (F1),
 * the full-page version at 200% text (G3), and "Someone else. Search for your
 * name." (opens Search in a pick-a-person mode).
 */
export default function WhoIsUsing() {
  const { graph, viewerId, recentViewerIds, setViewer, termPack, setTermPack } = useFamily();
  const t = useTheme();
  const household = [...graph.spousesOf(viewerId), ...graph.childrenOf(viewerId), ...graph.parentsOf(viewerId), ...graph.siblingsOf(viewerId)];
  const ids = [...new Set([viewerId, ...recentViewerIds, ...household.map((p) => p.id)])]
    .map((id) => graph.get(id))
    .filter((p): p is NonNullable<typeof p> => !!p && !!p.calledName && p.lifeStatus !== 'inMemory')
    .slice(0, 7);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 56, borderBottomWidth: 1, borderBottomColor: t.color.border }}>
        <Txt variant="name" accessibilityRole="header" style={{ flex: 1 }}>
          Who is using the app?
        </Txt>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ minHeight: t.targetSmall, justifyContent: 'center' }}>
          <Txt variant="secondary" bold underline>
            Close
          </Txt>
        </Pressable>
      </View>
      <Body>
        <Txt variant="secondary" style={{ marginTop: 12, marginHorizontal: 8 }}>
          This phone is shared. Tap your name. The app shows the family from your side.
        </Txt>
        {ids.map((p) => {
          const current = p.id === viewerId;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${displayName(p)}. ${current ? 'Using the app now' : p.legalName ?? ''}`}
              accessibilityState={{ selected: current }}
              onPress={async () => {
                if (!current) await setViewer(p.id);
                router.back();
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: t.target, paddingVertical: 8, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: t.color.divider }}>
              <Avatar initial={initialOf(p)} photoUri={p.photoUri} size={t.avatar.card} />
              <View style={{ flex: 1 }}>
                <Txt variant="large" bold>
                  {displayName(p)}
                </Txt>
                <Txt variant="secondary" bold={current}>
                  {current ? 'Using the app now' : p.legalName ?? ''}
                </Txt>
              </View>
            </Pressable>
          );
        })}

        <Txt variant="name" accessibilityRole="header" style={{ marginTop: 24, marginHorizontal: 8 }}>
          Words for relatives
        </Txt>
        <Txt variant="secondary" style={{ marginTop: 4, marginHorizontal: 8, marginBottom: 8 }}>
          How the app says what you call each person. Only on this phone.
        </Txt>
        {TERM_PACKS.map((pack) => {
          const current = pack.id === termPack.id;
          return (
            <Pressable
              key={pack.id}
              accessibilityRole="radio"
              accessibilityLabel={`${pack.name}. ${pack.description}`}
              accessibilityState={{ checked: current }}
              onPress={() => (current ? undefined : setTermPack(pack.id))}
              style={{ minHeight: t.target, paddingVertical: 8, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: t.color.divider, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View
                style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: t.color.text, alignItems: 'center', justifyContent: 'center' }}>
                {current ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: t.color.text }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="large" bold>
                  {pack.name}
                </Txt>
                <Txt variant="secondary">{pack.description}</Txt>
              </View>
            </Pressable>
          );
        })}
      </Body>
    </Screen>
  );
}
