import { View } from 'react-native';

import { countText } from '@/beta/model/familyPage';
import { cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { homeFamily } from '@/beta/model/me';
import { namedLine } from '@/beta/model/who';
import { useVeedu } from '@/theme/veedu';

import { Screen, TopBar, useDocumentTitle } from '../ui/chrome';
import { Avatar, Button, Phrases, TextLink, Txt } from '../ui/kit';
import type { TreeCtx } from './common';

/**
 * The welcome page (your-families-step1.md, 5.1; frames `e1-welcome`, `r4-welcome`): the first time
 * a tree is opened on a phone, and for a link for one person ("For Rosa") while the phone does not
 * know who is looking. One black button; for a link for one person, "I'm not Rosa" under it.
 * Shown in Home's place, at `/t/<key>`.
 */
export function Welcome({ ctx, named, onOpen, onNotMe }: { ctx: TreeCtx; named: string | null; onOpen: () => void; onNotMe: () => void }) {
  const t = useVeedu();
  const { index, state } = ctx;
  const treeName = state.view!.tree.name;
  const title = `${familyLabel(treeName)}\u00A0tree`;
  useDocumentTitle(familyLabel(treeName));
  const person = named ? index.get(named) : undefined;
  const home = homeFamily(index, treeName);
  const people = index.people.filter((p) => !p.isPlaceholder).length;
  const line = (person && namedLine(index, person)) ?? countText(people);
  const meta = (text: string, phrases = false) => (
    <Txt variant="meta" color={t.color.inkMuted} style={[{ textAlign: 'center' }, { overflowWrap: 'anywhere' } as object]}>
      {/* Who she is breaks after the dot first, as a person row's second line (UX audit 4). */}
      {phrases ? <Phrases line={text} /> : text}
    </Txt>
  );
  return (
    <Screen top={<TopBar />}>
      <View style={{ alignItems: 'center', paddingTop: 40 }}>
        <Avatar name={home?.name ?? treeName} tintIndex={home ? index.families.indexOf(home) : -1} size={88} square radius={20} />
        <View style={{ marginTop: 20, alignItems: 'stretch', alignSelf: 'stretch', gap: 4 }}>
          {person ? meta(`For ${person.calledName}`) : null}
          <Txt variant="title" accessibilityRole="header" aria-level={1} style={[{ textAlign: 'center' }, { overflowWrap: 'anywhere' } as object]}>
            {title}
          </Txt>
          {meta(line, true)}
        </View>
      </View>
      <View style={{ marginTop: 32 }}>
        <Button label={`Open the ${cleanFamilyName(treeName)} tree`} onPress={onOpen} />
      </View>
      {person ? (
        <View style={{ marginTop: 8, alignItems: 'center' }}>
          <TextLink variant="body" label={`I'm not ${person.calledName}`} onPress={onNotMe} style={{ alignSelf: 'center' }} />
        </View>
      ) : null}
    </Screen>
  );
}
