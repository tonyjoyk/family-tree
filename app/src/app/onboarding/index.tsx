import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { Button, QuietLine, StepLayout, StepTitle } from '@/components';
import { ONBOARDING_ROUTES, routeForStep } from '@/onboarding/flow';
import { useFamily } from '@/store';

/** Only the first open of this screen in a session may jump ahead (to the first unfinished step). */
let resumeChecked = false;

/**
 * O1 Welcome. Shown when the phone holds no family. If the app was closed
 * mid-way, it reopens at the first unfinished step instead (P7).
 */
export default function Welcome() {
  const { onboardingStep } = useFamily();
  const [resumeTo] = useState(() => {
    const target = !resumeChecked && onboardingStep !== 'me' ? routeForStep(onboardingStep) : null;
    resumeChecked = true;
    return target;
  });
  if (resumeTo) return <Redirect href={resumeTo as never} />;

  return (
    <StepLayout centerBody foot={<Button kind="primary" label="Start my family" onPress={() => router.push(ONBOARDING_ROUTES.me as never)} />}>
      <StepTitle
        title="Your family, by name"
        helper={['See who everyone is to you, and what you call them.', 'Start with yourself and your parents. It takes about two minutes.']}
      />
      <QuietLine divider text="Everything stays on this phone. No account is needed." />
    </StepLayout>
  );
}
