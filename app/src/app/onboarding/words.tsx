import { router } from 'expo-router';
import { useState } from 'react';

import { Button, goBackTo, StepBar, StepLayout, StepTitle, TextLink, Txt, WordsChooser, type WordsSelection } from '@/components';
import type { Person } from '@/model';
import { ONBOARDING_ROUTES, parentOf, stepLabel } from '@/onboarding/flow';
import { termPackIdFor } from '@/store/settings';
import { useFamily } from '@/store';

/**
 * O5 "What do you call them?" (Step 4 of 4). The word pack is chosen by
 * naming the user's own parents. Nothing is preselected on the first visit;
 * Next stays off until a row is chosen.
 */
export default function Words() {
  const { onboarding } = useFamily();
  const state = onboarding.state();
  const me = state.settings.viewerId;
  const parents = [parentOf(state, 'father'), parentOf(state, 'mother')].filter((p): p is Person => !!p);
  const savedOwn = state.settings.ownWordsByViewer?.[me] ?? {};
  const chosenBefore = state.settings.termPackByViewer?.[me];
  const [selection, setSelection] = useState<WordsSelection>(() => {
    if (!chosenBefore) return null;
    if (chosenBefore === 'en' && parents.some((p) => savedOwn[p.id])) return { kind: 'own' };
    return { kind: 'pack', packId: termPackIdFor(state.settings, me) ?? 'en' };
  });
  const [ownWords, setOwnWords] = useState<Record<string, string>>(savedOwn);
  const [error, setError] = useState<string | null>(null);

  const next = async () => {
    if (!selection) return setError('Pick one, or tap Skip.');
    if (selection.kind === 'pack') await onboarding.saveWords({ kind: 'pack', packId: selection.packId });
    else await onboarding.saveWords({ kind: 'own', words: Object.fromEntries(parents.map((p) => [p.id, ownWords[p.id] ?? ''])) });
    router.push(ONBOARDING_ROUTES.reveal as never);
  };
  const skip = async () => {
    await onboarding.skipWords();
    router.push(ONBOARDING_ROUTES.reveal as never);
  };

  return (
    <StepLayout
      top={<StepBar step={stepLabel('words')} onBack={() => goBackTo(ONBOARDING_ROUTES.mother)} />}
      foot={
        <>
          <Button kind="primary" label="Next" onPress={next} disabled={!selection} />
          <TextLink center label="Skip, use English words" onPress={skip} />
        </>
      }>
      <StepTitle title="What do you call them?" helper="Pick the words your family uses. You can change this later." />
      <WordsChooser
        selection={selection}
        onSelect={(s) => {
          setSelection(s);
          setError(null);
        }}
        parents={parents}
        ownWords={ownWords}
        onOwnWordsChange={setOwnWords}
      />
      {error ? (
        <Txt variant="body" bold style={{ marginTop: 12 }}>
          {error}
        </Txt>
      ) : null}
    </StepLayout>
  );
}
