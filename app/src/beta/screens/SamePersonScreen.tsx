import { router, useNavigation } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { TextInput, View } from 'react-native';

import { ageText } from '@/beta/model/dates';
import { join, plainText, realName } from '@/beta/model/labels';
import { mergeCopy, mergeGuesses, mergeProblem, whoLine, type MergeProblem } from '@/beta/model/merge';
import { matchName, type NameMatch } from '@/beta/model/names';
import type { Person } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { mergeWithUndo } from '../merging';
import { editHref, goBack, personHref } from '../nav';
import { getToday } from '../today';
import { findRowLabel } from '../ui/avatar';
import { Screen, StatusLine, Title, TopBar } from '../ui/chrome';
import { Input } from '../ui/form';
import { GroupHeader, Muted, PersonRow, Txt } from '../ui/kit';
import { MergeConfirm, MergeRefused } from './MergeSheets';
import { BadLink, useParam, type TreeCtx } from './common';

/**
 * "Same person as Rosa chechi" (merge-person frame 3): the find screen, for the other copy of a
 * person. Guesses first (the same or a close name, never someone who would be refused), then typing
 * searches the whole tree. There is no "Add a new person": a copy is someone already in the tree.
 * Tapping a row opens the confirm sheet; a typed person who can't be one person with them shows as a
 * normal row that opens the refused sheet (audit L2).
 *
 * `keep=picked` (from the Remove sheet, "Same person as someone else"): the person shown is the copy
 * being removed, and the one picked is kept.
 */
