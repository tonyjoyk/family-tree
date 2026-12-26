import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, FieldLabel, goBackTo, QuietLine, StepBar, StepLayout, StepTitle, Toggle, Txt } from '@/components';
import { meOf, ONBOARDING_ROUTES, stepLabel } from '@/onboarding/flow';
import { useFamily } from '@/store';

/** O2 "First, you" (Step 1 of 4). Creates "me", the centre of the app. No skip. */
export default function You() {
  const { onboarding } = useFamily();
  const saved = meOf(onboarding.state());
  const [name, setName] = useState(saved?.calledName ?? '');
  const [gender, setGender] = useState<'male' | 'female' | null>(
    saved?.gender === 'male' || saved?.gender === 'female' ? saved.gender : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const next = async () => {
    if (busy) return;
    setBusy(true);
    const result = await onboarding.saveMe({ calledName: name, gender });
    setBusy(false);
    if (result.kind === 'invalid') return setError(result.error);
    setError(null);
    router.push(ONBOARDING_ROUTES.father as never);
  };

  return (
    <StepLayout
      top={<StepBar step={stepLabel('me')} onBack={() => goBackTo(ONBOARDING_ROUTES.welcome)} />}
      foot={<Button kind="primary" label="Next" onPress={next} />}>
      <StepTitle title="First, you" />
      <Field
        label="Name the family uses"
        tag="(needed)"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (error && v.trim()) setError(null);
        }}
        helper="What people at home call you. A pet name is fine."
        error={error}
        inputProps={{ returnKeyType: 'next', onSubmitEditing: next, autoCapitalize: 'words' }}
      />
      <View style={{ height: 16 }} />
      <FieldLabel label="Are you a son or a daughter?" tag="(if you want)" />
      <Toggle
        label="Are you a son or a daughter?"
        options={[
          { value: 'male', label: 'Son' },
          { value: 'female', label: 'Daughter' },
        ]}
        value={gender}
        onChange={setGender}
      />
      <Txt variant="secondary" style={{ marginTop: 6 }}>
        This sets words like brother and sister.
      </Txt>
      <QuietLine text="Setting this up for someone else? Type their name. The app shows the family from their side." />
    </StepLayout>
  );
}
