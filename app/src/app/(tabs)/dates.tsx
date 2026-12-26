import { router } from 'expo-router';

import { Body, Screen, TopBar, Txt, ViewerControl } from '@/components';
import { initialOf } from '@/kinship';
import { useFamily } from '@/store';

/**
 * Dates, "Birthdays and Ormma days" (E3, P12). STUB.
 *
 * TODO(dates), for the screen builder:
 * - Rows for every person with a birth date (Birthday) or a death date
 *   (Ormma), using `nextOccurrence` and `formatDaysAway` from model/dates.
 * - Header "Next, in 5 weeks" then the first row; then months; a month with
 *   no dates is not shown.
 * - Row: "12 January" in the name position, "Ormma: Joymon (Appa)", the
 *   relationship line and the In memory tag. Tap re-centres
 *   (`openPersonFresh`).
 */
export default function DatesScreen() {
  const { graph, viewerId } = useFamily();
  const viewer = graph.require(viewerId);
  return (
    <Screen>
      <TopBar
        title="Birthdays and Ormma days"
        viewer={<ViewerControl name={viewer.calledName ?? ''} initial={initialOf(viewer)} onPress={() => router.push('/who-is-using')} />}
      />
      <Body>
        <Txt style={{ marginTop: 16 }}>Dates are coming next.</Txt>
      </Body>
    </Screen>
  );
}
