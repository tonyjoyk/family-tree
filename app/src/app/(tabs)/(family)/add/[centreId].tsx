import { useLocalSearchParams } from 'expo-router';

import { Body, Screen, TopBar, Txt } from '@/components';
import { familyWord } from '@/kinship';
import { allowedSlots } from '@/model';
import { useFamily } from '@/store';

/**
 * Add a relative (D1 to D5). STUB.
 *
 * TODO(add-relative), for the screen builder, per spec 3.3 and P10:
 * - Step 1, relationship sheet: rows from `allowedSlots(graph, centreId)`
 *   (already leaves out Husband when she has one, and so on), two lines each:
 *   "Son" / "Her son".
 * - Step 2, one form: "Name the family uses (needed)", Full name, Age or Date
 *   of birth ("A rough age is fine. For a new baby, type 0."), "He is with us.
 *   Change" for a son or daughter, "You will call him X. Change".
 *   Validate with `validateNewPerson`. Duplicate check on leaving the name
 *   field with `findPossibleDuplicates` (D3 copy in the spec).
 * - Save with `repo.addRelative(centreId, slot, input)`, then go back and set
 *   the saved line "Added Chikku to Annu Chechi's family."; the new card gets
 *   the NEW tag (PersonCard `isNew`).
 * - Entry points: the "Add to ... family" button (this route), "Can't find
 *   them? Add a person" on Search (pick whose family first), and the empty
 *   birth-family box.
 */
export default function AddRelativeScreen() {
  const { centreId } = useLocalSearchParams<{ centreId: string }>();
  const { graph, relations } = useFamily();
  const centre = graph.get(String(centreId));
  const word = centre ? familyWord(centre, relations.get(centre.id)?.term) : '';
  const slots = centre ? allowedSlots(graph, centre.id) : [];
  return (
    <Screen>
      <TopBar title={`Add to ${word}'s family`} showBack />
      <Body>
        <Txt style={{ marginTop: 16 }}>Adding a person is coming next.</Txt>
        <Txt variant="secondary" style={{ marginTop: 8 }}>
          {`You will be able to add: ${slots.join(', ')}.`}
        </Txt>
      </Body>
    </Screen>
  );
}
