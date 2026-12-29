import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { familyLabel } from '@/beta/model/labels';
import { findErrorText, isWrongCode, joinedText, joinErrorText, type LastSearch, rowSecondLine, searchStep, typedCodeProblem } from '@/beta/model/manyTrees';
import type { FoundTree } from '@/remote/api';
import { api, getStore, noteTree, rememberTree } from '@/remote/useTree';
import { useVeedu } from '@/theme/veedu';

import { track } from '../metrics';
import { goBack, treeHref } from '../nav';
import { Screen, Title, TopBar } from '../ui/chrome';
import { openTreeEntry } from '../ui/entry';
import { CodeInput, ErrorText, FieldBlock, Input } from '../ui/form';
import { Avatar, Button, Icon, Muted, TextLink, Txt } from '../ui/kit';
import { useRevealOnError } from './common';

/** Typing pauses this long before a search is sent. */
const DEBOUNCE_MS = 400;

/**
 * Join a family tree (multi-tree-directions-audit.md section 3, screens 6 and 7): find the family by
 * name (a picker: no black button, tapping a row chooses), then type its family code on a page of its
 * own. Back from the code page returns to the list with the typed name kept.
 */
export function JoinTreeScreen() {
  const [typed, setTyped] = useState('');
  const [last, setLast] = useState<LastSearch | null>(null);
  const [chosen, setChosen] = useState<{ tree: FoundTree; among: number } | null>(null);
  // Usage counts (success-metrics.md, flow 10): the page opened; "no result" and a family picked at most once a visit.
  const noResult = useRef(false);
  const picked = useRef(false);
  useEffect(() => {
    track('join_open');
  }, []);
  const sawNothing = () => {
    if (noResult.current) return;
    noResult.current = true;
    track('join_noresult');
  };
  if (chosen) return <JoinCode tree={chosen.tree} among={chosen.among} onBack={() => setChosen(null)} />;
  return (
    <FindFamily
      typed={typed}
      setTyped={setTyped}
      last={last}
      setLast={setLast}
      onNothing={sawNothing}
      onChoose={(tree, among) => {
        if (!picked.current) track('join_pick');
        picked.current = true;
        setChosen({ tree, among });
      }}
    />
  );
}

function FindFamily({
  typed,
  setTyped,
  last,
  setLast,
  onNothing,
  onChoose,
}: {
  typed: string;
  setTyped: (v: string) => void;
  last: LastSearch | null;
  setLast: (v: LastSearch) => void;
  onNothing: () => void;
  onChoose: (tree: FoundTree, among: number) => void;
}) {
  const t = useVeedu();
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const step = searchStep(typed, submitted, last);

  useEffect(() => {
    if (step.kind !== 'fetch') return;
    const mine = ++seq.current;
    const id = setTimeout(
      async () => {
        setBusy(true);
        try {
          const res = await api.findTrees(step.q);
          if (mine !== seq.current) return;
          setError(null);
          setLast({ q: step.q, ...res });
        } catch (e) {
          if (mine === seq.current) setError(findErrorText(e));
        } finally {
          if (mine === seq.current) setBusy(false);
        }
      },
      submitted ? 0 : DEBOUNCE_MS,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.kind === 'fetch' ? step.q : null, submitted]);

  const results = step.kind === 'local' ? step.results : null;
  const nothing = !!results && !results.length;
  useEffect(() => {
    if (nothing) onNothing();
  }, [nothing]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = step.kind === 'local' && !!last && last.more && results === last.results;

  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack('/')} />}>
      <Title>Join a family tree</Title>
      <FieldBlock label="Family name" hint="Type the first 4 letters." error={error}>
        <Input
          label="Family name"
          value={typed}
          onChangeText={(v) => {
            setTyped(v);
            setSubmitted(false);
          }}
          autoFocus
          autoCapitalize="words"
          returnKeyType="search"
          onSubmitEditing={() => setSubmitted(true)}
          placeholder="Family name"
        />
      </FieldBlock>
      {step.kind === 'fetch' && busy ? (
        <View style={{ marginTop: 20, alignItems: 'flex-start' }} accessibilityLabel="Searching">
          <ActivityIndicator color={t.color.ink} />
        </View>
      ) : null}
      {results && results.length ? (
        <View style={{ marginTop: 16 }} accessibilityLiveRegion="polite" aria-live="polite">
          {results.map((r, i) => (
            <FoundRow key={r.id} tree={r} first={i === 0} onPress={() => onChoose(r, results.length)} />
          ))}
          {more ? <Muted style={{ marginTop: 12 }}>Type more of the name.</Muted> : null}
        </View>
      ) : null}
      {results && !results.length ? (
        <View style={{ marginTop: 24, gap: 4 }} accessibilityLiveRegion="polite" aria-live="polite">
          <Txt variant="bodyStrong">No family tree found with this name.</Txt>
          <Muted>Check the spelling, or ask your family for the link.</Muted>
        </View>
      ) : null}
    </Screen>
  );
}

