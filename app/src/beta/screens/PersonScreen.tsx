import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ageOn, ageText, formatDateWords, isRoughAge, parsePartial } from '@/beta/model/dates';
import { relationsFor, removalImpact, removePersonEdits } from '@/beta/model/edits';
import { birthFamilyId, cap, displayName, familyLabel, headerRelationLine, roleLine, spouseWord, type RelativeKind } from '@/beta/model/labels';
import type { Person } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { addHref, editHref, familyHref, goBack, goFamilies, parseTrail, treeHref, useTrail, type Crumb } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, TopBar, Trail, type TrailItem } from '../ui/chrome';
import { Avatar, Button, Fact, GroupHeader, Muted, PersonRow, Tag, TextLink, Txt } from '../ui/kit';
import { Confirm, Sheet, SheetRow } from '../ui/overlay';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/** S3 Person page. */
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

function PersonPage({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const id = useParam('id') ?? '';
  const trail = parseTrail(useParam('trail'));
  const nav = useTrail(key, trail, { kind: 'p', id });
  const [relOpen, setRelOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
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
  const famId = birthFamilyId(index, p);
  const fam = index.family(famId);
  const tint = tintIndexOf(index, famId);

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
        isNew={state.newIds.has(r.id)}
        inMemory={r.inMemory}
        placeholder={ph}
        divider={i > 0}
        onPress={ph ? undefined : () => nav.openPerson(r.id)}
        action={
          ph ? (
            <TextLink label={p.fatherId === r.id ? 'Add his name' : 'Add the name'} accessibilityLabel={`Add the name of ${name}'s ${p.fatherId === r.id ? 'father' : 'parent'}`} onPress={() => router.push(editHref(key, r.id))} />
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

  // Facts.
  const birth = parsePartial(p.birthDate);
  const age = ageText(p, today);
  let birthFact: { label: string; value: string } | null = null;
  if (isRoughAge(p)) birthFact = { label: 'Age', value: p.inMemory ? 'Age not added' : `About ${ageOn(p, today)} years old` };
  else if (birth.year != null || birth.month != null) birthFact = { label: birth.day != null ? 'Birthday' : 'Born', value: [formatDateWords(p.birthDate ?? undefined), age].filter(Boolean).join(' · ') };

  const impact = removalImpact(state.view!, p.id);
  const stays = [
    impact.spouses.length ? `${name}'s ${impact.spouses.length === 1 ? spouseWord(impact.spouses[0]) : 'husband or wife'}` : null,
    impact.children.length ? `${impact.children.length} ${impact.children.length === 1 ? 'child' : 'children'}` : null,
  ].filter(Boolean);
  const removeBody = stays.length
    ? `${stays.join(' and ')} ${stays.length > 1 || impact.spouses.length > 1 || impact.children.length > 1 ? 'stay' : 'stays'} in the tree, but will no longer be linked to ${name}. It cannot be undone.`
    : `This removes ${name} for everyone. It cannot be undone.`;

  const overwritten = state.overwritten.includes(p.id) && state.overwrittenAt && Date.now() - state.overwrittenAt < 60000;

  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack(trail.length ? familyHref(key, famId) : treeHref(key))} />} status={status} tabs={<TabBar treeKey={key} active="families" />}>
      <Trail onFamilies={() => goFamilies(key)} items={items} current={name} onMore={() => setHowOpen(true)} />
      {overwritten ? (
        <View style={{ backgroundColor: t.color.warnTint, borderRadius: t.radius.card, padding: 14, marginTop: 4 }} accessibilityLiveRegion="polite">
          <Txt variant="meta">{`Someone else also changed ${name} while you were editing. Both changes were kept; where you both changed the same detail, yours was saved.`}</Txt>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 }}>
        <Avatar name={name} tintIndex={tint} size={72} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="display" accessibilityRole="header" aria-level={1} style={{ overflowWrap: 'anywhere' } as object}>
            {name}
          </Txt>
          {p.inMemory ? (
            <View style={{ flexDirection: 'row', marginTop: 4 }}>
              <Tag kind="memory" />
            </View>
          ) : null}
          {headerRelationLine(index, p) ? (
            <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 2 }}>
              {headerRelationLine(index, p)}
            </Txt>
          ) : null}
          {/* Its own line, so the link is a full 48 px target at any text size (QA walkthrough issue 12). */}
          {fam ? (
            <TextLink label={familyLabel(fam.name)} onPress={() => nav.openFamily(fam.id)} />
          ) : (
            <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 2 }}>
              Family not added
            </Txt>
          )}
        </View>
      </View>

      <View style={{ marginTop: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.color.hairline }}>
        {(() => {
          const facts: ReactNode[] = [];
          if (p.legalName)
            facts.push(
              <Fact key="full" icon="people" label="Full name" first={facts.length === 0}>
                {p.legalName}
              </Fact>,
            );
          if (birthFact)
            facts.push(
              <Fact key="birth" icon="cake" label={birthFact.label} first={facts.length === 0}>
                {birthFact.value}
              </Fact>,
            );
          if (p.inMemory)
            facts.push(
              <Fact key="mem" icon="lamp" label="In memory" first={facts.length === 0}>
                {p.deathDate ? `Ormma: ${formatDateWords(p.deathDate)}` : 'Ormma day not added'}
              </Fact>,
            );
          if (!fam)
            facts.push(
              <Fact key="fam" icon="home" label="Family" first={facts.length === 0}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Txt variant="body" weight="medium">
                    Family not added
                  </Txt>
                  <TextLink label="Add family" accessibilityLabel={`Add ${name}'s family`} onPress={() => router.push(editHref(key, p.id))} />
                </View>
              </Fact>,
            );
          if (!facts.length)
            facts.push(
              <Fact key="none" icon="cake" label="Birthday" first>
                Not added yet
              </Fact>,
            );
          return facts;
        })()}
      </View>

      <View style={{ marginTop: 16 }}>
        <Button kind="secondary" icon="edit" label={`Edit ${name}'s details`} onPress={() => router.push(editHref(key, p.id))} />
      </View>

      {section('Parents', parents, 'parent')}
      {section(spouseTitle, spouses, 'spouse')}
      {section('Children', children, 'child')}
      {section('Brothers and sisters', siblings, 'sibling')}
      {none ? (
        <Muted style={{ marginTop: 24 }}>No relatives added yet.</Muted>
      ) : null}

      <View style={{ marginTop: 20 }}>
        <Button icon="plus" label="Add a relative" accessibilityLabel={`Add a relative of ${name}`} onPress={() => setRelOpen(true)} />
      </View>
      <View style={{ marginTop: 12, alignItems: 'center' }}>
        <Button kind="danger" label={`Remove ${name} from the tree`} onPress={() => setRemoving(true)} />
      </View>

      <Sheet visible={relOpen} title={`Add to ${name}'s family`} onClose={() => setRelOpen(false)}>
        {relationsFor(index, p).map((rel) => (
          <SheetRow
            key={rel}
            title={REL_LABEL[rel]}
            sub={`${name}'s ${rel}`}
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

      <Confirm
        visible={removing}
        title={`Remove ${name} from the tree?`}
        body={removeBody}
        confirmLabel={`Remove ${name}`}
        cancelLabel={`Keep ${name}`}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          store.apply(removePersonEdits(state.view!, p.id));
          store.showFlash(`Removed ${name} from the tree.`);
          goBack(fam ? familyHref(key, fam.id) : treeHref(key));
        }}
      />
    </Screen>
  );
}
