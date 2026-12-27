import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { relationsFor } from '@/beta/model/edits';
import { addRelativeLine, birthFamilyId, cap, displayName, familyLabel, familyRows, headerRelationLine, nameInLabel, NO_FAMILY_YET, otherFamilies, personDetails, roleLine, spouseWord, type RelativeKind } from '@/beta/model/labels';
import type { Person } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { addHref, editHref, familyHref, goBack, goFamilies, howHref, parseTrail, treeHref, useTrail, type Crumb } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, TopBar, Trail, type TrailItem } from '../ui/chrome';
import { Avatar, Breakable, Button, Detail, GroupHeader, Muted, PersonRow, Tag, TextLink, Txt } from '../ui/kit';
import { Sheet, SheetRow } from '../ui/overlay';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/**
 * S3 Person page (approved 27 Dec 2026, wireframes in design/wireframes/profile-page): a page you
 * read, so no black button (RULES.md 1.1). Reading order (4.5): who (name, how they are related,
 * family, then their own details), the not-linked panel, the relatives, the add row, the families.
 * Edit is in the top bar; Remove is at the foot of the Edit form (2.4).
 */
export function PersonScreen() {
  return <TreeGate>{(ctx) => <PersonPage {...ctx} />}</TreeGate>;
}

const REL_LABEL: Record<string, string> = {
  father: 'Father',
  mother: 'Mother',
  wife: 'Wife',
  husband: 'Husband',
  son: 'Son',
  daughter: 'Daughter',
  brother: 'Brother',
  sister: 'Sister',
};

