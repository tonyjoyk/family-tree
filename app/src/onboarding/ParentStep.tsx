import { router } from 'expo-router';
import { useState } from 'react';

import { Button, DateFields, Field, goBackTo, Sheet, SheetRow, StatedLine, StepBar, StepLayout, StepTitle, TextLink, type DateParts } from '@/components';
import { useFamily } from '@/store';

import {
  deathFromParts,
  ONBOARDING_ROUTES,
  parentOf,
  partsFromDeath,
  stepLabel,
  type ParentSlot,
  type SameFamilyAnswer,
  type SameFamilyQuestion,
} from './flow';

const COPY = {
  father: {
    step: 'father',
    title: 'Your father',
    nameHelper: 'What most people call him.',
    familyLabel: 'His family name',
    familyHelper: 'The family or house he was born into. A surname or a house name.',
    withUs: 'He is with us.',
    inMemory: 'He is in our memory.',
    dayLabel: 'The day he passed away',
    skip: 'Skip, add him later',
    back: ONBOARDING_ROUTES.me,
    next: ONBOARDING_ROUTES.mother,
  },
  mother: {
    step: 'mother',
    title: 'Your mother',
    nameHelper: 'What most people call her.',
    familyLabel: 'Her family name before she married',
    familyHelper: "The family she was born into. It may be different from your father's.",
    withUs: 'She is with us.',
    inMemory: 'She is in our memory.',
    dayLabel: 'The day she passed away',
    skip: 'Skip, add her later',
    back: ONBOARDING_ROUTES.father,
    next: ONBOARDING_ROUTES.words,
  },
} as const;

/**
 * O3 "Your father" and O4 "Your mother" (Steps 2 and 3 of 4), with the
 * in-memory variant (O3b) and the same-family-name sheet (O4b).
 * A short version of the add form: one needed field, one optional field,
 * the stated line. Next saves; Back then Next updates the same person.
 */
export function ParentStep({ slot }: { slot: ParentSlot }) {
  const c = COPY[slot];
  const { onboarding, graph } = useFamily();
  const saved = parentOf(onboarding.state(), slot);
  const [name, setName] = useState(saved?.calledName ?? '');
  const [family, setFamily] = useState(graph.house(saved?.houseId)?.name ?? '');
  const [inMemory, setInMemory] = useState(saved?.lifeStatus === 'inMemory');
  const [day, setDay] = useState<DateParts>(() => partsFromDeath(saved?.death));
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [question, setQuestion] = useState<SameFamilyQuestion | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (answer?: SameFamilyAnswer) => {
    if (busy) return;
    const parsed = inMemory ? deathFromParts(day) : {};
    if (parsed.error) return setDateError(parsed.error);
    setDateError(null);
    setBusy(true);
    const result = await onboarding.saveParent(slot, { calledName: name, familyName: family, inMemory, death: parsed.death }, answer);
    setBusy(false);
    if (result.kind === 'invalid') return setError(result.error);
    setError(null);
    if (result.kind === 'ask') return setQuestion(result.question);
    setQuestion(null);
    router.push(c.next as never);
  };

  const skip = async () => {
    await onboarding.skipParent(slot);
    router.push(c.next as never);
  };

  return (
    <StepLayout
      top={<StepBar step={stepLabel(c.step)} onBack={() => goBackTo(c.back)} />}
      foot={
        <>
          <Button kind="primary" label="Next" onPress={() => save()} />
          {/* Clearing a saved parent is not offered here: remove lives in Details. */}
          {saved ? null : <TextLink center label={c.skip} onPress={skip} />}
        </>
      }>
      <StepTitle title={c.title} />
      <Field
        label="Name the family uses"
        tag="(needed)"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (error && v.trim()) setError(null);
        }}
        helper={c.nameHelper}
        error={error}
        inputProps={{ autoCapitalize: 'words', returnKeyType: 'next' }}
      />
      <Field label={c.familyLabel} tag="(if you know it)" value={family} onChangeText={setFamily} helper={c.familyHelper} inputProps={{ autoCapitalize: 'words' }} />
      <StatedLine text={inMemory ? c.inMemory : c.withUs} onPress={() => setInMemory(!inMemory)} />
      {inMemory ? <DateFields label={c.dayLabel} tag="(if you know it)" value={day} onChange={setDay} error={dateError} /> : null}

      <Sheet visible={!!question} title="Is this the same family?" helper={question?.helper} onClose={() => setQuestion(null)}>
        <SheetRow title="Yes, the same family." sub="They are relatives from one family." onPress={() => save('same')} />
        <SheetRow title="No, two families with the same name." sub="They only share the name." onPress={() => save('different')} />
      </Sheet>
    </StepLayout>
  );
}
