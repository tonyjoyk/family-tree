import { router, useNavigation } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { plainText, realName } from '@/beta/model/labels';
import { cantLink, findRows, linkChecker, relationFor, relationWord, suggestRelatives, targetWords, type CantLink, type FindRow, type FindTarget } from '@/beta/model/suggest';
import { RELATIONS, type Person, type Relation } from '@/beta/model/types';
import { useLargeText, useVeedu } from '@/theme/veedu';

import { linkWithUndo } from '../linking';
import { track } from '../metrics';
import { addHref, goBack, personHref } from '../nav';
import { getToday } from '../today';
import { findRowLabel } from '../ui/avatar';
import { MAX_WIDTH, Screen, StatusLine, Title, TopBar } from '../ui/chrome';
import { Input } from '../ui/form';
import { Button, GroupHeader, Muted, NobodyYet, PersonRow, QuietAddRow, Txt } from '../ui/kit';
import { useBackGuard } from '../ui/backGuard';
import { DiscardSheet, Sheet, SheetRow } from '../ui/overlay';
import { BadLink, TreeGate, useParam, type TreeCtx } from './common';
import { SamePerson } from './SamePersonScreen';

/**
 * Find or add a relative (search first; RULES.md 1.1, 4.3, 5.4; DESIGN.md "Find screen").
 * Every add row opens it. Guesses first, each with its reason; typing searches the whole tree,
 * close spellings too. Tapping a person links at once and goes back to the page the flow started
 * from, where the status line names the two people, with Undo. "Add a new person" opens the form
 * with the typed name.
 */
export function FindRelativeScreen() {
  // "Same person as Rosa chechi" is this screen too, for a person's other copy (merge-person frame 3).
  const same = useParam('relation') === 'same';
  return <TreeGate>{(ctx) => (same ? <SamePerson {...ctx} /> : <Find {...ctx} />)}</TreeGate>;
}

const TARGETS: FindTarget[] = [...RELATIONS, 'parent', 'child', 'sibling'];

/**
 * The keyboard's height from the visual viewport, or null when the browser gives none (then the
 * add row is the plain last row, B-req 13).
 */
function useKeyboardHeight(): number | null {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const read = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      setH(covered > 80 ? covered : null);
    };
    read();
    vv.addEventListener('resize', read);
    vv.addEventListener('scroll', read);
    return () => {
      vv.removeEventListener('resize', read);
      vv.removeEventListener('scroll', read);
    };
  }, []);
  return h;
}

