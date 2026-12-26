import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cleanFamilyName } from '@/beta/model/labels';
import { ApiError } from '@/remote/api';
import { api, getStore, rememberedTree, rememberTree } from '@/remote/useTree';
import { useVeedu } from '@/theme/veedu';

import { shareHref } from '../nav';
import { Screen, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Button, Icon, Muted, SvgPicture, Txt } from '../ui/kit';
import { ILLO_HERO } from '../ui/svgs';
import { useParam } from './common';

/** The spec's example family name for the S0b hint. */
const FAMILY_EXAMPLE = 'For example, Kokkad. You can add more families later.';

/**
 * S0 Start. With a remembered tree, `/` reopens it; `/?new=1` always shows
 * Start (from the bad-link screen).
 */
export function StartScreen() {
  const isNew = useParam('new') === '1';
  const [checked, setChecked] = useState(isNew);
  const [step, setStep] = useState<'a' | 'b'>('a');

  useEffect(() => {
    if (isNew) return;
    let live = true;
    rememberedTree().then((key) => {
      if (!live) return;
      if (key) router.replace(`/t/${key}`);
      else setChecked(true);
    });
    return () => {
      live = false;
    };
  }, [isNew]);

  if (!checked) return <View style={{ flex: 1 }} />;
  return step === 'a' ? <Welcome onStart={() => setStep('b')} /> : <NameFamily onBack={() => setStep('a')} />;
}

function Welcome({ onStart }: { onStart: () => void }) {
  const t = useVeedu();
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
    <Screen top={<TopBar />} dock={<Button label="Start a family tree" onPress={onStart} />}>
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <SvgPicture svg={ILLO_HERO} width={260} height={168} />
      </View>
      <Txt variant="display" style={{ textAlign: 'center' }} accessibilityRole="header" aria-level={1}>
        Veedu
      </Txt>
      <Txt variant="body" style={{ textAlign: 'center', marginTop: 8, color: t.color.ink }}>
        One family tree that your whole family builds together.
      </Txt>
      <View style={{ marginTop: 28, gap: 18, paddingHorizontal: 4 }}>
        {point('One link for everyone', 'The whole family sees the same tree.')}
        {point('Nothing to sign up for', 'Open the link and start adding people.')}
      </View>
    </Screen>
  );
}

function NameFamily({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    const clean = cleanFamilyName(name);
    if (!clean) {
      setError('Please type the family name.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { key, snapshot } = await api.createTree(clean);
      getStore(key, snapshot);
      await rememberTree(key);
      router.replace(shareHref(key, true));
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && (e.status === 403 || e.status === 405)) setError('New family trees are switched off for now. Ask your family for the link.');
      else setError("Couldn't reach Veedu. Check your connection and try again.");
    }
  };

  return (
    <Screen top={<TopBar left="back" onLeft={onBack} />} dock={<Button label={busy ? 'Starting…' : 'Start'} onPress={start} disabled={busy} />}>
      <Title>Start your family tree</Title>
      <FieldBlock label="What is your family called?" hint={FAMILY_EXAMPLE} error={error}>
        <Input
          label="What is your family called?"
          value={name}
          onChangeText={setName}
          autoFocus
          autoCapitalize="words"
          returnKeyType="go"
          onSubmitEditing={start}
          invalid={!!error}
          placeholder="Family name"
        />
      </FieldBlock>
    </Screen>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
});
