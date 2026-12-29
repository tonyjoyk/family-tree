import { router, useFocusEffect, useRoute } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { childNames, childrenFamilies, countText, coupleLine, familyAddRows, familyBornCount, familyCount, familyRemoval, lineFolded, memberInfo, pagePeople, partnerFold, threadLayout, threadView, unnamedLine, type ChildrenRow as ChildrenRowData, type FoldToggle, type LineMark, type ThreadRow } from '@/beta/model/familyPage';
import { birthFamilyId, childWord, cleanFamilyName, displayName, familyLabel, NAME_NOT_ADDED, nameInLabel, realName } from '@/beta/model/labels';
import type { Person } from '@/beta/model/types';
import { shareTitle } from '@/beta/model/share';
import { useVeedu } from '@/theme/veedu';

import { showTabs } from '@/beta/model/me';
import type { Family as FamilyData } from '@/beta/model/types';
import { useLargeText } from '@/theme/veedu';

import { addHref, addRelativeHref, editHref, familyHref, goBack, goFamilies, NO_FAMILY, parseTrail, treeHref, useTrail } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, Title, TopBar, useDocumentTitle, useStickyName, type BarAction } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { chooseFold, readFold, readOpened, writeFold } from '../ui/fold';
import { noteFamilyVisit } from '../ui/me';
import { Breakable, Button, ChildrenRow, GroupHeader, HideChildrenRow, Icon, Muted, PartnerFoldRow, PersonRow, QuietAddRow, SvgPicture, threadStyle, Txt, useYou } from '../ui/kit';
import { Confirm, Sheet } from '../ui/overlay';
import { ILLO_EMPTY } from '../ui/svgs';
import { BadLink, TreeGate, useParam, type TreeCtx } from './common';
import { ShareSheet } from './ShareScreen';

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
 * S2 Family page. "Edit" in the top bar opens one sheet to rename or remove the family (R2).
 * Add rows (search-first round-2 audit, "A only"; RULES.md 5.5): "Add Ouseph's father or mother" above a head, "Add a child of Ouseph" closing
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
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [kids, setKids] = useState<ChildrenRowData | null>(null);
  const [sharing, setSharing] = useState(false);
  const page = useRoute().key;
  const today = getToday();
  // A line made for this page before it opened ("Hello Elsa." after "Which one is you?") is claimed on arrival.
  const claim = useParam('claim');
  useEffect(() => {
    if (claim) store.claimUndo(claim, page);
  }, [claim, page, store]);

  const title = family ? familyLabel(family.name) : 'No family yet';
  // The sticky name (RULES.md 8.10) and the tab's title.
  const sticky = useStickyName();
  useDocumentTitle(title);
  const count = familyCount(index, familyId);
  const maxDepth = layout.flat ? 0 : undefined;
  // Folded lines (F1): this phone's choices, the default (third generation folded on pages of more
  // than 12), and the lines of anyone opened, added or linked since the page last looked.
  const famKey = familyId ?? NO_FAMILY;
  const memory = readFold(key, famKey);
  const changed = [state.undo?.reveal ? { id: state.undo.reveal, at: state.undo.at } : null, state.flash?.reveal ? { id: state.flash.reveal, at: state.flash.at } : null];
  const pending = [...readOpened(key), ...changed].filter((o): o is { id: string; at: number } => !!o && o.at > memory.seen);
  // "You" (5.7): the first time this page shows after she is known, her household is open; then her own Show and Hide win.
  const you = useYou();
  const openYou = !!you && memory.you !== you;
  const unfold = new Set<string>();
  if (pending.length || openYou) {
    const want = new Set([...pending.map((o) => o.id), ...(openYou ? [you] : [])]);
    threadView(index, familyId, { maxDepth, folded: () => true, onPath: (id, keys) => want.has(id) && keys.forEach((k) => unfold.add(k)) });
  }
  const folded = (k: string, depth: number, married: boolean) => !unfold.has(k) && lineFolded(memory.choices[k], depth, count, married);
  // One fixed order, eldest generation at the top (Tony, 27 Dec 2026; the sort switch is gone).
  const sections = threadView(index, familyId, { maxDepth, folded });
  const latest = pending.length ? Math.max(...pending.map((o) => o.at)) : 0;
  useEffect(() => {
    // Remember the lines that were opened for someone, so the page stays as it was shown.
    if (!latest && !openYou) return;
    const m = readFold(key, famKey);
    const choices = { ...m.choices };
    for (const k of unfold) choices[k] = false;
    writeFold(key, famKey, { choices, seen: Math.max(m.seen, latest), ...(you ? { you } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest, key, famKey, openYou]);
  // One of her families: the one she looked at last (your-families step 1, story B).
  useFocusEffect(useCallback(() => noteFamilyVisit(key, index, state.view!.tree.name, familyId), [key, index, state.view, familyId]));
  const [, setFoldTick] = useState(0);
  // Back from a person's page: read the phone's memory again (they may have opened someone elsewhere).
  useFocusEffect(useCallback(() => setFoldTick((n) => n + 1), []));
  /** Fold or open a line; focus stays on its control (the summary row, the round button or the Hide row). */
  const toggleFold = (foldKey: string, fold: boolean) => {
    chooseFold(key, famKey, foldKey, fold);
    setFoldTick((n) => n + 1);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      requestAnimationFrame(() => (document.getElementById(`fold-row-${foldKey}`) ?? document.getElementById(`fold-btn-${foldKey}`))?.focus({ preventScroll: true }));
    }
  };
  if (familyId && !family) return <BadLink text="This family is no longer in the tree." />;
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
      const names = childNames(row.children.map((c) => c.calledName));
      const fams = childrenFamilies(index, row);
      return <ChildrenRow names={names} family={fams} indent={indent} hyphenate={hyphenate} accessibilityLabel={`Children: ${names}. ${fams}. Opens ${row.parent.calledName}'s children.`} onPress={() => setKids(row)} />;
    }
    if (row.kind === 'fold' && row.partners) {
      // Option 2A (married-in partner round 2, RULES 5.5): the husband or wife and the children fold together, one row under the son or daughter.
      const w = partnerFold(row);
      const open = row.state === 'open';
      return (
        <PartnerFoldRow
          nativeID={`fold-row-${row.key}`}
          open={open}
          lead={w.lead}
          names={w.names}
          hide={w.hide}
          accessibilityLabel={open ? w.hideLabel : w.showLabel}
          indent={indent}
          hyphenate={hyphenate}
          thread={open && !layout.flat && !loose}
          divider={layout.flat && i > 0}
          onPress={() => toggleFold(row.key, open)}
        />
      );
    }
    if (row.kind === 'fold') {
      // F1: a folded line is one row, "Children: Tony, Tina and 2 more"; open, where no line carries the round button, "Hide Memachan's children".
      if (row.state === 'open') return <HideChildrenRow nativeID={`fold-row-${row.key}`} label={hideLabel(row.parent)} indent={indent} onPress={() => toggleFold(row.key, true)} />;
      const names = childNames(row.children.map(displayName));
      return <ChildrenRow fold noArrow={row.onLine} nativeID={`fold-row-${row.key}`} names={names} indent={indent} hyphenate={hyphenate} accessibilityLabel={showLabel(row.parent, row.children)} onPress={() => toggleFold(row.key, false)} />;
    }
    if (row.kind === 'unnamed') {
      // Brothers and sisters added without their parent's name: the row heads their line and opens "Add the name".
      const line = unnamedLine(row);
      const his = row.person.gender === 'f' ? 'her' : 'his';
      return (
        <PersonRow
          name={NAME_NOT_ADDED}
          line={line}
          placeholder
          gender={row.person.gender}
          indent={indent}
          divider={dividerOf(tr, i)}
          hyphenate={hyphenate}
          accessibilityLabel={`${NAME_NOT_ADDED}. ${line.replace(/ · /g, ', ')}. Add ${his} name.`}
          onPress={() => router.push(editHref(key, row.person.id))}
        />
      );
    }
    const p = row.person;
    // On the page the parent is in view: "Son" (Tony, 28 Dec 2026); screen readers hear "Antony Ittoop's son".
    const info = memberInfo(index, row, familyId, today, { short: true });
    const spoken = memberInfo(index, row, familyId, today);
    return (
      <PersonRow
        name={p.calledName}
        line={info.text}
        spokenLine={spoken.text}
        realName={realName(p)}
        realNameAt={info.relation ? 'second' : 'start'}
        gender={p.gender}
        photo={p.photo}
        lineNamesRelation={info.relation}
        extraLine={coupleLine(index, row, familyId, people) ?? tr.married}
        inMemory={p.inMemory}
        // The couple thread goes with the steps and lines in the flat list, and never under NOT LINKED YET (RULES.md 5.5; UX audit m6).
        thread={!!row.under && !layout.flat && !loose}
        // 2A, open: the couple thread runs on down through the fold row to the husband or wife.
        threadDown={!!tr.marriedOpen && !layout.flat && !loose}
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

  // Her two families (story F): tabs in the title's place on either of their pages.
  const tabs = showTabs(index, state.view!.tree.name, you, familyId);
  // From a tabbed page Back is Home, whichever tab was last (switching tabs replaces the page).
  const back = () => (tabs ? goFamilies(key) : goBack(treeHref(key)));
  // Only people born in the family keep it; anyone only "added from" it stays in the tree (as the server does).
  const removal = familyRemoval(familyBornCount(index, familyId), index.families.length);
  // Share sends the whole tree; it shows on every family page, in the top bar beside Edit (owner, v3 12).
  const treeName = state.view!.tree.name;
  const actions: BarAction[] = family
    ? [
        { icon: 'share', text: 'Share', label: shareTitle(treeName), onPress: () => setSharing(true) },
        // "Edit" as on a person's page (R2): one sheet to rename the family, or remove it when no one was born in it.
        // Not in a read-only month: nothing on the sheet could be saved.
        ...(state.sync !== 'readonly' ? [{ icon: 'edit' as const, text: 'Edit', label: `Edit the ${title}`, onPress: () => setEditing(true) }] : []),
      ]
    : [];
  /** Someone may have been added on another phone while the sheet was open: say so calmly, remove nothing. */
  const stillRemovable = () => {
    if (removal === 'remove') return true;
    setEditing(false);
    setRemoving(false);
    store.showFlash(removal === 'has-people' ? `Someone has just been added to the ${title}, so it stays.` : `The ${title} is the only family, so it stays.`);
    return false;
  };
  const removeFamily = () => {
    if (!family || !stillRemovable()) return;
    setRemoving(false);
    store.apply([{ op: 'deleteFamily', id: family.id }]);
    store.showFlash(`Removed the ${title}.`);
    router.dismissTo(treeHref(key));
  };

  return (
    <Screen
      top={<TopBar left="back" onLeft={back} actions={actions} title={sticky.shown ? title : null} />}
      status={status}
      onScrollY={sticky.onScrollY}
      tabs={<TabBar treeKey={key} active="families" />}>
      {tabs ? (
        <>
          {/* The tabs are the title (owner v2, 3): the H1 stays for screen readers, hidden from view. */}
          <Txt variant="title" accessibilityRole="header" aria-level={1} style={visuallyHidden}>
            {title}
          </Txt>
          <FamilyTabs tabs={tabs} current={familyId!} count={(id) => familyCount(index, id)} onPick={(id) => router.replace(familyHref(key, id))} onLayout={sticky.part('title', true)} />
        </>
      ) : (
        <>
          <Title onLayout={sticky.part('title')} onHeadingLayout={sticky.part('heading', true)}>
            <WithPill text={title} count={count} />
          </Title>
          {/* The pill is a picture of the count; screen readers hear it here (and the H1 stays the family's name). */}
          <Txt variant="meta" style={visuallyHidden}>
            {countText(count)}
          </Txt>
        </>
      )}
      <ShareSheet visible={sharing} onClose={() => setSharing(false)} treeKey={key} treeName={treeName} code={state.view!.code} />

      {count === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 16 }}>
          <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
          <Txt variant="body" style={{ textAlign: 'center' }}>
            {family ? `No one has been added to the ${title} yet.` : 'Everyone has a family.'}
          </Txt>
          {family ? (
            <View style={{ alignSelf: 'stretch' }}>
              <Button label="Add the first person" onPress={() => router.push(addHref(key, { family: family.id }))} />
            </View>
          ) : null}
        </View>
      ) : (
        <>
          {sections.map((sec, si) => {
            const [head, ...rest] = sec.title.split(' · ');
            const adds = familyAddRows(index, sec);
            // Only "Not linked yet" has a hint ("Tap a person to link them."); the one under ELDEST FIRST
            // was removed at Tony's request (27 Dec 2026).
            const hint = sec.hint;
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
                {/* No "Eldest first" header: the list starts 12 under the title or the tabs (owner v2, 2). */}
                {hint ? <Muted style={{ marginTop: 4 }}>{hint}</Muted> : null}
                <View style={{ marginHorizontal: -t.space.gutter, marginTop: 12 }}>
                  {sec.rows.map((tr, i) => {
                    const above = adds.before.get(i);
                    const below = adds.after.get(i);
                    const row = (
                      <ThreadLine key={`${si}-${rowKey(tr)}`} tr={tr} layout={layout} onToggle={toggleFold}>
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
                personId={c.id}
                key={c.id}
                name={c.calledName}
                line={[`${kids!.parent.calledName}'s ${childWord(c)}`, fam ? familyLabel(fam.name) : null].filter(Boolean).join(' · ')}
                realName={realName(c)}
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
        <EditFamilySheet
          visible={editing}
          current={family.name}
          title={title}
          removal={removal}
          onClose={() => setEditing(false)}
          onSave={(name) => {
            store.apply([{ op: 'putFamily', family: { ...family, name } }]);
            store.showFlash(`Renamed to ${familyLabel(name)}.`);
            setEditing(false);
          }}
          onRemove={() => {
            if (!stillRemovable()) return;
            setEditing(false);
            setRemoving(true);
          }}
        />
      ) : null}
      <Confirm
        visible={removing}
        title={`Remove the ${title}?`}
        body={count ? `No one was born in it. ${count === 1 ? 'The person not linked yet stays' : 'The people not linked yet stay'} in the tree. Removing it can't be undone.` : "No one is in it. Removing it can't be undone."}
        cancelLabel={`Keep the ${title}`}
        confirmLabel={`Remove the ${title}`}
        onCancel={() => setRemoving(false)}
        onConfirm={removeFamily}
      />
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

const rowKey = (tr: ThreadRow) =>
  tr.row.kind === 'children' ? `kids-${tr.row.parent.id}` : tr.row.kind === 'unnamed' ? `unnamed-${tr.row.person.id}-${tr.row.children[0]?.id}` : tr.row.kind === 'fold' ? `fold-${tr.row.key}` : tr.row.person.id;

/** "Hide Memachan's children" (fold-lines-check 3: "Show" and "Hide", the father named). */
const hideLabel = (parent: Person) => `Hide ${nameInLabel(parent)}'s children`;
/** "Memachan's children: Tony, Tina and Anu. Show all 3." */
const showLabel = (parent: Person, children: Person[]) => {
  const names = childNames(children.map(displayName));
  return `${nameInLabel(parent)}'s children: ${names}. ${children.length === 1 ? `Show ${names}` : `Show all ${children.length}`}.`;
};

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
 * him), runs on through the rows, and stops at the middle of the last child's row. One thin
 * `border` stroke (threadStyle: one device pixel), square ends, no gaps (code review M2).
 */
function ThreadLine({ tr, layout, onToggle, children }: { tr: ThreadRow; layout: ReturnType<typeof useThreadLayout>; onToggle: (key: string, fold: boolean) => void; children: ReactNode }) {
  const t = useVeedu();
  if (layout.flat || (tr.lines.length === 0 && !tr.toggle)) return <>{children}</>;
  return (
    // Above the rows after it (every view is its own layer on the web): the fold button reaches into the next row.
    <View style={{ position: 'relative', zIndex: tr.toggle ? 1 : 0 }}>
      {tr.lines.map((l) => (
        <View
          key={l.level}
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[{ position: 'absolute', ...threadStyle(layout.lineX(l.level)), backgroundColor: t.color.border }, lineSpan(l.kind)]}
        />
      ))}
      {children}
      {tr.toggle ? <FoldButton toggle={tr.toggle} layout={layout} onToggle={onToggle} /> : null}
    </View>
  );
}

/**
 * The round fold button on a line (F1; fold-lines-check 4): 24 across, white, a 1px `border` ring (as dark as the line),
 * a chevron in `inkMuted` (down when folded, up when open; never a plus, which means add). It sits on
 * the line 8 under the avatar the line starts from. Its 48 target ends at the left edge of the
 * children's avatars, so a tap on a child's photo never folds the line. Open, it is the named control
 * ("Hide Memachan's children"); folded, the summary row under it is, and the circle is only a picture
 * that also unfolds.
 */
function FoldButton({ toggle, layout, onToggle }: { toggle: FoldToggle; layout: ReturnType<typeof useThreadLayout>; onToggle: (key: string, fold: boolean) => void }) {
  const t = useVeedu();
  const size = t.size.target;
  const x = layout.lineX(toggle.level);
  const left = t.space.gutter + (toggle.level + 1) * layout.step - size;
  const named = toggle.open
    ? { nativeID: `fold-btn-${toggle.key}`, accessibilityRole: 'button' as const, accessibilityLabel: hideLabel(toggle.parent), 'aria-expanded': true }
    : { focusable: false, accessible: false, 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  return (
    <Pressable
      {...named}
      testID="fold-button"
      onPress={() => onToggle(toggle.key, toggle.open)}
      style={{ position: 'absolute', left, top: '50%', marginTop: LINE_START_BELOW_MIDDLE + 12 - size / 2, width: size, height: size, zIndex: 2 }}>
      {({ pressed }) => (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: x - 12 - left, top: size / 2 - 12, width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: t.color.border, backgroundColor: pressed ? t.color.surfacePressed : t.color.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="down" size={16} color={t.color.inkMuted} style={toggle.open ? { transform: [{ rotate: '180deg' }] } : undefined} />
        </View>
      )}
    </Pressable>
  );
}

/**
 * "Edit the Kokkad family" (R2; design/wireframes/rename-options/png/r2-edit-sheet.png): the name,
 * prefilled, and Save; then, 32 below, the red "Remove the Kokkad family" last when it can be done,
 * or a plain grey line saying when it can (not a control); the only family shows neither. The field
 * is not focused on opening, so the keyboard does not cover what is under Save.
 */
function EditFamilySheet({
  visible,
  current,
  title,
  removal,
  onClose,
  onSave,
  onRemove,
}: {
  visible: boolean;
  current: string;
  title: string;
  removal: 'remove' | 'has-people' | 'only';
  onClose: () => void;
  onSave: (name: string) => void;
  onRemove: () => void;
}) {
  const [name, setName] = useState(current);
  const [error, setError] = useState<string | null>(null);
  // Each opening starts from the saved name with no error (code review minor 2).
  useEffect(() => {
    if (visible) {
      setName(current);
      setError(null);
    }
    // Only on opening: a rename from another phone must not wipe what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const save = () => {
    const clean = cleanFamilyName(name);
    if (!clean) return setError('Please type the family name.');
    setError(null);
    // The same name: nothing to save, and no "Renamed" line.
    if (clean === current) return close();
    onSave(clean);
  };
  // Closing forgets the error too, so the next opening never shows it, even for a frame.
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <Sheet visible={visible} instant title={`Edit the ${title}`} onClose={close}>
      <FieldBlock label="What is this family called?" error={error} first>
        <Input label="What is this family called?" value={name} onChangeText={setName} autoCapitalize="words" onSubmitEditing={save} invalid={!!error} />
      </FieldBlock>
      <View style={{ marginTop: 20 }}>
        <Button label="Save" onPress={save} />
      </View>
      {removal === 'remove' ? (
        <View style={{ marginTop: 32 }}>
          <Button kind="danger" label={`Remove the ${title}`} onPress={onRemove} />
        </View>
      ) : removal === 'has-people' ? (
        <Muted style={{ marginTop: 32, textAlign: 'center' }}>{`You can remove the ${title} once no one is in it.`}</Muted>
      ) : null}
    </Sheet>
  );
}

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 } as const;

/** The family's name with its count on a soft grey pill (owner v2, 1; v3, 13): the pill keeps to the last word when the name wraps. */
function WithPill({ text, count, on = true }: { text: string; count: number; on?: boolean }) {
  const t = useVeedu();
  const cut = text.lastIndexOf(' ');
  const head = cut > 0 ? text.slice(0, cut + 1) : '';
  const last = cut > 0 ? text.slice(cut + 1) : text;
  const k = t.textScale;
  return (
    <>
      {head}
      <Text style={{ whiteSpace: 'nowrap' } as object}>
        {last}
        <Txt
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="count-pill"
          variant="tab"
          color={on ? t.color.ink : t.color.inkMuted}
          style={[
            { backgroundColor: t.color.memoryTint, borderRadius: 999, paddingHorizontal: Math.round(8 * k), marginLeft: 7, minWidth: Math.round(26 * k), textAlign: 'center', lineHeight: Math.round(24 * k), letterSpacing: 0 },
            { display: 'inline-block', verticalAlign: 'middle', position: 'relative', top: -2 } as object,
          ]}>
          {String(count)}
        </Txt>
      </Text>
    </>
  );
}

/**
 * Her two families as tabs (story F; your-families-step1.md 5.5; DESIGN.md "Family tabs"): a `nav`
 * "Your families" of two links, equal width, edge to edge; the one on show bold ink with a 3 px bar
 * under it on a full-width hairline, the other grey. Each carries its count pill. From 150% text they
 * stack, full width: a 4 px bar at the left of the one on show, the row chevron on the other.
 * Tapping the other shows that family's page in place (the history entry is replaced).
 */
function FamilyTabs({
  tabs,
  current,
  count,
  onPick,
  onLayout,
}: {
  tabs: FamilyData[];
  current: string;
  count: (id: string) => number;
  onPick: (id: string) => void;
  onLayout?: (e: { nativeEvent: { layout: { y: number; height: number } } }) => void;
}) {
  const t = useVeedu();
  const stacked = useLargeText();
  return (
    <View
      accessibilityRole="navigation"
      aria-label="Your families"
      onLayout={onLayout}
      style={[{ marginHorizontal: -t.space.gutter }, stacked ? { marginTop: 4 } : { flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: 1, borderBottomColor: t.color.hairline }]}>
      {tabs.map((f) => {
        const on = f.id === current;
        const name = familyLabel(f.name);
        const n = count(f.id);
        return (
          <Pressable
            key={f.id}
            accessibilityRole="link"
            aria-current={on ? 'page' : undefined}
            accessibilityLabel={`${name}, ${countText(n)}`}
            testID="family-tab"
            onPress={() => (on ? undefined : onPick(f.id))}
            style={({ pressed }) => [
              { minHeight: 56, justifyContent: 'center', backgroundColor: pressed && !on ? t.color.surface : 'transparent' },
              stacked
                ? { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, marginHorizontal: t.space.gutter, paddingLeft: 16, borderBottomWidth: 1, borderBottomColor: t.color.hairline }
                : { flex: 1, flexBasis: 0, minWidth: 0, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6 },
            ]}>
            {on ? (
              <View
                pointerEvents="none"
                style={stacked ? { position: 'absolute', left: 0, top: 8, bottom: 8, width: 4, backgroundColor: t.color.ink } : { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, backgroundColor: t.color.ink }}
              />
            ) : null}
            <Txt
              variant="name"
              weight={on ? 'bold' : 'semibold'}
              color={on ? t.color.ink : t.color.inkMuted}
              style={[{ textAlign: stacked ? 'left' : 'center' }, stacked ? { flex: 1, minWidth: 0 } : null, { overflowWrap: 'anywhere' } as object]}>
              <WithPill text={name} count={n} on={on} />
            </Txt>
            {stacked && !on ? <Icon name="chev" color={t.color.border} size={20} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
