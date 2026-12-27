import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { joinLinkEdits, setJoinedFamilyEdits } from '@/beta/model/edits';
import { joinAlreadyDone, joinCandidates, openParentWord, type JoinRole } from '@/beta/model/familyPage';
import { birthFamilyId, childWord, displayName, familyCardLine, familyLabel, otherFamilies, parentWord, spouseWord } from '@/beta/model/labels';
import type { Person } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { addHref, chooseHref, familyHref, goBack, howHref, personHref, useReturnTo, type AddContext, type JoinFrom } from '../nav';
import { getToday } from '../today';
import { Screen, Title, TopBar } from '../ui/chrome';
import { GroupHeader, PersonRow, Txt } from '../ui/kit';
import { SheetRow } from '../ui/overlay';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/**
 * The married-in questions (beta-married-in-flow.md, wireframes 03 and 07).
 * S4b "How is Mini part of the Kokkad family?": answers are rows, no black button (RULES.md 1.1).
 * S4c "Who is Mini's husband?": person rows; tapping one makes the link at once.
 * Both return to where the flow started: the family page, or the person's page.
 */

export function HowScreen() {
  return <TreeGate>{(ctx) => <How {...ctx} />}</TreeGate>;
}

export function ChooseScreen() {
  return <TreeGate>{(ctx) => <Choose {...ctx} />}</TreeGate>;
}

/** She / he / they, by Man or Woman. */
function pronouns(p: Person) {
  const f = p.gender === 'f';
  const m = p.gender === 'm';
  return {
    she: f ? 'She' : m ? 'He' : 'They',
    her: f ? 'her' : m ? 'his' : 'their',
    obj: f ? 'her' : m ? 'him' : 'them',
    is: f || m ? 'is' : 'are',
    s: f || m ? 's' : '',
  };
}

function useJoin(index: TreeCtx['index']) {
  const id = useParam('id') ?? '';
  const familyId = useParam('family') ?? '';
  const fromParam = useParam('from');
  const from: JoinFrom = fromParam === 'add' || fromParam === 'person' ? fromParam : 'family';
  const returnTo = useReturnTo();
  const p = index.get(id);
  const family = index.family(familyId);
  const key = useParam('key') ?? '';
  const back = () => (from === 'person' ? returnTo({ kind: 'p', id }, personHref(key, id)) : returnTo({ kind: 'f', id: familyId }, familyHref(key, familyId)));
  return { id, familyId, from, p, family, back };
}

/** S4 opened to add the relative on the spot, family preset ("Mini's husband"). */
function addFor(p: Person, role: JoinRole, familyId: string, from: JoinFrom): AddContext {
  const relation: AddContext['relation'] = role === 'spouse' ? (p.gender === 'm' ? 'wife' : 'husband') : role === 'parent' ? 'child' : 'parent';
  return { anchor: p.id, relation, family: familyId, link: familyId, from };
}

