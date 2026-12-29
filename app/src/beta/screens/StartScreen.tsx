import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { LIMITS } from '../../../api/_lib/limits';
import { cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { chosenCodeProblem, createErrorText, sayName } from '@/beta/model/manyTrees';
import type { MyTree } from '@/remote/myTrees';
import { api, getStore, myTrees, noteTree, rememberedTree, rememberTree } from '@/remote/useTree';
import { useVeedu } from '@/theme/veedu';

import { ApiError } from '@/remote/api';

import { hold, type Held, track } from '../metrics';
import { goBack, shareHref, treeHref } from '../nav';
import { openTreeEntry } from '../ui/entry';
import { Screen, Title, TopBar } from '../ui/chrome';
import { CodeInput, FieldBlock, Input } from '../ui/form';
import { Button, FamilyCard, Icon, Muted, SvgPicture, TextLink, Txt } from '../ui/kit';
import { ILLO_HERO } from '../ui/svgs';
import { useParam, useRevealOnError } from './common';

/** The spec's example family name for the S0b hint. */
const FAMILY_EXAMPLE = 'For example, Parambil. You can add more families later.';

/**
 * Start (multi-tree-directions-audit.md section 3, screens 1 to 4). With a remembered tree, `/` reopens
 * it; `/?new=1` (the bad-link screen) and `/?from=<key>` ("Other family trees" inside a tree, with
 * Back) always show Start. Trees opened on this phone are listed above the two buttons.
 */
export function StartScreen() {
  const isNew = useParam('new') === '1';
  const from = useParam('from');
  const [checked, setChecked] = useState(isNew || !!from);
  const [trees, setTrees] = useState<MyTree[] | null>(null);
  const [step, setStep] = useState<'start' | 'name' | 'code'>('start');
  const [name, setName] = useState('');

  useEffect(() => {
    let live = true;
    myTrees().then((list) => live && setTrees(list));
    if (!isNew && !from) {
      rememberedTree().then((key) => {
        if (!live) return;
        if (key) {
          // Reopening the last tree is opening it: on to a family page (your-families step 1).
          openTreeEntry(key);
          router.replace(`/t/${key}`);
        }
        else setChecked(true);
      });
    }
    return () => {
      live = false;
    };
  }, [isNew, from]);

  // Usage counts (success-metrics.md, flow 9): Start tapped and the code step reached, each once a visit
  // (Back and forward again is the same start), and the end.
  const counted = useRef({ start_open: false, start_code_step: false });
  // A refused code counts as a stop only if this visit never starts the tree: held until Start is left.
  const refused = useRef<Held | null>(null);
  useEffect(() => () => refused.current?.keep(), []);
  const once = (k: keyof typeof counted.current) => {
    if (counted.current[k]) return;
    counted.current[k] = true;
    track(k);
  };
  if (!checked || !trees) return <View style={{ flex: 1 }} />;
  if (step === 'name')
    return (
      <NameFamily
        name={name}
        setName={setName}
        onBack={() => setStep('start')}
        onDone={() => {
          once('start_code_step');
          setStep('code');
        }}
      />
    );
  if (step === 'code') return <ChooseCode name={cleanFamilyName(name)} onBack={() => setStep('name')} onRefused={() => (refused.current ??= hold('start_refused'))} onFinished={() => refused.current?.drop()} />;
  return <Welcome trees={trees} onBack={from ? () => goBack(treeHref(from)) : undefined} onStart={() => {
        once('start_open');
        setStep('name');
      }} />;
}

function Welcome({ trees, onStart, onBack }: { trees: MyTree[]; onStart: () => void; onBack?: () => void }) {
  const t = useVeedu();
  const narrow = useWindowDimensions().width < 360;
  // Both doors stay in the dock while the content scrolls above them, so both are reachable at 200% text.
  const dock = (
    <View style={{ gap: 8 }}>
      <Button label="Start a family tree" onPress={onStart} />
      <Button kind="secondary" label="Join a family tree" onPress={() => router.push('/join')} />
    </View>
  );
  const top = <TopBar left={onBack ? 'back' : undefined} onLeft={onBack} />;
  // The privacy note, one tap from Start (PRIVACY-NOTE.md).
  const privacy = (
    <View style={{ marginTop: 16, alignItems: 'flex-start' }}>
      <TextLink label="Who can see your family tree" onPress={() => router.push('/privacy')} />
    </View>
  );
  if (trees.length) {
    return (
      <Screen top={top} dock={dock} dockEdge>
        <Title>Your family trees</Title>
        <View style={{ gap: 8, marginTop: 16 }}>
          {trees.map((tree, i) => (
            <FamilyCard key={tree.key} name={familyLabel(tree.name || 'Family tree')} tintIndex={i} onPress={() => {
                openTreeEntry(tree.key);
                router.replace(treeHref(tree.key));
              }}
            />
          ))}
        </View>
        {privacy}
      </Screen>
    );
  }
  const point = (title: string, line: string) => (
    <View style={styles.point}>
      <Icon name="check" size={20} strokeWidth={2.5} style={{ marginTop: 3 }} />
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        <Muted>{line}</Muted>
      </View>
    </View>
  );
  return (
    <Screen top={top} dock={dock} dockEdge>
      {/* A smaller drawing on a narrow phone, so both points stay above the buttons at 320 × 640. */}
      <View style={{ alignItems: 'center', marginVertical: narrow ? 16 : 24 }}>
        <SvgPicture svg={ILLO_HERO} width={narrow ? 200 : 260} height={narrow ? 129 : 168} />
      </View>
      {/* The lockup above already says "Veedu"; the sentence is the heading (built-screens audit 6, playbook p.21). */}
      <Txt
        variant="heading"
        weight="semibold"
        style={{ textAlign: 'center', fontSize: Math.round(22 * t.textScale), lineHeight: Math.round(28 * t.textScale), color: t.color.ink }}
        accessibilityRole="header"
        aria-level={1}>
        One family tree that your whole family builds together.
      </Txt>
      <View style={{ marginTop: 24, gap: 18, paddingHorizontal: 4 }}>
        {point('One link for everyone', 'The whole family sees the same tree.')}
        {point('Nothing to sign up for', 'Open the link, or find your family and type its code.')}
      </View>
      {privacy}
    </Screen>
  );
}

/** Step 1: the family name. "Choose a code" checks that a tree can be started now, before a code is chosen. */
function NameFamily({ name, setName, onBack, onDone }: { name: string; setName: (v: string) => void; onBack: () => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const next = async () => {
    if (busy) return;
    if (!cleanFamilyName(name)) {
      setError('Please type the family name.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.checkCreate();
      setBusy(false);
      onDone();
    } catch (e) {
      // A refusal here is not counted as refused: she stopped at the name (definition 9).
      setBusy(false);
      setError(createErrorText(e));
    }
  };

  return (
    <Screen top={<TopBar left="back" onLeft={onBack} />} dock={<Button label="Choose a code" onPress={next} disabled={busy} />}>
      <Title overline="Step 1 of 2">Start your family tree</Title>
      <FieldBlock label="What is your family called?" hint={FAMILY_EXAMPLE} error={error}>
        <Input
          label="What is your family called?"
          value={name}
          onChangeText={setName}
          autoFocus
          autoCapitalize="words"
          returnKeyType="go"
          onSubmitEditing={next}
          invalid={!!error}
          placeholder="Family name"
          maxLength={LIMITS.maxNameLength}
        />
      </FieldBlock>
    </Screen>
  );
}

/** Step 2: the family code. Nothing is suggested or filled in; only two patterns are refused. */
function ChooseCode({ name, onBack, onRefused, onFinished }: { name: string; onBack: () => void; onRefused: () => void; onFinished: () => void }) {
  const t = useVeedu();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useRevealOnError(error, 'choose-code-field');

  const start = async () => {
    if (busy) return;
    const problem = chosenCodeProblem(code);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { key, snapshot } = await api.createTree(name, code);
      track('start_done');
      onFinished();
      getStore(key, snapshot);
      await rememberTree(key);
      await noteTree(key, snapshot.tree.name);
      router.replace(shareHref(key, true));
    } catch (e) {
      // The server said no (not a lost connection): a stop only if this visit doesn't go on to finish.
      if (e instanceof ApiError) onRefused();
      setBusy(false);
      setError(createErrorText(e));
    }
  };

  return (
    <Screen top={<TopBar left="back" onLeft={onBack} />} dockEdge dock={<Button label={busy ? 'Starting…' : 'Start the tree'} onPress={start} disabled={busy} />}>
      <Title overline="Step 2 of 2">Choose a family code</Title>
      <View nativeID="choose-code-field">
        <FieldBlock label="Family code" hint="5 numbers your family will remember." error={error}>
          <CodeInput label="Family code" value={code} onChange={setCode} onSubmit={start} invalid={!!error} />
        </FieldBlock>
      </View>
      <Txt variant="body" style={{ marginTop: 16, color: t.color.ink }}>
        {`Anyone who finds ${sayName(name)} and types this code can open and change the tree.`}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
});
