import { useMemo } from 'react';
import { View } from 'react-native';

import { Button, EmptyBox, goBackTo, GroupHead, PersonCard, StepBar, StepLayout, StepTitle, Txt } from '@/components';
import { buildReveal, NOT_ADDED_YET } from '@/onboarding/reveal';
import { ONBOARDING_ROUTES } from '@/onboarding/flow';
import { useFamily } from '@/store';

/**
 * O6 "Your family has started": the two sides as two families, then Home.
 * "See my family" ends the first run; it never shows again on this phone.
 */
export default function Started() {
  const { graph, relations, onboarding } = useFamily();
  const model = useMemo(() => buildReveal(graph, relations), [graph, relations]);
  return (
    <StepLayout
      top={<StepBar onBack={() => goBackTo(ONBOARDING_ROUTES.words)} />}
      // Finishing flips the root guard, which opens Home (src/app/_layout.tsx).
      foot={<Button kind="primary" label={model.button} onPress={() => onboarding.finish()} />}>
      <StepTitle title={model.title} />
      <View style={{ marginTop: 4 }}>
        <PersonCard card={model.me} />
      </View>
      {model.groups.map((g) => (
        <View key={g.key}>
          <GroupHead title={g.title} />
          {g.card ? <PersonCard card={g.card} /> : <EmptyBox text={NOT_ADDED_YET} />}
        </View>
      ))}
      <Txt variant="body" style={{ marginTop: 12, marginHorizontal: 8 }}>
        {model.helper}
      </Txt>
    </StepLayout>
  );
}
