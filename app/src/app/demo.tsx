import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, StepLayout, StepTitle, TextLink, Txt } from '@/components';
import { useFamily } from '@/store';

/**
 * "See an example family": a development route that loads the sample family
 * (src/model/seed.ts) with Tony as the viewer, for development, demos and
 * screenshots. Open /demo in the browser or with a deep link.
 *
 * On in development builds, or in any build made with EXPO_PUBLIC_DEMO=1.
 * Otherwise it goes Home. It replaces the family on this phone, so it asks
 * first when there is one.
 */
const ENABLED = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';

export default function Demo() {
  const { loadExampleFamily, graph, onboardingStep } = useFamily();
  const hasFamily = graph.allPeople().length > 0 && onboardingStep === 'done';
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    await loadExampleFamily();
    router.replace('/');
  };

  useEffect(() => {
    if (ENABLED && !hasFamily && !loading) void load();
    // Run once on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ENABLED) return <Redirect href="/" />;
  if (!hasFamily || loading) {
    return (
      <StepLayout foot={null}>
        <Txt style={{ marginTop: 24 }}>Opening the example family.</Txt>
      </StepLayout>
    );
  }
  return (
    <StepLayout
      centerBody
      foot={
        <>
          <Button kind="primary" label="Replace with the example family" onPress={load} />
          <TextLink center label="Keep my family" onPress={() => router.replace('/')} />
        </>
      }>
      <StepTitle title="See an example family" helper="This phone already has a family. The example family replaces it. This is for development only." />
    </StepLayout>
  );
}
