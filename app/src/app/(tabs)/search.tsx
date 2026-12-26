import { Body, Screen, TopBar, Txt } from '@/components';

/**
 * Search (B1 to B6, D17). STUB.
 *
 * TODO(search), for the screen builder, per spec 3.2 and P8:
 * - Field "Name or relation" with Speak (phone dictation), keyboard up.
 * - Name search over calledName, legalName, aliases and house, tolerant of
 *   Malayalam spelt in English letters (Winston's skeleton key).
 * - Term search ("Ammayi"): match `relations.get(id).term` words.
 * - Phrase search ("dad's brother's daughter"): parse to kin steps and match
 *   `relation.steps` (compare `kinCode(steps, { withAge: false })`).
 * - Groups NAMES, WHAT YOU CALL THEM, RELATIONSHIP, FULL NAME; each row uses
 *   PersonCard data plus `searchLine(relation)` ("Your cousin. Achachan's
 *   daughter") and "Full name: ..." (bold under FULL NAME).
 * - Tap a result: `openPersonFresh(id, viewerId)` (fresh trail).
 * - Pinned footer "Can't find them? Add a person".
 * Put the pure matching code in src/search/ with unit tests.
 */
export default function SearchScreen() {
  return (
    <Screen>
      <TopBar title="Search" />
      <Body>
        <Txt style={{ marginTop: 16 }}>Search is coming next.</Txt>
      </Body>
    </Screen>
  );
}
