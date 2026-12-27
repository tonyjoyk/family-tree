import { router, useRoute } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { childrenFamilies, countText, coupleLine, familyAddRows, familyCount, memberInfo, pagePeople, threadLayout, threadView, unnamedLine, type ChildrenRow as ChildrenRowData, type LineMark, type ThreadRow } from '@/beta/model/familyPage';
import { birthFamilyId, childWord, cleanFamilyName, familyLabel, NAME_NOT_ADDED } from '@/beta/model/labels';
import { useVeedu } from '@/theme/veedu';

import { addHref, addRelativeHref, editHref, goBack, NO_FAMILY, parseTrail, treeHref, useTrail } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Breakable, Button, ChildrenRow, GroupHeader, Muted, PersonRow, QuietAddRow, SvgPicture, TextLink, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';
import { ILLO_EMPTY } from '../ui/svgs';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/**
 * Thread lines (Concept 4, approved 27 Dec 2026; RULES.md 5.5, DESIGN.md "Thread line"): each step
 * in is `step` wide and a parent's line runs down at their avatar's centre. Narrow screens (under
 * 360) step 24 and draw the line 16 in, left of the child's avatar. At 150% text and up (the in-app
 * Text size, or the phone's own font size on iOS and Android) there are no lines and no steps: the
 * same order as a plain list, so names keep their width (8.3).
 */
function useThreadLayout() {
  const t = useVeedu();
  const { width, fontScale } = useWindowDimensions();
  return threadLayout({ textScale: t.textScale, fontScale, width, gutter: t.space.gutter });
}

/**
 * S2 Family page. Add rows (search-first round-2 audit, "A only"; RULES.md 5.5): the hint under
 * `ELDEST FIRST`, "Add Ouseph's father or mother" above a head, "Add a child of Ouseph" closing
 * each top line (familyAddRows decides which), and the quiet foot row "Add someone to this family".
 * No black button but "Add the first person" on an empty family (1.1). People outrank add rows.
 */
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
  const page = useRoute().key;
  const today = getToday();

  if (familyId && !family) return <BadLink text="This family is no longer in the tree." />;

  const title = family ? familyLabel(family.name) : 'No family yet';
  const count = familyCount(index, familyId);
  // One fixed order, eldest generation at the top (Tony, 27 Dec 2026; the sort switch is gone).
  const sections = threadView(index, familyId, { maxDepth: layout.flat ? 0 : undefined });
  const pageTint = tintIndexOf(index, familyId);
  // Who is on the page, worked out once for every row's couple line.
  const people = pagePeople(index, familyId);

  const indentOf = (tr: ThreadRow) => (layout.flat ? 0 : tr.depth * layout.step);
  // The flat list (large text) has a hairline between rows. With lines, a hairline divides one line
  // (a head and everyone on it) from the next; inside a line the thread groups the rows (5.5).
  const dividerOf = (tr: ThreadRow, i: number) => i > 0 && (layout.flat || !!tr.start);
  // Stepped rows have less room: long names break between syllables at every text size (5.5).
  const hyphenate = !layout.flat;
  const renderRow = (tr: ThreadRow, i: number, loose = false): ReactNode => {
    const row = tr.row;
    const indent = indentOf(tr);
    if (row.kind === 'children') {
      const names = row.children.map((c) => c.calledName).join(', ');
      const fams = childrenFamilies(index, row);
      return <ChildrenRow names={names} family={fams} indent={indent} hyphenate={hyphenate} accessibilityLabel={`Children: ${names}. ${fams}. Opens ${row.parent.calledName}'s children.`} onPress={() => setKids(row)} />;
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
          gender={row.person.gender}
          indent={indent}
          divider={dividerOf(tr, i)}
          hyphenate={hyphenate}
          accessibilityLabel={`${NAME_NOT_ADDED}. ${line}. Add ${his} name.`}
          onPress={() => router.push(editHref(key, row.person.id))}
        />
      );
    }
    const p = row.person;
    const info = memberInfo(index, row, familyId, today);
    return (
      <PersonRow
        name={p.calledName}
        line={info.text}
        gender={p.gender}
        photo={p.photo}
        lineNamesRelation={info.relation}
        extraLine={coupleLine(index, row, familyId, people)}
        tintIndex={tintIndexOf(index, p.familyId) >= 0 ? tintIndexOf(index, p.familyId) : pageTint}
        inMemory={p.inMemory}
        // The couple thread goes with the steps and lines in the flat list, and never under NOT LINKED YET (RULES.md 5.5; UX audit m6).
        thread={!!row.under && !layout.flat && !loose}
        indent={indent}
        divider={dividerOf(tr, i)}
        hyphenate={hyphenate}
        rowId={p.id}
        onPress={() => nav.openPerson(p.id)}
      />
    );
  };
  /** A quiet add row of the page: it opens the find screen for that person and relation. */
  const addRow = (a: { key: string; target: 'parent' | 'child'; person: { id: string }; label: string; depth: number }, divider: boolean) => (
    <QuietAddRow
      key={a.key}
      label={a.label}
      indent={layout.flat ? 0 : a.depth * layout.step}
      divider={divider}
      onPress={() => router.push(addRelativeHref(key, index, a.person.id, a.target, page))}
    />
  );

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
            const adds = familyAddRows(index, sec);
            // The page's hint: weight 400, no plus, 16 above the first row (round-2 audit, m1).
            const hint = sec.key === 'main' ? 'Tap a person to add their relatives.' : sec.hint;
            if (sec.key === 'loose') {
              return (
                <View key={sec.key}>
                  <GroupHeader title={head} sub={rest.join(' · ') || undefined} first={si === 0} stackSub />
                  {hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
                  <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
                    {households(sec.rows).map((hh, hi) => (
                      <Household key={`${si}-${rowKey(hh[0].tr)}`} label={hh[0].tr.household?.label} sentence={hh[0].tr.household?.sentence} first={hi === 0}>
                        {/* Inside a household (the flat list at 150% and over) the hairline stays inset; between households it is full width (Household). */}
                        {hh.map(({ tr }, j) => (
                          <View key={rowKey(tr)}>{renderRow({ ...tr, start: false }, layout.flat && j > 0 ? 1 : 0, true)}</View>
                        ))}
                      </Household>
                    ))}
                  </View>
                </View>
              );
            }
            return (
              <View key={sec.key}>
                <GroupHeader title={head} sub={rest.join(' · ') || undefined} first={si === 0} />
                {hint ? <Muted style={{ marginTop: 4, marginBottom: sec.key === 'main' ? 12 : 0 }}>{hint}</Muted> : null}
                <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
                  {sec.rows.map((tr, i) => {
                    const above = adds.before.get(i);
                    const below = adds.after.get(i);
                    const row = (
                      <ThreadLine key={`${si}-${rowKey(tr)}`} tr={tr} layout={layout}>
                        {/* Under a parent row, the head has no hairline of its own (the flat list keeps one on every row). */}
                        {renderRow(above ? { ...tr, start: false } : tr, above ? (layout.flat ? 1 : 0) : i)}
                      </ThreadLine>
                    );
                    if (!above && !below) return row;
                    return [above ? addRow(above, dividerOf(tr, i)) : null, row, below ? addRow(below, layout.flat) : null];
                  })}
                </View>
              </View>
            );
          })}
          {/* The foot row: quiet, after a hairline (no black button, round-2 audit). */}
          <View style={{ height: 1, backgroundColor: t.color.hairline, marginTop: 16 }} />
          <View style={{ marginHorizontal: -t.space.gutter }}>
            <QuietAddRow
              label="Add someone to this family"
              onPress={() => router.push(addHref(key, family ? { family: family.id } : {}))}
            />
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
                gender={c.gender}
                photo={c.photo}
                lineNamesRelation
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