function Find({ treeKey: key, store, state, index }: TreeCtx) {
  const t = useVeedu();
  const large = useLargeText();
  const today = getToday();
  const anchorId = useParam('anchor');
  const relParam = useParam('relation');
  const origin = useParam('origin');
  const anchor = anchorId ? index.get(anchorId) : undefined;
  const target = relParam && (TARGETS as string[]).includes(relParam) ? (relParam as FindTarget) : undefined;
  const [q, setQ] = useState('');
  const [explain, setExplain] = useState<{ person: Person; cant: CantLink } | null>(null);
  const [askParent, setAskParent] = useState<Person | null>(null);
  // Set when the sheet's button opens another page: the sheet then closes with no fade.
  const [leaving, setLeaving] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  // A name typed here is not lost to the phone's or the browser's Back without asking (backGuard).
  const typedRef = useRef('');
  typedRef.current = plainText(q).trim();
  const [confirmLeave, setConfirmLeave] = useState<null | (() => void)>(null);
  const navigation = useNavigation();
  // Only while this screen is in front: the web keeps it mounted under a page opened from it (code review M2).
  useBackGuard(
    () => navigation.isFocused() && !!typedRef.current,
    (leave) => setConfirmLeave(() => leave),
  );
  const kb = useKeyboardHeight();
  // Usage count: the add flow's Find screen opened from an add row (success-metrics.md, flow 8).
  useEffect(() => {
    track('add_find_open');
  }, []);
  // Who can be linked, worked out once per person for this tree (code review M3: quick on big trees).
  const check = useMemo(() => (anchor && target ? linkChecker(state.view!, index, anchor, target) : null), [index, anchor?.id, target]); // eslint-disable-line react-hooks/exhaustive-deps
  // Suggestions are worked out once, when the screen opens: rows never jump while it is open.
  const suggestions = useMemo(() => (anchor && target && check ? suggestRelatives(state.view!, index, anchor.id, target, today, check) : []), [anchor?.id, target]); // eslint-disable-line react-hooks/exhaustive-deps
  const typed = plainText(q).trim();
  const rows: FindRow[] = useMemo(
    () => (anchor && target && typed && check ? findRows(state.view!, index, anchor.id, target, typed, today, suggestions, check) : []),
    [typed, index, anchor?.id, target, suggestions, check], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // One announcement when the list settles, not on each letter (B-req 10).
  const [said, setSaid] = useState('');
  useEffect(() => {
    const id = setTimeout(() => {
      if (!typed) setSaid(suggestions.length ? `${suggestions.length === 1 ? '1 person' : `${suggestions.length} people`} it could be. ${suggestions[0].person.calledName} first.` : '');
      else if (rows.length) setSaid(`${rows.length === 1 ? '1 person' : `${rows.length} people`} in the tree. ${rows[0].person.calledName} first.`);
      else setSaid(`No one called ${typed} yet.`);
    }, 700);
    return () => clearTimeout(id);
  }, [typed, rows, suggestions]);

  if (!anchor || !target) return <BadLink text="This person is no longer in the tree." />;

  const a = anchor.calledName;
  const words = targetWords(target);
  const title = `${a}'s ${words}`;
  const fallback = personHref(key, anchor.id);
  const link = (p: Person, rel: Relation) => {
    // Whether the flow can go back to the page it started on (else the line shows where it lands).
    // Asked at the tap: while the screen first renders, the router may not know it was pushed yet.
    const page = origin && navigation.canGoBack() ? origin : null;
    const out = linkWithUndo({ store, view: state.view!, anchor, target: p, relation: rel, word: relationWord(target, rel === 'father' || rel === 'mother' ? (rel === 'father' ? 'm' : 'f') : p.gender), page });
    if (out === 'linked') track('add_linked');
    if (out === 'refused') {
      const cant = cantLink(state.view!, index, anchor, p, target);
      if (cant) {
        setLeaving(false);
        return setExplain({ person: p, cant });
      }
    }
    goBack(fallback);
  };
  const choose = (row: { person: Person; cant: CantLink | null }) => {
    setLeaving(false);
    if (row.cant) return setExplain({ person: row.person, cant: row.cant });
    const rel = relationFor(target, row.person.gender);
    if (!rel) return setAskParent(row.person);
    link(row.person, rel);
  };
  const addNew = () => router.replace(addHref(key, { anchor: anchor.id, relation: target, name: typed || undefined, viaFind: true, origin }));

  const personRow = (row: { person: Person; line: string; cant: CantLink | null; relation: boolean }, i: number) => {
    const p = row.person;
    const rel = relationFor(target, p.gender);
    const real = realName(p);
    const does = row.cant ? "Can't be linked." : `Links ${p.calledName} as ${a}'s ${rel ? relationWord(target, p.gender) : words}.`;
    return (
      <PersonRow
        personId={p.id}
        key={p.id}
        name={p.calledName}
        line={row.line}
        realName={real}
        gender={p.gender}
        photo={p.photo}
        inMemory={p.inMemory}
        divider={i > 0}
        noChevron={!!row.cant}
        accessibilityLabel={findRowLabel({ name: p.calledName, realName: real, inMemory: p.inMemory, gender: p.gender, line: row.line, relation: row.relation, does })}
        onPress={() => choose(row)}
      />
    );
  };

  const nobody = !!typed && rows.length === 0;
  const addLabel = typed && rows.length ? `New person: "${typed}"` : 'Add a new person';
  const addA11y = `Add a new person as ${title}`;
  // Held just above the keyboard where the browser says how tall it is; else the plain last row (B-req 13).
  const held = kb != null && !large && !nobody && typeof window !== 'undefined' && window.innerHeight - kb >= 420;
  const addRow = <QuietAddRow label={addLabel} accessibilityLabel={addA11y} onPress={addNew} />;

  return (
    <Screen
      top={<TopBar left="back" onLeft={() => goBack(fallback)} />}
      // Warnings only (UX audit M2): never "Saved" or a line carried from the page before.
      status={<StatusLine state={state} onRetry={() => store.retryNow()} warningsOnly />}
      // Scrolling by hand closes the keyboard; the rows stay where they are (B-req 8, 12). Only a
      // drag, touch move or wheel: a scroll the page makes itself never closes it (code review minor 9).
      onUserScroll={() => field.current?.isFocused() && field.current.blur()}>
      <Title overline={`Add to ${a}'s family`}>{title}</Title>
      <Input
        ref={field}
        label={`${title}. Type a name`}
        value={q}
        onChangeText={(v) => setQ(plainText(v))}
        placeholder="Type a name"
        // A capital at the start of each word, by the keyboard's own Shift: nothing typed is rewritten (Tony, 28 Dec 2026).
        autoCapitalize="words"
        // At 150% text and up, with guesses, the keyboard waits for a tap so the guesses show (round 2, B-req 12).
        autoFocus={!(large && suggestions.length > 0)}
        returnKeyType="done"
        blurOnSubmit
        style={{ marginTop: 12 }}
      />
      <View accessibilityLiveRegion="polite" aria-live="polite" style={visuallyHidden}>
        <Txt variant="meta">{said}</Txt>
      </View>
      {!typed && suggestions.length ? (
        <>
          <GroupHeader title="Is it one of these?" first />
          <View style={{ marginHorizontal: -t.space.gutter }}>{suggestions.map((s, i) => personRow({ person: s.person, line: s.line, cant: null, relation: s.relation }, i))}</View>
        </>
      ) : null}
      {!typed && !suggestions.length ? <Muted style={{ marginTop: 16 }}>Type a name to check the tree.</Muted> : null}
      {typed && rows.length ? (
        <>
          <GroupHeader title="In the tree" first />
          <View style={{ marginHorizontal: -t.space.gutter }}>{rows.map((r, i) => personRow(r, i))}</View>
        </>
      ) : null}
      {nobody ? <NobodyYet name={typed} accessibilityLabel={`Add ${typed} as a new person, as ${title}`} onPress={addNew} /> : null}
      {!nobody && !held ? <View style={{ marginHorizontal: -t.space.gutter, marginTop: 8 }}>{addRow}</View> : null}
      {held ? (
        <>
          {/* Room for the held row, so the last person is never under it. */}
          <View style={{ height: 64 }} />
          <View style={[{ position: 'fixed', left: 0, right: 0, bottom: kb, alignItems: 'center', zIndex: 2 } as object]}>
            <View style={{ width: '100%', maxWidth: MAX_WIDTH, backgroundColor: t.color.bg, borderTopWidth: 1, borderTopColor: t.color.hairline }}>{addRow}</View>
          </View>
        </>
      ) : null}

      <DiscardSheet
        visible={!!confirmLeave}
        title="Discard the name you typed?"
        onKeep={() => setConfirmLeave(null)}
        onDiscard={() => {
          const go = confirmLeave;
          setConfirmLeave(null);
          typedRef.current = '';
          go?.();
        }}
      />
      <Sheet visible={!!explain} instant={leaving} title={explain?.cant.title ?? ''} onClose={() => setExplain(null)}>
        {explain ? (
          <View style={{ gap: 8, paddingBottom: 8 }}>
            <Txt variant="body" style={{ marginBottom: 12 }}>
              {explain.cant.sentence}
            </Txt>
            <Button kind="secondary" label="Choose someone else" onPress={() => setExplain(null)} />
            <Button
              kind="secondary"
              label={`Open ${explain.person.calledName}'s page`}
              onPress={() => {
                const id = explain.person.id;
                setLeaving(true);
                setExplain(null);
                router.push(personHref(key, id));
              }}
            />
          </View>
        ) : null}
      </Sheet>
      <Sheet visible={!!askParent} instant={leaving} title="Father or mother?" onClose={() => setAskParent(null)}>
        {askParent ? (
          <View style={{ paddingBottom: 8 }}>
            {(['father', 'mother'] as const).map((rel) => (
              <SheetRow
                key={rel}
                title={`${askParent.calledName} is ${a}'s ${rel}`}
                onPress={() => {
                  const p = askParent;
                  setLeaving(true);
                  setAskParent(null);
                  link(p, rel);
                }}
              />
            ))}
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 } as const;