function How({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const { id, familyId, from, p, family, back } = useJoin(index);
  if (!p || p.isPlaceholder) return <BadLink text="This person is no longer in the tree." />;
  if (!family) return <BadLink text="This family is no longer in the tree." />;

  const name = displayName(p);
  const fam = familyLabel(family.name);
  const ownFamily = index.family(birthFamilyId(index, p));
  const own = ownFamily ? familyLabel(ownFamily.name) : null;
  const w = pronouns(p);
  const f = p.gender === 'f';
  const m = p.gender === 'm';
  const hasSpouse = index.spouses(p).some((s) => !s.isPlaceholder);
  // "She is someone's daughter" only while a father or mother can still be added (code review M1).
  const parentSlot = openParentWord(index, p);

  /** "Not now" and Back: she stays on this family's page, not linked yet. */
  const notNow = () => {
    const linked = otherFamilies(index, p).linked.includes(familyId) || birthFamilyId(index, p) === familyId;
    const edits = linked ? [] : setJoinedFamilyEdits(state.view!, id, familyId);
    if (edits.length) store.apply(edits);
    store.showFlash(`${name} is in the ${fam}. Not linked yet.`);
    back();
  };
  const notIn = () => {
    const edits = p.joinedFamilyId === familyId ? setJoinedFamilyEdits(state.view!, id, null) : [];
    if (edits.length) store.apply(edits);
    store.showFlash(from === 'add' ? (own ? `Added ${name} to the ${own}.` : `Added ${name}.`) : `${name} is no longer in the ${fam}.`);
    back();
  };
  const answer = (role: JoinRole) => {
    // "Added Mini." belongs to this screen only (RULES.md 6.4).
    store.clearFlash();
    if (joinCandidates(index, id, familyId, role).length) router.push(chooseHref(key, id, familyId, role, from));
    else router.push(addHref(key, addFor(p, role, familyId, from)));
  };

  return (
    <Screen top={<TopBar left="back" onLeft={notNow} leftLabel={`Back. Not now, link ${w.obj} later`} />} status={status}>
      <Title>{`How is ${name} part of the ${fam}?`}</Title>
      {own ? (
        <Txt variant="body" color={t.color.inkMuted} style={{ marginTop: 8 }}>
          {`${name} is from the ${own}.`}
        </Txt>
      ) : null}

      <GroupHeader title={`Link ${w.obj} to someone`} />
      <View style={{ marginTop: 4 }}>
        {hasSpouse ? null : (
          <SheetRow
            title={f ? "She is someone's wife" : m ? "He is someone's husband" : "They are someone's husband or wife"}
            sub={f ? 'Choose her husband' : m ? 'Choose his wife' : 'Choose their husband or wife'}
            onPress={() => answer('spouse')}
          />
        )}
        <SheetRow title={`${w.she} ${w.is} someone's ${parentWord(p)}`} sub={`Choose ${w.her} son or daughter`} onPress={() => answer('parent')} />
        {parentSlot.open ? <SheetRow title={`${w.she} ${w.is} someone's ${childWord(p)}`} sub={`Choose ${w.her} ${parentSlot.word}`} onPress={() => answer('child')} /> : null}
      </View>

      <GroupHeader title="Or" />
      <View style={{ marginTop: 4 }}>
        <SheetRow title="Not now" sub={`${w.she} stay${w.s} in the ${fam}. Link ${w.obj} later.`} onPress={notNow} />
        <SheetRow title={`${w.she} ${w.is} not in the ${fam}`} sub={own ? `Keep ${w.obj} only in the ${own}` : `Keep ${w.obj} under No family yet`} onPress={notIn} />
      </View>
    </Screen>
  );
}

function Choose({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const today = getToday();
  const { id, familyId, from, p, family, back } = useJoin(index);
  const roleParam = useParam('role');
  const role: JoinRole = roleParam === 'parent' || roleParam === 'child' ? roleParam : 'spouse';
  // Opened late (a reload, or another phone linked her meanwhile): the link is already there,
  // so offer no second husband or father. Back to her page with a status line (code review 3).
  const already = family ? joinAlreadyDone(index, id, role) : null;
  // Read once, when the screen opens: later the screen may sit under the add form while its own
  // link lands, and must not navigate then.
  const openedLate = useRef(already);
  useEffect(() => {
    if (!openedLate.current) return;
    store.showFlash(openedLate.current);
    router.replace(personHref(key, id));
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!p || p.isPlaceholder) return <BadLink text="This person is no longer in the tree." />;
  if (!family) return <BadLink text="This family is no longer in the tree." />;
  if (openedLate.current) return null;

  const name = displayName(p);
  const fam = familyLabel(family.name);
  const ownFamily = index.family(birthFamilyId(index, p));
  const w = pronouns(p);
  const f = p.gender === 'f';
  const m = p.gender === 'm';
  const candidates = joinCandidates(index, id, familyId, role);
  const parentWordOpen = openParentWord(index, p).word;

  const heading =
    role === 'spouse' ? `Who is ${name}'s ${f ? 'husband' : m ? 'wife' : 'husband or wife'}?` : role === 'parent' ? `Who is ${name}'s son or daughter?` : `Who is ${name}'s ${parentWordOpen}?`;
  const note =
    role === 'spouse'
      ? f
        ? 'men with no wife added'
        : m
          ? 'women with no husband added'
          : 'people with no husband or wife added'
      : role === 'parent'
        ? `people with no ${m ? 'father' : 'mother'} added`
        : undefined;
  const addLabel = role === 'spouse' ? (f ? 'Add her husband' : m ? 'Add his wife' : 'Add their husband or wife') : role === 'parent' ? `Add ${w.her} son or daughter` : `Add ${w.her} ${parentWordOpen}`;
  const addLine =
    role === 'spouse' && (f || m)
      ? `${f ? 'He' : 'She'} is not in the tree yet.`
      : role === 'child' && parentWordOpen !== 'father or mother'
        ? `${parentWordOpen === 'father' ? 'He' : 'She'} is not in the tree yet.`
        : 'They are not in the tree yet.';

  const pick = (c: Person) => {
    const edits = joinLinkEdits(state.view!, id, c.id, role);
    if (!edits.length) {
      // Someone else added that father or mother meanwhile: a real one is never replaced (M1).
      store.showFlash(
        role === 'parent'
          ? `${c.calledName}'s ${parentWord(p)} is already in the tree, so ${name} was not linked.`
          : `${name}'s ${parentWord(c)} is already in the tree, so ${name} was not linked to ${c.calledName}.`,
        'warn',
      );
      return back();
    }
    store.apply(edits);
    if (role === 'child') {
      // With a family of her own she is a name in the parent's Children row; with none she is
      // the parent's child on this page (code review M2).
      store.showFlash(
        ownFamily
          ? `Linked ${name} as ${c.calledName}'s ${childWord(p)}. ${name} is in the ${familyLabel(ownFamily.name)} and shows under ${c.calledName}.`
          : `Linked ${name} as ${c.calledName}'s ${childWord(p)}. ${w.she} ${w.is} in the ${fam} now.`,
      );
    } else {
      const word = role === 'spouse' ? spouseWord(p) : parentWord(p);
      store.showFlash(`Linked ${name} as ${c.calledName}'s ${word}. ${w.she} ${w.is} in the ${fam} now.`);
    }
    back();
  };

  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack(howHref(key, id, familyId, from))} />} status={status}>
      <Title>{heading}</Title>
      {already ? (
        // Another phone made the link while this screen was open: nothing left to choose.
        <Txt variant="body" color={t.color.inkMuted} style={{ marginTop: 8 }}>
          {already}
        </Txt>
      ) : (
        <>
          <GroupHeader title={fam} sub={note} />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
            {candidates.map((c, i) => (
              <PersonRow
                key={c.id}
                name={c.calledName}
                line={familyCardLine(index, c, familyId, today)}
                tintIndex={tintIndexOf(index, c.familyId)}
                inMemory={c.inMemory}
                divider={i > 0}
                onPress={() => pick(c)}
              />
            ))}
            <PersonRow name={addLabel} line={addLine} tintIndex={-1} icon="plus" divider={candidates.length > 0} onPress={() => router.push(addHref(key, addFor(p, role, familyId, from)))} />
          </View>
        </>
      )}
    </Screen>
  );
}