function PersonPage({ treeKey: key, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const large = t.textScale >= 1.5;
  const id = useParam('id') ?? '';
  const trail = parseTrail(useParam('trail'));
  const nav = useTrail(key, trail, { kind: 'p', id });
  const [relOpen, setRelOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const today = getToday();
  const p = index.get(id);

  if (!p) {
    return (
      <Screen top={<TopBar left="back" onLeft={() => goBack(treeHref(key))} />} tabs={<TabBar treeKey={key} active="families" />}>
        <View style={{ paddingTop: 48, gap: 20 }}>
          <Txt variant="heading" accessibilityRole="header">
            This person is no longer in the tree.
          </Txt>
          <Button label="Go to Families" onPress={() => goFamilies(key)} />
        </View>
      </Screen>
    );
  }
  if (p.isPlaceholder) return <BadLink text="This person is no longer in the tree." />;

  const name = displayName(p);
  /** In action labels and sentences: "Edit Joy's details"; "Edit this person's details" when no name was added. */
  const who = nameInLabel(p);
  const famId = birthFamilyId(index, p);
  const fam = index.family(famId);
  const tint = tintIndexOf(index, famId);
  // Added from a family and not linked to anyone there yet: the grey panel (RULES.md 3.1).
  const other = otherFamilies(index, p);
  const notLinkedFamily = other.notLinked ? index.family(other.notLinked) : undefined;
  const families = familyRows(index, p);
  const relationLine = headerRelationLine(index, p);
  const details = personDetails(p, today);

  // Trail crumbs before this page.
  const crumbLabel = (c: Crumb) => (c.kind === 'f' ? (c.id === 'none' ? 'No family yet' : familyLabel(index.family(c.id)?.name ?? 'Family')) : index.get(c.id)?.calledName ?? '…');
  const items: TrailItem[] = trail.map((c, i) => ({ key: `${c.kind}${c.id}`, label: crumbLabel(c), onPress: () => nav.openCrumb(i) }));

  // Relatives, in the spec's order.
  const parents = index.parents(p);
  const spouses = index.spouses(p).filter((s) => !s.isPlaceholder);
  const children = index.children(p).filter((c) => !c.isPlaceholder);
  const siblings = index.siblings(p).filter((s) => !s.isPlaceholder);
  const none = parents.length + spouses.length + children.length + siblings.length === 0;

  const row = (r: Person, kind: RelativeKind, i: number) => {
    const ph = !!r.isPlaceholder;
    return (
      <PersonRow
        key={r.id}
        name={displayName(r)}
        line={roleLine(index, p, r, kind, today)}
        tintIndex={tintIndexOf(index, r.familyId)}
        inMemory={r.inMemory}
        placeholder={ph}
        divider={i > 0}
        onPress={ph ? undefined : () => nav.openPerson(r.id)}
        action={
          ph ? (
            <TextLink label={p.fatherId === r.id ? 'Add his name' : 'Add the name'} accessibilityLabel={`Add the name of ${who}'s ${p.fatherId === r.id ? 'father' : 'parent'}`} onPress={() => router.push(editHref(key, r.id))} />
          ) : undefined
        }
      />
    );
  };
  const section = (title: string, list: Person[], kind: RelativeKind): ReactNode =>
    list.length ? (
      <View key={title}>
        <GroupHeader title={title} />
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>{list.map((r, i) => row(r, kind, i))}</View>
      </View>
    ) : null;
  const spouseTitle = spouses.length === 1 ? cap(spouseWord(spouses[0])) : 'Husband or wife';

  const overwritten = state.overwritten.includes(p.id) && state.overwrittenAt && Date.now() - state.overwrittenAt < 60000;

  const relations = relationsFor(index, p);

  return (
    <Screen
      top={
        <TopBar
          left="back"
          onLeft={() => goBack(trail.length ? familyHref(key, famId) : treeHref(key))}
          right="edit"
          rightText="Edit"
          rightLabel={`Edit ${who}'s details`}
          onRight={() => router.push(editHref(key, p.id))}
        />
      }
      status={status}
      tabs={<TabBar treeKey={key} active="families" />}>
      <Trail onFamilies={() => goFamilies(key)} items={items} current={name} onMore={() => setHowOpen(true)} />
      {overwritten ? (
        <View style={{ backgroundColor: t.color.warnTint, borderRadius: t.radius.card, padding: 14, marginTop: 4 }} accessibilityLiveRegion="polite">
          <Txt variant="meta">{`Someone else also changed ${who} while you were editing. Both changes were kept; where you both changed the same detail, yours was saved.`}</Txt>
        </View>
      ) : null}

      {/* Who: plain text, no links (DESIGN.md, Person heading). At 150% text and up the avatar sits above the name (8.3). */}
      <View style={{ flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: large ? 12 : 16, marginTop: 12 }}>
        <Avatar name={name} tintIndex={tint} size={72} />
        <View style={large ? { alignSelf: 'stretch' } : { flex: 1, minWidth: 0 }}>
          <Txt variant="display" accessibilityRole="header" aria-level={1} style={{ overflowWrap: 'anywhere' } as object}>
            <Breakable>{name}</Breakable>
          </Txt>
          {p.inMemory ? (
            <View style={{ flexDirection: 'row', marginTop: 4 }}>
              <Tag kind="memory" />
            </View>
          ) : null}
          {relationLine ? (
            <Txt variant="body" weight="medium" style={{ marginTop: 2, overflowWrap: 'anywhere' } as object}>
              <Breakable>{relationLine}</Breakable>
            </Txt>
          ) : null}
          <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 2, overflowWrap: 'anywhere' } as object}>
            <Breakable>{fam ? familyLabel(fam.name) : NO_FAMILY_YET}</Breakable>
          </Txt>
        </View>
      </View>

      {/* Their own details, part of the heading: one line each, 16 below, 4 apart. Not added yet: left out. */}
      {details.length || !fam ? (
        <View style={{ marginTop: 16, gap: 4 }}>
          {details.map((d) => (
            <Detail key={d.key} icon={d.icon} label={d.label} value={d.value} />
          ))}
          {!fam ? (
            <Detail icon="home">
              <TextLink label="Add family" accessibilityLabel={`Add ${who}'s family`} variant="body" onPress={() => router.push(editHref(key, p.id))} />
            </Detail>
          ) : null}
        </View>
      ) : null}

      {notLinkedFamily ? (
        // A status they may act on later: grey panel; its outlined button is the only button on the page (RULES.md 1.2, 3.1, 3.3).
        <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, padding: 16, marginTop: 24 }}>
          <Txt variant="body">{`${cap(who)} is not linked to anyone in the ${familyLabel(notLinkedFamily.name)} yet.`}</Txt>
          <View style={{ marginTop: 12 }}>
            <Button kind="secondary" icon="link" label={`Link ${who} to the ${familyLabel(notLinkedFamily.name)}`} onPress={() => router.push(howHref(key, p.id, notLinkedFamily.id, 'person'))} />
          </View>
        </View>
      ) : null}

      {section('Parents', parents, 'parent')}
      {section(spouseTitle, spouses, 'spouse')}
      {section('Children', children, 'child')}
      {section('Brothers and sisters', siblings, 'sibling')}
      {none ? (
        <View>
          <GroupHeader title="Relatives" />
          <Muted style={{ marginTop: 4 }}>No relatives added yet.</Muted>
        </View>
      ) : null}

      {/* The add row closes the relatives (RULES.md 5.4): a hairline 16 below the last relative, or 8 under "No relatives added yet." */}
      {none ? null : <View style={{ height: 1, backgroundColor: t.color.hairline, marginTop: 16 }} />}
      <View style={{ marginHorizontal: -t.space.gutter, marginTop: none ? 8 : 0 }}>
        <PersonRow
          icon="plus"
          name="Add a relative"
          line={addRelativeLine(relations)}
          tintIndex={-1}
          accessibilityLabel={`Add a relative to ${who}`}
          onPress={() => setRelOpen(true)}
        />
      </View>

      {families.length ? (
        <View>
          <GroupHeader title="Families" />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
            {families.map((f, i) => {
              const label = familyLabel(index.family(f.id)?.name ?? '');
              return <PersonRow key={f.id} square name={label} line={f.line} tintIndex={tintIndexOf(index, f.id)} divider={i > 0} onPress={() => nav.openFamily(f.id)} />;
            })}
          </View>
        </View>
      ) : null}

      <Sheet visible={relOpen} title={`Add to ${who}'s family`} onClose={() => setRelOpen(false)}>
        {relations.map((rel) => (
          <SheetRow
            key={rel}
            title={REL_LABEL[rel]}
            sub={`${cap(who)}'s ${rel}`}
            onPress={() => {
              setRelOpen(false);
              router.push(addHref(key, { anchor: p.id, relation: rel }));
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={howOpen} title="How you got here" onClose={() => setHowOpen(false)}>
        <SheetRow
          title="Families"
          onPress={() => {
            setHowOpen(false);
            goFamilies(key);
          }}
        />
        {items.map((it) => (
          <SheetRow
            key={it.key}
            title={it.label}
            onPress={() => {
              setHowOpen(false);
              it.onPress();
            }}
          />
        ))}
        <SheetRow title={name} current onPress={() => setHowOpen(false)} />
      </Sheet>
    </Screen>
  );
}
