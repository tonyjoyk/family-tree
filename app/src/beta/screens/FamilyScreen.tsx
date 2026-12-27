import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { childrenFamilies, countText, familyCount, memberLine, threadView, unnamedLine, type ChildrenRow as ChildrenRowData, type ThreadRow } from '@/beta/model/familyPage';
import { birthFamilyId, childWord, cleanFamilyName, familyLabel, NAME_NOT_ADDED } from '@/beta/model/labels';
import { useVeedu } from '@/theme/veedu';

import { addHref, editHref, goBack, NO_FAMILY, parseTrail, treeHref, useTrail } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Button, ChildrenRow, GroupHeader, Muted, PersonRow, SvgPicture, TextLink, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';
import { ILLO_EMPTY } from '../ui/svgs';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/**
 * Thread lines (Concept 4, approved 27 Dec 2026; RULES.md 5.5, DESIGN.md "Thread line"): each step
 * in is `step` wide and a parent's line runs down at their avatar's centre. Narrow screens (under
 * 360) step 24 and draw the line 16 in, left of the child's avatar. At 150% text and up there are
 * no lines and no steps: the same order as a plain list, so names keep their width (8.3).
 */
function useThreadLayout(): { flat: boolean; step: number; lineX: (level: number) => number } {
  const t = useVeedu();
  const { width } = useWindowDimensions();
  const flat = t.textScale >= 1.5;
  const step = width < 360 ? 24 : 32;
  return { flat, step, lineX: (level) => t.space.gutter + level * step + Math.min(24, step - 8) };
}

/** S2 Family page. */
export function FamilyScreen() {
  return <TreeGate>{(ctx) => <Family {...ctx} />}</TreeGate>;
}

function Family({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const idParam = useParam('id') ?? NO_FAMILY;
  const trail = parseTrail(useParam('trail'));
  const familyId = idParam === NO_FAMILY ? null : idParam;
  const family = index.family(familyId);
  const nav = useTrail(key, trail, { kind: 'f', id: idParam });
  const layout = useThreadLayout();
  const [renaming, setRenaming] = useState(false);
  const [kids, setKids] = useState<ChildrenRowData | null>(null);
  const today = getToday();

  if (familyId && !family) return <BadLink text="This family is no longer in the tree." />;

  const title = family ? familyLabel(family.name) : 'No family yet';
  const count = familyCount(index, familyId);
  // One fixed order, eldest generation at the top (Tony, 27 Dec 2026; the sort switch is gone).
  const sections = threadView(index, familyId, { maxDepth: layout.flat ? Infinity : undefined });
  const pageTint = tintIndexOf(index, familyId);

  const indentOf = (tr: ThreadRow) => (layout.flat ? 0 : tr.depth * layout.step);
  const renderRow = (tr: ThreadRow, i: number): ReactNode => {
    const row = tr.row;
    const indent = indentOf(tr);
    if (row.kind === 'children') {
      const names = row.children.map((c) => c.calledName).join(', ');
      const fams = childrenFamilies(index, row);
      return <ChildrenRow names={names} family={fams} indent={indent} accessibilityLabel={`Children: ${names}. ${fams}. Opens ${row.parent.calledName}'s children.`} onPress={() => setKids(row)} />;
    }
    if (row.kind === 'unnamed') {
      // Brothers and sisters added without their parent's name: the row heads their line and opens "Add the name".
      const line = unnamedLine(row);
      const his = row.person.gender === 'f' ? 'her' : 'his';
      return (
        <PersonRow
          name={NAME_NOT_ADDED}
          line={line}
          tintIndex={-1}
          placeholder
          indent={indent}
          divider={layout.flat && i > 0}
          accessibilityLabel={`${NAME_NOT_ADDED}. ${line}. Add ${his} name.`}
          onPress={() => router.push(editHref(key, row.person.id))}
        />
      );
    }
    const p = row.person;
    return (
      <PersonRow
        name={p.calledName}
        line={memberLine(index, row, familyId, today)}
        tintIndex={tintIndexOf(index, p.familyId) >= 0 ? tintIndexOf(index, p.familyId) : pageTint}
        inMemory={p.inMemory}
        thread={!!row.under}
        indent={indent}
        // No dividers inside a thread: the lines group the rows (wireframe call 5). The flat list keeps them.
        divider={layout.flat && i > 0}
        onPress={() => nav.openPerson(p.id)}
      />
    );
  };

  const back = () => goBack(treeHref(key));
  const removeFamily = () => {
    if (!family) return;
    store.apply([{ op: 'deleteFamily', id: family.id }]);
    store.showFlash(`Removed the ${title}.`);
    router.dismissTo(treeHref(key));
  };

  return (
    <Screen top={<TopBar left="back" onLeft={back} />} status={status} tabs={<TabBar treeKey={key} active="families" />}>
      <Title
        sub={
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6, marginVertical: family ? -Math.max(0, (t.size.target - t.font.scale.meta.lineHeight) / 2) : 0 }}>
            <Muted>{countText(count)}</Muted>
            {family ? (
              <>
                <Muted>·</Muted>
                <TextLink label="Rename" accessibilityLabel={`Rename the ${title}`} onPress={() => setRenaming(true)} />
              </>
            ) : null}
          </View>
        }>
        {title}
      </Title>

      {count === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 16 }}>
          <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
          <Txt variant="body" style={{ textAlign: 'center' }}>
            {family ? `No one has been added to the ${title} yet.` : 'Everyone has a family.'}
          </Txt>
          {family ? (
            <View style={{ alignSelf: 'stretch', gap: 8 }}>
              <Button label="Add the first person" onPress={() => router.push(addHref(key, { family: family.id }))} />
              {index.families.length > 1 ? <Button kind="danger" label={`Remove the ${title}`} onPress={removeFamily} /> : null}
            </View>
          ) : null}
        </View>
      ) : (
        <>
          {sections.map((sec, si) => {
            const [head, ...rest] = sec.title.split(' · ');
            return (
              <View key={sec.key}>
                <GroupHeader title={head} sub={rest.join(' · ') || undefined} first={si === 0} />
                {sec.hint ? <Muted style={{ marginTop: 4 }}>{sec.hint}</Muted> : null}
                <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
                  {sec.rows.map((tr, i) => (
                    <ThreadLine key={`${si}-${rowKey(tr)}`} tr={tr} layout={layout}>
                      {renderRow(tr, i)}
                    </ThreadLine>
                  ))}
                </View>
              </View>
            );
          })}
          <View style={{ marginTop: 20 }}>
            <Button icon="plus" label="Add someone to this family" onPress={() => router.push(addHref(key, family ? { family: family.id } : {}))} />
          </View>
        </>
      )}

      <Sheet visible={!!kids} title={kids ? `${kids.parent.calledName}'s children` : ''} onClose={() => setKids(null)}>
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
          {(kids?.children ?? []).map((c, i) => {
            const fam = index.family(birthFamilyId(index, c));
            return (
              <PersonRow
                key={c.id}
                name={c.calledName}
                line={[`${kids!.parent.calledName}'s ${childWord(c)}`, fam ? familyLabel(fam.name) : null].filter(Boolean).join(' · ')}
                tintIndex={tintIndexOf(index, c.familyId)}
                inMemory={c.inMemory}
                divider={i > 0}
                onPress={() => {
                  setKids(null);
                  nav.openPerson(c.id);
                }}
              />
            );
          })}
        </View>
      </Sheet>

      {family ? (
        <RenameSheet
          visible={renaming}
          current={family.name}
          onClose={() => setRenaming(false)}
          onSave={(name) => {
            store.apply([{ op: 'putFamily', family: { ...family, name } }]);
            store.showFlash(`Renamed to ${familyLabel(name)}.`);
            setRenaming(false);
          }}
        />
      ) : null}
    </Screen>
  );
}