/** One result: family avatar, "Kokkad family", the month started when two share a name, chevron. */
function FoundRow({ tree, first, onPress }: { tree: FoundTree; first: boolean; onPress: () => void }) {
  const t = useVeedu();
  const name = familyLabel(tree.name);
  const second = rowSecondLine(tree);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={second ? `${name}. ${second}` : name}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 72,
        paddingVertical: 12,
        borderTopWidth: first ? 1 : 0,
        borderBottomWidth: 1,
        borderColor: t.color.hairline,
        backgroundColor: pressed ? t.color.surface : t.color.bg,
      })}>
      <Avatar name={name} square tintIndex={0} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="name">{name}</Txt>
        {second ? (
          <Txt variant="meta" color={t.color.inkMuted}>
            {second}
          </Txt>
        ) : null}
      </View>
      <Icon name="chev" color={t.color.border} size={20} />
    </Pressable>
  );
}

function JoinCode({ tree, among, onBack }: { tree: FoundTree; among: number; onBack: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = familyLabel(tree.name);
  const started = rowSecondLine(tree);
  useRevealOnError(error, 'join-code-field');

  const open = async () => {
    if (busy) return;
    const problem = typedCodeProblem(code);
    if (problem) {
      setError(problem);
      setWrong(false);
      return;
    }
    setBusy(true);
    try {
      const { key } = await api.joinTree(tree.id, code);
      track('join_done');
      await rememberTree(key);
      await noteTree(key, tree.name);
      getStore(key).showFlash(joinedText(tree.name));
      // An opening: "Which one is you?" straight away, unless this phone knows her in the tree (routing rule 9).
      openTreeEntry(key, { ask: true });
      router.replace(treeHref(key));
    } catch (e) {
      setBusy(false);
      setError(joinErrorText(e));
      setWrong(isWrongCode(e));
      if (isWrongCode(e)) track('join_wrongcode');
    }
  };

  return (
    <Screen top={<TopBar left="back" onLeft={onBack} />} dockEdge dock={<Button label={busy ? 'Opening…' : 'Open the tree'} onPress={open} disabled={busy} />}>
      {/* "family tree" never splits, so "tree" is never alone on the second line (built-screens audit 5). */}
      <Title sub={started ? <Muted>{started}</Muted> : undefined}>{`Join the ${name}\u00A0tree`}</Title>
      <View nativeID="join-code-field">
        <FieldBlock label="Family code" hint="5 numbers. Ask someone in the family.">
          <CodeInput label="Family code" value={code} onChange={setCode} onSubmit={open} invalid={!!error} />
        </FieldBlock>
        {error ? <ErrorText text={error} /> : null}
        {error && wrong && among > 1 ? (
          <View style={{ marginTop: 4 }}>
            <TextLink label="Pick another family" variant="body" onPress={onBack} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