export function SamePerson({ treeKey: key, store, state, index }: TreeCtx) {
  const t = useVeedu();
  const today = getToday();
  const navigation = useNavigation();
  const anchorId = useParam('anchor');
  const keepPicked = useParam('keep') === 'picked';
  const person = anchorId ? index.get(anchorId) : undefined;
  const [q, setQ] = useState('');
  const [ask, setAsk] = useState<Person | null>(null);
  const [refused, setRefused] = useState<{ person: Person; problem: MergeProblem } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const view = state.view!;
  // Worked out once when the screen opens, so the rows never jump while it is open.
  const guesses = useMemo(() => (person ? mergeGuesses(view, index, person.id, keepPicked) : []), [person?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const problems = useMemo(() => new Map<string, MergeProblem | null>(), [index]);
  const problemOf = (p: Person): MergeProblem | null => {
    if (!person) return null;
    if (!problems.has(p.id)) problems.set(p.id, keepPicked ? mergeProblem(view, index, p.id, person.id) : mergeProblem(view, index, person.id, p.id));
    return problems.get(p.id)!;
  };
  // The list follows the typing after a short pause: each row runs the server's merge to see whether it
  // would be refused, so not on every letter (code review 11).
  const [typed, setTyped] = useState('');
  useEffect(() => {
    const now = plainText(q).trim();
    if (!now) return setTyped('');
    const id = setTimeout(() => setTyped(now), 250);
    return () => clearTimeout(id);
  }, [q]);
  const rows = useMemo(() => {
    if (!person || !typed) return [];
    const rank: Record<NameMatch, number> = { start: 0, contains: 1, close: 2 };
    const out: { p: Person; score: number }[] = [];
    for (const p of index.people) {
      if (p.isPlaceholder || p.id === person.id || !p.calledName.trim()) continue;
      const m = [matchName(typed, p.calledName), matchName(typed, p.legalName)].filter((x): x is NameMatch => !!x).sort((a, b) => rank[a] - rank[b])[0];
      if (m) out.push({ p, score: rank[m] });
    }
    return out
      .map((x) => ({ ...x, problem: problemOf(x.p) }))
      .sort((a, b) => (a.problem ? 1 : 0) - (b.problem ? 1 : 0) || a.score - b.score || a.p.calledName.localeCompare(b.p.calledName, undefined, { sensitivity: 'base' }));
  }, [typed, index, person?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!person || person.isPlaceholder) return <BadLink text="This person is no longer in the tree." />;
  const name = person.calledName;
  const title = `Same person as ${name}`;
  const fallback = personHref(key, person.id);
  const pair = (picked: Person) => (keepPicked ? { keep: picked, copy: person } : { keep: person, copy: picked });

  const choose = (p: Person) => {
    setLeaving(false);
    const problem = problemOf(p);
    if (problem) return setRefused({ person: p, problem });
    field.current?.blur();
    setAsk(p);
  };
  const merge = () => {
    if (!ask) return;
    const { keep, copy } = pair(ask);
    setAsk(null);
    mergeWithUndo({ store, view, navigation, treeKey: key, keep, copy, text: mergeCopy(index, keep, copy) });
  };

  const row = (p: Person, i: number, problem: MergeProblem | null) => {
    // A refused row says why in its line ("Rosa chechi's mother"), and still opens: the refused sheet (audit L2).
    const line = problem?.kind === 'loop' && / is (.+'s .+)\.$/.test(problem.sentence) ? problem.sentence.replace(/^.* is (.+'s .+)\.$/, '$1') : join(whoLine(index, p), ageText(p, today));
    const real = realName(p);
    const does = problem ? "Can't be the same person." : `Opens: make ${p.calledName} and ${name} one person.`;
    return (
      <PersonRow
        personId={p.id}
        key={p.id}
        name={p.calledName}
        line={line}
        realName={real}
        gender={p.gender}
        photo={p.photo}
        inMemory={p.inMemory}
        divider={i > 0}
        accessibilityLabel={findRowLabel({ name: p.calledName, realName: real, inMemory: p.inMemory, gender: p.gender, line, relation: true, does })}
        onPress={() => choose(p)}
      />
    );
  };
  const keepCopy = ask ? pair(ask) : null;

  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack(fallback)} />} status={<StatusLine state={state} onRetry={() => store.retryNow()} warningsOnly />} onUserScroll={() => field.current?.isFocused() && field.current.blur()}>
      <Title overline="In the tree twice">{title}</Title>
      <Input
        ref={field}
        label={`${title}. Type a name`}
        value={q}
        onChangeText={(v) => setQ(plainText(v))}
        placeholder="Type a name"
        autoCapitalize="words"
        // With guesses the keyboard waits for a tap, so the guesses show (as on the find screen at large text).
        autoFocus={guesses.length === 0}
        returnKeyType="done"
        blurOnSubmit
        style={{ marginTop: 12 }}
      />
      {!typed && guesses.length ? (
        <>
          <GroupHeader title="Is it one of these?" first />
          <View style={{ marginHorizontal: -t.space.gutter }}>{guesses.map((p, i) => row(p, i, null))}</View>
        </>
      ) : null}
      {!typed && !guesses.length ? <Muted style={{ marginTop: 16 }}>Type a name to check the tree.</Muted> : null}
      {typed && rows.length ? (
        <>
          <GroupHeader title="In the tree" first />
          <View style={{ marginHorizontal: -t.space.gutter }}>{rows.map((r, i) => row(r.p, i, r.problem))}</View>
        </>
      ) : null}
      {typed && !rows.length ? (
        <Txt variant="body" style={{ marginTop: 20 }}>
          {`No one called "${typed}" yet.`}
        </Txt>
      ) : null}

      <MergeConfirm index={index} keep={keepCopy?.keep ?? null} copy={keepCopy?.copy ?? null} onKeep={() => setAsk(null)} onMerge={merge} />
      <MergeRefused
        picked={refused?.person ?? null}
        other={person}
        problem={refused?.problem ?? null}
        instant={leaving}
        onClose={() => setRefused(null)}
        onOpen={(how) => {
          const id = refused!.person.id;
          setLeaving(true);
          setRefused(null);
          router.push(how === 'page' ? personHref(key, id) : editHref(key, id));
        }}
      />
    </Screen>
  );
}