const rowKey = (tr: ThreadRow) => (tr.row.kind === 'children' ? `kids-${tr.row.parent.id}` : tr.row.kind === 'unnamed' ? `unnamed-${tr.row.person.id}-${tr.row.children[0]?.id}` : tr.row.person.id);

/**
 * One row with the thread lines that pass it: decorative, hidden from screen readers (each row's
 * second line says the relation). A line that ends here stops at the row's centre, where the avatar is.
 */
function ThreadLine({ tr, layout, children }: { tr: ThreadRow; layout: ReturnType<typeof useThreadLayout>; children: ReactNode }) {
  const t = useVeedu();
  if (layout.flat || tr.lines.length === 0) return <>{children}</>;
  return (
    <View style={{ position: 'relative' }}>
      {tr.lines.map((l) => (
        <View
          key={l.level}
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ position: 'absolute', left: layout.lineX(l.level) - 1, width: 2, top: 0, ...(l.end ? { height: '50%' } : { bottom: 0 }), backgroundColor: t.color.primaryDisabled, borderRadius: 1 }}
        />
      ))}
      {children}
    </View>
  );
}

function RenameSheet({ visible, current, onClose, onSave }: { visible: boolean; current: string; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState(current);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (visible) setName(current);
  }, [visible, current]);
  const save = () => {
    const clean = cleanFamilyName(name);
    if (!clean) return setError('Please type the family name.');
    setError(null);
    onSave(clean);
  };
  return (
    <Sheet visible={visible} title="Rename the family" onClose={onClose}>
      <FieldBlock label="What is this family called?" error={error} first>
        <Input label="What is this family called?" value={name} onChangeText={setName} autoFocus autoCapitalize="words" onSubmitEditing={save} invalid={!!error} />
      </FieldBlock>
      <View style={{ marginTop: 20 }}>
        <Button label="Save" onPress={save} />
      </View>
    </Sheet>
  );
}