/** The rows of `NOT LINKED YET`, one list per household (each starts a line of its own). */
function households(rows: ThreadRow[]): { tr: ThreadRow; i: number }[][] {
  const out: { tr: ThreadRow; i: number }[][] = [];
  rows.forEach((tr, i) => {
    if (tr.start || !out.length) out.push([]);
    out[out.length - 1].push({ tr, i });
  });
  return out;
}

/**
 * One household under `NOT LINKED YET` (backlog batch 1, item 2; DESIGN.md "Household label"):
 * a full-width hairline above it unless it comes first (full width means "a new household"), then
 * for two people or more the label in `ink` (`meta` 16/22, 500; 24 below the hairline, 16 below
 * the hint, 4 above the rows). Plain text, not a target. Screen readers hear the household as a
 * group named by the full sentence, and not the label as well.
 */
function Household({ label, sentence, first, children }: { label?: string; sentence?: string; first: boolean; children: ReactNode }) {
  const t = useVeedu();
  const rule = first ? null : <View style={{ height: 1, marginHorizontal: t.space.gutter, backgroundColor: t.color.hairline }} />;
  if (!label)
    return (
      <View>
        {rule}
        {children}
      </View>
    );
  return (
    <View role="group" aria-label={sentence}>
      {rule}
      <Txt
        variant="meta"
        weight="medium"
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ marginTop: first ? 12 : 24, marginBottom: 4, marginHorizontal: t.space.gutter, overflowWrap: 'anywhere' } as object}>
        <Breakable>{label}</Breakable>
      </Txt>
      {children}
    </View>
  );
}

const rowKey = (tr: ThreadRow) => (tr.row.kind === 'children' ? `kids-${tr.row.parent.id}` : tr.row.kind === 'unnamed' ? `unnamed-${tr.row.person.id}-${tr.row.children[0]?.id}` : tr.row.person.id);

/** Half the avatar (48) plus 8: a line starts this far below the middle of the parent's row. */
const LINE_START_BELOW_MIDDLE = 24 + 8;

/** Where a piece of line sits in its row. Pieces overlap by 1 at each join, so the line reads as one stroke. */
function lineSpan(kind: LineMark['kind']): object {
  if (kind === 'start') return { top: '50%', marginTop: LINE_START_BELOW_MIDDLE, bottom: -1 };
  if (kind === 'end') return { top: -1, height: '50%' };
  return { top: -1, bottom: -1 };
}

/**
 * One row with the thread lines that pass it: decorative, hidden from screen readers (each row's
 * second line says the relation). A line starts 8 below the parent's avatar (or the wife's under
 * him), runs on through the rows, and stops at the middle of the last child's row. One 2px
 * `border` stroke, square ends, no gaps (code review M2).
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
          style={[{ position: 'absolute', left: layout.lineX(l.level) - 1, width: 2, backgroundColor: t.color.border }, lineSpan(l.kind)]}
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
