import { router, useNavigation, useRoute } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { ageBirthFields, ageBirthStart, ageProblem, applyBirth, birthBoxText, birthEcho, birthSheetProblem, birthWords, ageBoxLocked, ormmaEcho, settleAge, shownAge, toInput, toParts, typeAge } from '@/beta/model/ageBirth';
import { dateProblem, formatDateWords, formatPartial } from '@/beta/model/dates';
import { findDuplicates, normalizeName } from '@/beta/model/duplicates';
import { sameNameTwice, startsAsFull } from '@/beta/model/names';
import {
  addFamilyEdit,
  addPersonEdits,
  applyEdits,
  changedFieldNames,
  clearJoinIfShownEdits,
  defaultFamilyFor,
  genderChangeProblem,
  linkExisting,
  linkRefusal,
  openParentSlots,
  removePersonEdits,
  setJoinedFamilyEdits,
  siblingLinkProblem,
  updatePersonEdits,
  type PersonFields,
} from '@/beta/model/edits';
import { pagePeople } from '@/beta/model/familyPage';
import { hasNamedSiblings, linkRows, removalCopy, removalFor, removeLinkEdits, rowText, type LinkRow, type Removal } from '@/beta/model/removeLink';
import { removeSheetText } from '@/beta/model/removeSheet';
import { likelyNamed, mergeCopy, nowParentText, placeholderChildren, placeWord, removeOffer, whoLine } from '@/beta/model/merge';
import { cantLink } from '@/beta/model/suggest';
import { TreeIndex } from '@/beta/model/graph';
import { addedMessage, birthFamilyId, cleanFamilyName, familyCardInfo, familyLabel, familyNameOf, headerRelationLine, nameInLabel, parentWord, plainText, spouseWord } from '@/beta/model/labels';
import { RELATION_GENDER, RELATIONS, type Edit, type Person, type Relation } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { linkWithUndo, undoLink } from '../linking';
import { mergeWithUndo } from '../merging';
import { familyHref, goBack, howHref, personHref, sameHref, treeHref, useReturnTo, type JoinFrom } from '../nav';
import { track } from '../metrics';
import { chooseMe } from '../ui/me';
import { choosable } from '@/beta/model/me';
import { getToday } from '../today';
import { Screen, StatusLine, Title, TopBar } from '../ui/chrome';
import { AgeOrBirth, BirthSheet, ChoicePair, DateBox, emptyDate, ErrorText, FieldBlock, Input, SelectButton, type DateInput } from '../ui/form';
import { Button, GroupHeader, Icon, PersonRow, Txt } from '../ui/kit';
import { Confirm, DiscardSheet, Sheet, SheetRow } from '../ui/overlay';
import { useBackGuard } from '../ui/backGuard';
import { AddFamilySheet } from './HomeScreen';
import { MergeConfirm } from './MergeSheets';
import { BadLink, TreeGate, useParam, type TreeCtx } from './common';

/** S4 Add a person and S5 Edit a person: one form. */
export function AddPersonScreen() {
  return <TreeGate>{(ctx) => <PersonForm {...ctx} mode="add" />}</TreeGate>;
}

export function EditPersonScreen() {
  return <TreeGate>{(ctx) => <PersonForm {...ctx} mode="edit" />}</TreeGate>;
}

type NavRoute = { name?: string; params?: Record<string, unknown> };

/**
 * Focus the first visible field whose screen-reader name matches (a leading "^" matches the start),
 * and bring it into view (RULES.md 8.12). Earlier screens stay mounted but hidden, so only a visible
 * one counts.
 */
function focusField(labels: string[]) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const all = [...document.querySelectorAll<HTMLElement>('[aria-label]')].filter((el) => el.offsetParent !== null);
  for (const l of labels) {
    const el = all.find((e) => {
      const a = e.getAttribute('aria-label') ?? '';
      return l.startsWith('^') ? a.startsWith(l.slice(1)) : a === l;
    });
    if (el) {
      el.focus();
      el.scrollIntoView({ block: 'center' });
      return;
    }
  }
}

/** Glide a revealed field into view (a jump with Reduce Motion), without moving focus (RULES 8.11). */
function revealInView(node: unknown) {
  const el = node as { scrollIntoView?: (o: ScrollIntoViewOptions) => void } | null;
  if (Platform.OS !== 'web' || !el?.scrollIntoView) return;
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
}

/** A screen in the tree's stack that is about this person: their page, their Edit form, a question about them or a form adding their relative. */
const isAbout = (r: NavRoute | undefined, id: string): boolean => {
  const name = r?.name ?? '';
  const p = r?.params ?? {};
  if (/^(person|edit|how|choose)\//.test(name)) return String(p.id) === id;
  return name === 'add' && String(p.anchor) === id;
};

function PersonForm({ treeKey: key, store, state, index, mode }: TreeCtx & { mode: 'add' | 'edit' }) {
  const t = useVeedu();
  /** This form's navigation key: the Undo line of a removed link shows here (RULES.md 6.3). */
  const page = useRoute().key;
  const today = getToday();
  const editId = useParam('id');
  const anchorId = useParam('anchor');
  const relParam = useParam('relation');
  const familyParam = useParam('family');
  const relation = mode === 'add' && relParam && (RELATIONS as string[]).includes(relParam) ? (relParam as Relation) : undefined;
  /**
   * "Add her son or daughter" / "Add her father or mother" (S4c) / "Add a brother or sister" (the
   * person page's add rows, RULES.md 5.6): Man or Woman decides the relation.
   */
  const generic = mode === 'add' && (relParam === 'child' || relParam === 'parent' || relParam === 'sibling') ? relParam : undefined;
  /** Married-in flow: adding the anchor's relative links the anchor to this family. */
  const linkParam = useParam('link');
  /** The name typed on the find screen ("Add a new person"), carried over. */
  const nameRaw = useParam('name');
  const viaRaw = useParam('via');
  /** The page the flow started on (from the find screen or an add row): a link's Undo line shows there. */
  const origin = useParam('origin');
  const nameParam = mode === 'add' ? (nameRaw ?? '').trim() : '';
  const viaFind = mode === 'add' && viaRaw === 'find';
  /** "Add yourself" (your-families step 1, 5.4): opened from "Which one is you?"; Save makes her "you". */
  const selfRaw = useParam('self');
  const self = mode === 'add' && selfRaw === '1';
  const fromParam = useParam('from');
  const from: JoinFrom = fromParam === 'person' ? 'person' : fromParam === 'add' ? 'add' : 'family';
  const returnTo = useReturnTo();
  const anchor = anchorId ? index.get(anchorId) : undefined;
  const editing = mode === 'edit' && editId ? index.get(editId) : undefined;
  // The person as the server last sent them: unsent changes on this phone are never "someone else" (M8).
  const basePerson = useRef(editing ? (store.serverPerson(editing.id) ?? editing) : undefined);
  const baseUpdatedAt = useRef(basePerson.current?.updatedAt || undefined);
  const navigation = useNavigation() as unknown as {
    addListener: (event: 'beforeRemove', cb: (e: { preventDefault: () => void; data: { action: unknown } }) => void) => () => void;
    dispatch: (action: unknown) => void;
    isFocused: () => boolean;
    getState?: () => ({ routes?: NavRoute[]; index?: number } & Record<string, unknown>) | undefined;
    reset: (state: Record<string, unknown> & { stale: false; index: number; routes: { name: string; params: Record<string, string> }[] }) => void;
  };
  const leaving = useRef(false);
  const familyTouched = useRef(false);
  const [confirmLeave, setConfirmLeave] = useState<null | (() => void)>(null);
  /** S5: "Remove Joy from the tree?" (moved here from the person page, 27 Dec 2026; RULES.md 2.4). */
  const [removing, setRemoving] = useState(false);
  /** "Make Rosa chechi and Rosa one person?" opened from the Remove sheet (merge-person M1): the one kept. */
  const [mergeKeep, setMergeKeep] = useState<Person | null>(null);
  /** S5 "Linked to": the link whose "Remove link" was tapped, while its sheet is open. */
  const [unlinking, setUnlinking] = useState<Removal | null>(null);
  /** S5: the birth family changed away from a family nothing else ties them to. */
  const [keepAsk, setKeepAsk] = useState<null | { edits: Edit[]; family: string; name: string; gender: 'm' | 'f' | null; newFamily: string | null; saved: string }>(null);

  /** The family whose name is a word of a full name ("Mini Chempakamattom"), or null. */
  const familyInName = (full: string): string | null => {
    const words = full.toLowerCase().split(/\s+/).filter(Boolean);
    return (
      index.families.find((f) => {
        const n = cleanFamilyName(f.name).toLowerCase();
        return n.length > 1 && words.includes(n);
      })?.id ?? null
    );
  };

  const initial = useMemo(() => {
    if (editing) {
      // Age or date of birth (RULES.md 8.7): each stored value in its own box, both when both are kept.
      const start = ageBirthStart(editing, today);
      return {
        calledName: editing.calledName,
        legalName: editing.legalName ?? '',
        // Editing never guesses: the form shows what was saved (RULES 8.9).
        mainIsFull: !!editing.mainIsFull,
        gender: (editing.gender ?? null) as 'm' | 'f' | null,
        birth: start.birth,
        age: start.age,
        inMemory: editing.inMemory,
        death: toInput(editing.deathDate),
        familyId: editing.familyId && index.family(editing.familyId) ? editing.familyId : null,
      };
    }
    // A son or daughter, or a brother or sister, takes the family a son or a brother would; a father
    // or mother waits for Man or Woman (a mother is usually from another family).
    const guess: Relation | undefined = relation ?? (generic === 'child' ? 'son' : generic === 'sibling' ? 'brother' : undefined);
    // Names hybrid (RULES 8.9): the one guess, before the form is on screen, from a name carried
    // from a search. One word: Called name; two or more (initials count): Full name.
    const full = startsAsFull(nameParam);
    let fam = familyParam && index.family(familyParam) ? familyParam : defaultFamilyFor(index, anchor, guess);
    // A carried full name that includes a family's name suggests that family, as typing it would.
    if (full && !familyParam && (relation === 'wife' || relation === 'husband' || relation === 'mother')) fam = familyInName(nameParam) ?? fam;
    return { calledName: nameParam, legalName: '', mainIsFull: full, gender: null, birth: emptyDate, age: '', inMemory: false, death: emptyDate, familyId: fam };
    // The form starts once; later changes to the tree do not reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [calledName, setCalledName] = useState(initial.calledName);
  const [legalName, setLegalName] = useState(initial.legalName);
  /** "Which name is this?": the first box holds the full name. Typing never changes it (RULES 8.9). */
  const [mainIsFull, setMainIsFull] = useState(initial.mainIsFull);
  const [gender, setGender] = useState<'m' | 'f' | null>(initial.gender);
  const [birth, setBirth] = useState<DateInput>(initial.birth);
  const [age, setAge] = useState(initial.age);
  /** The date-of-birth sheet: open with a copy of the date, kept by Done, left by Close. */
  const [dateDraft, setDateDraft] = useState<DateInput | null>(null);
  const [dateDraftError, setDateDraftError] = useState<string | null>(null);
  const [inMemory, setInMemory] = useState(initial.inMemory);
  const [death, setDeath] = useState<DateInput>(initial.death);
  /** The Ormma day sheet (RULES 8.11): open with a copy of the date, kept by Done, left by Close. */
  const [deathDraft, setDeathDraft] = useState<DateInput | null>(null);
  const [deathDraftError, setDeathDraftError] = useState<string | null>(null);
  /** The Ormma day field, brought into view when "In memory" reveals it. */
  const ormmaRef = useRef<ComponentRef<typeof View>>(null);
  const [familyId, setFamilyId] = useState<string | null>(initial.familyId);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [dups, setDups] = useState<Person[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [famOpen, setFamOpen] = useState(false);
  const [addFamOpen, setAddFamOpen] = useState(false);
  /**
   * "Add her father or mother": only the place that is free, read when the form opens. A real
   * father or mother is never replaced (code review M1), so with only the mother's place free
   * the form adds her mother. 'none': both are already in the tree.
   */
  const [parentOnly] = useState<'m' | 'f' | 'none' | null>(() => {
    if (!generic || generic !== 'parent' || !anchor) return null;
    const open = openParentSlots(index, anchor);
    return open.father && open.mother ? null : open.father ? 'm' : open.mother ? 'f' : 'none';
  });

  /** The values in comparable form (dates as typed, so an unfinished date still counts as a change). */
  const snapshotOf = (v: typeof initial) =>
    JSON.stringify([v.calledName.trim(), v.legalName.trim(), v.mainIsFull, v.gender, v.birth, v.age, v.inMemory, v.inMemory ? v.death : null, v.familyId]);
  const dirty = snapshotOf({ calledName, legalName, mainIsFull, gender, birth, age, inMemory, death, familyId }) !== snapshotOf(initial);

  // Leaving with unsaved changes asks first (QA walkthrough issue 3): the top-bar Back, the phone's back, a tab.
  // A date typed in the date sheet and not yet kept with Done counts too.
  const unsaved = dirty || (!!dateDraft && JSON.stringify(dateDraft) !== JSON.stringify(birth)) || (!!deathDraft && JSON.stringify(deathDraft) !== JSON.stringify(death));
  const dirtyRef = useRef(unsaved);
  // Usage count: the add form opened (success-metrics.md, flow 8). Editing someone is not counted.
  useEffect(() => {
    if (mode === 'add') track('add_form_open');
  }, [mode]);
  useEffect(() => {
    dirtyRef.current = unsaved;
  }, [unsaved]);
  // On the web the phone's Back and the browser's Back skip beforeRemove: they ask here (backGuard).
  // Only while the form is in front: the web keeps it mounted under a page opened from it (code review M2).
  useBackGuard(
    () => navigation.isFocused() && dirtyRef.current && !leaving.current,
    (leave) =>
      setConfirmLeave(() => () => {
        leaving.current = true;
        setDateDraft(null);
        setDeathDraft(null);
        leave();
      }),
  );
  // Opened from a fact or the name on the person page (Edit v2, RULES.md 8.12): focus that field.
  const fieldRaw = useParam('field');
  const fieldParam = mode === 'edit' ? fieldRaw : undefined;
  useEffect(() => {
    if (!fieldParam) return;
    const locked = ageBoxLocked(initial.birth, initial.inMemory);
    const labels: Record<string, string[]> = {
      name: ['Name'],
      other: [initial.mainIsFull ? 'Called name (if different)' : self ? 'Full name (if different)' : 'Full name (if you know it)'],
      birth: locked ? ['^Date of birth: '] : ['Age in years', '^Date of birth: '],
      ormma: ['^Ormma day: '],
    };
    const id = setTimeout(() => focusField(labels[fieldParam] ?? []), 250);
    return () => clearTimeout(id);
    // Once, when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    return navigation.addListener('beforeRemove', (e) => {
      if (leaving.current || !dirtyRef.current) return;
      e.preventDefault();
      setConfirmLeave(() => () => {
        leaving.current = true;
        navigation.dispatch(e.data.action);
      });
    });
  }, [navigation]);

  // The Remove sheet's body rebuilds the tree without this person: only while the sheet is open,
  // and once per open sheet and tree version, not on every render (spec section 3; code review m5).
  const removeBody = useMemo(
    () => (removing && editing && !editing.isPlaceholder ? removeSheetText(state.view!, editing.id) : ''),
    [removing, state.view, editing?.id, editing?.isPlaceholder], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // The safe path the Remove sheet offers first, when a copy is likely (merge-person M1, frames 14 to 16).
  // Not offline or in a read-only month, as the Edit form's row (README rule 5; code review 13).
  const mergeable = state.sync !== 'readonly' && state.sync !== 'offline' && state.online;
  const offer = useMemo(
    () => (removing && mergeable && editing && !editing.isPlaceholder && state.view ? removeOffer(state.view, index, editing.id) : null),
    [removing, mergeable, state.view, editing?.id], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // "Add the name": the one likely named person, worked out once per tree version, not per keystroke (code review 11).
  const likely = useMemo(
    () => (mode === 'edit' && editing?.isPlaceholder && state.view && mergeable ? likelyNamed(state.view, index, editing.id) : null),
    [mode, editing?.id, editing?.isPlaceholder, state.view, mergeable], // eslint-disable-line react-hooks/exhaustive-deps
  );
  /** One tap of "Make one person" or the Remove sheet's outlined button: a second tap does nothing (code review 12). */
  const merging = useRef(false);

  if (mode === 'edit' && !editing) return <BadLink text="This person is no longer in the tree." />;
  if (parentOnly === 'none') return <BadLink text={`${anchor!.calledName}'s father and mother are already in the tree.`} />;

  const impliedGender = relation ? RELATION_GENDER[relation] : parentOnly === 'm' || parentOnly === 'f' ? parentOnly : null;
  const anchorName = anchor?.calledName ?? '';
  const anchorHer = anchor?.gender === 'f' ? 'her' : anchor?.gender === 'm' ? 'his' : 'their';
  const placeholderChild = editing?.isPlaceholder ? index.people.find((c) => c.fatherId === editing.id || c.motherId === editing.id) : undefined;

  let overline: string | undefined;
  let title: string;
  if (mode === 'edit') {
    if (editing!.isPlaceholder) {
      overline = 'Add the name';
      title = placeholderChild ? `${placeholderChild.calledName}'s ${placeholderChild.fatherId === editing!.id ? 'father' : 'mother'}` : 'A parent';
    } else title = `Edit ${nameInLabel(editing)}'s details`;
  } else if ((relation || generic) && anchor) {
    const linkFamily = linkParam ? index.family(linkParam) : undefined;
    overline = linkFamily ? `Add to the ${familyLabel(linkFamily.name)}` : `Add to ${anchorName}'s family`;
    title = `${anchorName}'s ${relation ?? (generic === 'child' ? 'son or daughter' : generic === 'sibling' ? 'brother or sister' : parentOnly === 'm' ? 'father' : parentOnly === 'f' ? 'mother' : 'father or mother')}`;
  } else if (familyParam && index.family(familyParam)) title = `Add to the ${familyLabel(index.family(familyParam)!.name)}`;
  else if (self) title = 'Add yourself';
  else title = 'Add a person';

  const fallback = editing ? personHref(key, editing.isPlaceholder && placeholderChild ? placeholderChild.id : editing.id) : anchor ? personHref(key, anchor.id) : familyParam ? familyHref(key, familyParam) : treeHref(key);

  // The date is checked in its sheet; checked again here in case "today" moved on while the form was open.
  /** In memory with a birth year the Age box can't be typed in (code review M1). */
  const ageLocked = ageBoxLocked(birth, inMemory);
  const ageShown = ageLocked ? '' : age;
  const deathParts = toParts(death);
  const deathProblem = inMemory ? dateProblem(deathParts, today) : null;

  /** The relation to save: given, or from Man or Woman for "son or daughter" and "father or mother". */
  const relationFor = (g: 'm' | 'f' | null | undefined): Relation | undefined =>
    relation ??
    (generic === 'child' ? (g === 'f' ? 'daughter' : 'son') : generic === 'parent' ? (g === 'f' ? 'mother' : 'father') : generic === 'sibling' ? (g === 'f' ? 'sister' : 'brother') : undefined);
  /** "Added Joy. Mini's father is already in the tree, so Joy is not linked to Mini." (the link was refused, M1). */
  const notLinkedText = (name: string, rel: Relation) => `Added ${name}. ${anchorName}'s ${rel} is already in the tree, so ${name} is not linked to ${anchorName}.`;
  /** The family page the form was opened from, when the chosen birth family is another one. */
  const pageFamily = familyParam && index.family(familyParam) ? familyParam : null;
  const asksHow = mode === 'add' && !!pageFamily && !anchor && familyId !== pageFamily;
  /** Married-in flow, adding a relative on the spot: clear the anchor's "added from" and go back. */
  const linking = mode === 'add' && !!anchor && !!linkParam && !!index.family(linkParam);
  const linkBack = () => (from === 'person' ? returnTo({ kind: 'p', id: anchor!.id }, personHref(key, anchor!.id)) : returnTo({ kind: 'f', id: linkParam! }, familyHref(key, linkParam!)));
  /** After the link: clear the anchor's "added from" only when the link now shows them on that page (M2). */
  const unjoinAnchor = (edits: Edit[]): Edit[] => (linking && anchor!.joinedFamilyId === linkParam ? clearJoinIfShownEdits(state.view!, edits, anchor!.id) : []);

  const checkDuplicates = (): Person[] => {
    if (mode !== 'add' || !calledName.trim()) return [];
    // The name was just searched on the find screen: the yellow check would only repeat it (B-req 14).
    if (nameParam && normalizeName(calledName) === normalizeName(nameParam)) return [];
    if (dismissed.includes(normalizeName(calledName))) return [];
    // Never offer someone the link would refuse as their husband or wife, or brother or sister (QA, 28 Dec 2026).
    const found = findDuplicates(index, { calledName, legalName: legalName || undefined }, anchor ? [anchor.id] : []).filter((p) => {
      // "Add yourself": only someone who can be "you", never a person in memory (code review 6).
      if (self && !choosable(index, p.id)) return false;
      const rel = anchor ? relationFor(p.gender) : undefined;
      const why = rel ? linkRefusal(index, p.id, anchor!.id, rel) : null;
      return why !== 'spouse' && why !== 'sibling';
    });
    setDups(found);
    return found;
  };

  /** Form values as the fields the edit builders take (used for the form's starting values). */
  const fieldsOf = (v: typeof initial): PersonFields => {
    const dp = toParts(v.death);
    return {
      calledName: v.calledName.trim(),
      legalName: v.legalName.trim() || null,
      mainIsFull: v.mainIsFull,
      gender: impliedGender ?? v.gender,
      ...ageBirthFields(v.age, v.birth),
      inMemory: v.inMemory,
      deathDate: v.inMemory ? (formatPartial(dp) ?? null) : null,
      familyId: v.familyId,
    };
  };

  const save = () => {
    // A different age typed clears the year here, not per keystroke (code review M1).
    const settled = settleAge(age, birth, inMemory, today);
    const birthProblem = birthSheetProblem(settled.birth, today);
    if (settled.age !== age) setAge(settled.age);
    if (settled.birth !== birth) setBirth(settled.birth);
    const e: Record<string, string | null> = {};
    if (!plainText(calledName).trim()) e.name = 'Please enter a name.';
    const g = impliedGender ?? gender;
    if (!g) e.gender = 'Please choose one.';
    else if (editing) {
      // A known father never becomes a woman (nor a mother a man; server rule 15). From unknown it saves,
      // and their father places become mother places (code review 4).
      const why = genderChangeProblem(index, editing, g);
      if (why) e.gender = why;
    }
    e.birth = ageProblem(settled.age) ?? birthProblem;
    if (deathProblem) e.death = deathProblem;
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    if (checkDuplicates().length) return;

    // Soft hyphens are stripped as they are typed; a name already saved with one loses it here too.
    const fields: PersonFields = {
      calledName: plainText(calledName).trim(),
      legalName: plainText(legalName).trim() || null,
      mainIsFull,
      gender: g,
      ...ageBirthFields(settled.age, settled.birth),
      inMemory,
      deathDate: inMemory ? formatPartial(deathParts) ?? null : null,
      familyId,
    };

    if (mode === 'edit' && editing) {
      const initialFields = fieldsOf(initial);
      const current = store.serverPerson(editing.id);
      const base = baseUpdatedAt.current;
      // Someone else changed this person if the server's stamp moved beyond our own saves' stamps.
      const changedElsewhere = !!base && !!current && store.ownStamp(editing.id, base) !== current.updatedAt;
      const theirs = changedElsewhere ? changedFieldNames(basePerson.current, current) : [];
      const mine = (Object.keys(fields) as (keyof PersonFields)[]).filter((k) => JSON.stringify(fields[k] ?? null) !== JSON.stringify(initialFields[k] ?? null));
      const clash = theirs.some((k) => (mine as string[]).includes(k));
      const edits = updatePersonEdits(state.view!, editing.id, fields, base, initialFields);
      let saved = !changedElsewhere
        ? `Saved ${fields.calledName}'s details.`
        : clash
          ? `Someone else changed ${fields.calledName} while you were editing. Where you both changed the same detail, yours was saved.`
          : `Someone else also changed ${fields.calledName}. Both changes were saved.`;
      // S5: the birth family changed away from F. Still tied to F by a husband, wife or child: say so.
      // Nothing else ties them to F: ask first (beta-married-in-flow.md, wireframe 10), also when
      // someone else changed them meanwhile (code review 1). The tree as it is now decides.
      const oldFamily = editing.isPlaceholder ? null : birthFamilyId(index, editing);
      if (oldFamily && fields.familyId !== oldFamily) {
        const next = new TreeIndex(applyEdits(state.view!, edits));
        const famName = familyLabel(index.family(oldFamily)!.name);
        if (!pagePeople(next, oldFamily).ids.includes(editing.id)) {
          const nf = fields.familyId ? index.family(fields.familyId) : undefined;
          setKeepAsk({ edits, family: oldFamily, name: fields.calledName, gender: g, newFamily: nf ? familyLabel(nf.name) : null, saved });
          return;
        }
        const me = next.get(editing.id)!;
        const spouse = next.spouses(me).find((x) => !x.isPlaceholder && birthFamilyId(next, x) === oldFamily);
        const child = next.children(me).find((x) => !x.isPlaceholder && birthFamilyId(next, x) === oldFamily);
        const rel = spouse ? `${spouse.calledName}'s ${spouseWord(me)}` : child ? `${child.calledName}'s ${parentWord(me)}` : null;
        if (rel && !changedElsewhere) saved = `${saved} ${g === 'f' ? 'She stays' : g === 'm' ? 'He stays' : 'They stay'} in the ${famName} as ${rel}.`;
      }
      leaving.current = true;
      store.apply(edits);
      store.showFlash(saved);
    } else if (linking) {
      const rel = relationFor(g)!;
      const r = addPersonEdits(state.view!, fields, anchor!.id, rel);
      leaving.current = true;
      store.apply([...r.edits, ...unjoinAnchor(r.edits)], 'newPerson');
      if (r.linked) store.showFlash(addedMessage(fields.calledName, anchorName, rel), 'ok', { reveal: r.personId });
      else store.showFlash(notLinkedText(fields.calledName, rel), 'warn');
      return linkBack();
    } else if (asksHow) {
      // Saved first, so nothing is lost; then S4b asks how they are part of the family page they started on.
      const r = addPersonEdits(state.view!, { ...fields, joinedFamilyId: pageFamily });
      leaving.current = true;
      store.apply(r.edits, 'newPerson');
      store.showFlash(addedMessage(fields.calledName, null, null));
      return router.replace(howHref(key, r.personId, pageFamily!, 'add'));
    } else {
      const rel = relationFor(g);
      const r = addPersonEdits(state.view!, fields, anchor?.id, rel);
      leaving.current = true;
      store.apply(r.edits, 'newPerson');
      // Only what happened, naming the two people (RULES.md 6.8): no note about a father's name.
      if (r.linked || !rel) store.showFlash(addedMessage(fields.calledName, anchor ? anchorName : null, rel ?? null), 'ok', { reveal: r.personId });
      else store.showFlash(notLinkedText(fields.calledName, rel), 'warn');
      // "Add yourself": she is this person now, and her own page opens in place of "Which one is you?" (5.4).
      if (self) return landOnSelf(r.personId);
    }
    goBack(fallback);
  };

  /** After "Add yourself": who she is is set, and her page replaces the form and "Which one is you?" under it. */
  const landOnSelf = (id: string) => {
    track('who_answered');
    chooseMe(key, id);
    const nav = navigation.getState?.();
    const routes = nav?.routes ?? [];
    const top = nav?.index ?? routes.length - 1;
    if (top >= 1 && routes[top - 1]?.name === 'who') router.dismiss(1);
    router.replace(personHref(key, id));
  };

  const sameAs = (p: Person) => {
    leaving.current = true;
    // "Add yourself" and "Yes, it's the same Maria": she is that person.
    if (self && !anchor && !pageFamily) return landOnSelf(p.id);
    const rel = relationFor(p.gender);
    if (anchor && rel) {
      const sibling = rel === 'brother' || rel === 'sister' ? siblingLinkProblem(state.view!, anchor.id, p.id) : null;
      if (sibling) {
        // Brothers and sisters share a father and mother. A real one is never replaced (M1), and a
        // parent or grandparent cannot also be a brother: nothing changes, and the status line says why.
        const both = [p.gender, anchor.gender];
        const as = both.every((g) => g === 'm') ? 'brothers' : both.every((g) => g === 'f') ? 'sisters' : both.includes('m') && both.includes('f') ? 'brother and sister' : 'brothers and sisters';
        const why =
          sibling === 'ancestor'
            ? `${p.calledName} was not linked: ${p.calledName} is already ${anchorName}'s parent or grandparent.`
            : sibling === 'descendant'
              ? `${p.calledName} was not linked: ${p.calledName} is already ${anchorName}'s child or grandchild.`
              : sibling === 'spouse'
                ? `${p.calledName} was not linked: ${p.calledName} is ${anchorName}'s ${spouseWord(p)}.`
                : `${p.calledName} was not linked: it would make someone their own ancestor.`;
        store.showFlash(why, 'warn');
        if (linking) return linkBack();
        return goBack(fallback);
      }
      if (linking) {
        // The married-in flow lands on another page: the plain result line, as before.
        const r = linkExisting(state.view!, p.id, anchor.id, rel);
        if (r.refused) store.showFlash(notLinkedSameText(p, rel), 'warn');
        else {
          store.apply([...r.edits, ...unjoinAnchor(r.edits)], 'link');
          store.showFlash(`Linked ${p.calledName} as ${anchorName}'s ${rel}.`, 'ok', { reveal: p.id });
        }
        return linkBack();
      }
      // The same line with Undo as a link from the find screen (RULES.md 6.3; UX audit m2), on the
      // page the form goes back to.
      const out = linkWithUndo({ store, view: state.view!, anchor, target: p, relation: rel, word: rel, page: origin && router.canGoBack() ? origin : null });
      if (out === 'refused') store.showFlash(notLinkedSameText(p, rel), 'warn');
      goBack(fallback);
    } else if (pageFamily && !anchor) {
      // From a family page: no one is added. Already on the page: say so. Else she joins it and S4b asks how.
      const fam = familyLabel(index.family(pageFamily)!.name);
      if (pagePeople(index, pageFamily).ids.includes(p.id)) {
        store.showFlash(`${p.calledName} is already in the ${fam}.`);
        router.replace(personHref(key, p.id));
      } else {
        // Not when she is still "Not linked yet" in another family: S4b can still link her here (code review 2).
        const edits = setJoinedFamilyEdits(state.view!, p.id, pageFamily, { keepOther: true });
        if (edits.length) store.apply(edits);
        store.clearFlash();
        router.replace(howHref(key, p.id, pageFamily, 'family'));
      }
    } else {
      router.replace(personHref(key, p.id));
    }
  };

  /** Why "Yes, it's the same Jojy" linked nobody: a loop, or a father, mother, grandparent… as husband or wife. */
  const notLinkedSameText = (p: Person, rel: Relation): string => {
    const why = cantLink(state.view!, index, anchor!, p, rel);
    if (why?.kind === 'spouse' || why?.kind === 'sibling') return `${p.calledName} was not linked: ${why.sentence.replace(/\.$/, '')}.`;
    return why?.kind === 'loop' && why.sentence !== 'It would make someone their own ancestor.' ? `${p.calledName} was not linked: ${why.sentence.replace(/\.$/, '')}.` : `${p.calledName} was not linked: it would make someone their own ancestor.`;
  };

  /** The top-bar Back: ask first when something was typed. */
  const leave = () => {
    if (!dirty) {
      leaving.current = true;
      return goBack(fallback);
    }
    setConfirmLeave(() => () => {
      leaving.current = true;
      goBack(fallback);
    });
  };

  // Remove, at the foot of the form: only for someone already in the tree (not a "Name not added" parent).
  const removable = mode === 'edit' && !!editing && !editing.isPlaceholder;
  // "this person" when they have no name: never "Remove  from the tree" (nameInLabel).
  const removeName = nameInLabel(editing);
  const remove = () => {
    const id = editing!.id;
    const fam = birthFamilyId(index, editing!);
    setRemoving(false);
    leaving.current = true;
    store.apply(removePersonEdits(state.view!, id));
    store.showFlash(editing!.calledName.trim() ? `Removed ${editing!.calledName.trim()} from the tree.` : 'Removed the person with no name from the tree.');
    // One navigation, so Back never reaches a page about them. Their page (and any of their
    // screens) sit under this form: pop to the nearest screen below that is not about them, where
    // the person page was opened from (a family page, a relative, Search). Nothing below (their
    // page was opened by a link, or this form was reloaded): the stack becomes their family page
    // alone (the tree home if they had none). On the web the reset also moves the browser back
    // over their page; only an entry from before a reload stays, and it shows "This person is no
    // longer in the tree." with "Go to Families".
    const nav = navigation.getState?.();
    const routes = nav?.routes ?? [];
    const top = nav?.index ?? routes.length - 1;
    let below = top - 1;
    while (below >= 0 && isAbout(routes[below], id)) below--;
    if (below >= 0) router.dismiss(top - below);
    else if (nav) {
      // This Expo Router takes only a complete state for a reset: the stack's own key, route names
      // and key sequence, with `stale: false`. The new route gets its key from the router.
      const home: { name: string; params: Record<string, string> } = fam ? { name: 'family/[id]', params: { key, id: fam } } : { name: 'index', params: { key } };
      navigation.reset({ ...nav, stale: false, index: 0, routes: [home] });
    } else router.replace(fam ? familyHref(key, fam) : treeHref(key));
  };

  /**
   * "Remove link" (design/wireframes/remove-link): saved at once, on its own, never with the typed
   * fields; the form stays open, the row leaves the list, and the result line with Undo shows under
   * the form's top bar. One save, one Undo, even for a father removed from five children.
   */
  const linked = removable ? linkRows(index, editing!) : [];
  const unlinkCopy = unlinking ? removalCopy(unlinking) : null;
  const unlink = () => {
    const r = unlinking;
    setUnlinking(null);
    if (!r || !editing || !state.view) return;
    const copy = removalCopy(r);
    const before = state.view;
    const edits = removeLinkEdits(before, r);
    // Nothing to remove any more (another phone changed it; the rows already show the tree as it is): say nothing.
    if (!edits.length) return;
    const after = applyEdits(before, edits);
    const batch = store.apply(edits);
    const who = editing;
    store.showUndo({ text: copy.done, label: copy.undoLabel, page, ...(batch ? { batch } : {}) }, () => {
      void undoLink(store, batch, before, after, who, copy.undone);
    });
  };

  /** "In the tree twice?" (merge-person frame 1, M5): not for "Name not added", read only or offline. */
  const canMerge = removable && mergeable;
  /** Make `editing` (the copy) part of `keep` and land on the kept person's page, with Undo. */
  const mergeInto = (keep: Person, text: { done: string; undoLabel: string; undone: string } = mergeCopy(index, keep, editing!)) => {
    if (merging.current) return;
    merging.current = true;
    leaving.current = true;
    setMergeKeep(null);
    setRemoving(false);
    mergeWithUndo({ store, view: state.view!, navigation, treeKey: key, keep, copy: editing!, text });
  };
  const offerButton = offer
    ? {
        label: offer.label,
        onPress: () => {
          if (offer.kind === 'one') {
            setRemoving(false);
            return setMergeKeep(offer.keep);
          }
          if (offer.kind === 'several') {
            setRemoving(false);
            return router.push(sameHref(key, editing!.id, true));
          }
          // An unnamed copy has nothing to lose: at once, with Undo ("Mary Joseph is now mother to Annie and 7 others.").
          const kids = placeholderChildren(index, editing!.id);
          const word = placeWord(index, editing!);
          const text = kids.length
            ? nowParentText(offer.keep.calledName, word, kids)
            : mergeCopy(index, offer.keep, editing!);
          mergeInto(offer.keep, text);
        },
      }
    : null;

  const families = index.families;
  // "Add Joy's father or mother": once Woman is chosen she is asked about as a mother (married in).
  const asked = relation ?? (generic === 'parent' && gender ? relationFor(gender) : undefined);
  const marriedIn = asked === 'wife' || asked === 'husband' || asked === 'mother';
  const familyQuestion = asked === 'wife' || asked === 'mother' ? 'Her family before she married' : asked === 'husband' ? 'His family' : self ? 'Family you were born in' : 'Family they were born in';
  const familyText = familyId ? familyLabel(index.family(familyId)?.name ?? '') : marriedIn ? 'Not sure yet (you can skip this)' : 'Not sure yet';
  const chooseFamily = (id: string | null) => {
    familyTouched.current = true;
    setFamilyId(id);
  };
  /** A full name that includes a family's name suggests that family ("Mini Chempakamattom"). */
  const suggestFamily = (full: string) => {
    if (familyTouched.current || mode !== 'add' || !marriedIn) return;
    const hit = familyInName(full);
    if (hit && hit !== familyId) setFamilyId(hit);
  };

  /** The second name box is named for the other name (RULES 8.9). */
  // "Add yourself": she is not asked whether she knows her own name (UX audit 3).
  const otherLabel = mainIsFull ? 'Called name (if different)' : self ? 'Full name (if different)' : 'Full name (if you know it)';
  const g0 = impliedGender ?? gender;
  const them = g0 === 'f' ? 'her' : g0 === 'm' ? 'him' : 'them';
  const pageFamilyName = pageFamily ? familyLabel(index.family(pageFamily)!.name) : '';
  const familyBlock = (
    <FieldBlock label={familyQuestion} hint={marriedIn ? 'Pick one, or add a new family. You can leave it for now.' : undefined}>
      <View style={{ marginTop: 8 }}>
        <SelectButton label={familyQuestion} value={familyText} onPress={() => setFamOpen(true)} />
      </View>
      {asksHow ? (
        // Says up front that they will not vanish from the page they started on (wireframe 02).
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 8 }} accessibilityLiveRegion="polite" aria-live="polite">
          <Icon name="next" size={18} strokeWidth={2.5} style={{ marginTop: 2 }} />
          <Txt variant="meta" weight="medium" style={{ flex: 1 }}>
            {calledName.trim() ? `After you save, we'll ask how ${calledName.trim()} is part of the ${pageFamilyName}.` : `After you save, we'll ask how they are part of the ${pageFamilyName}.`}
          </Txt>
        </View>
      ) : null}
    </FieldBlock>
  );
  /**
   * "Add the name" with one likely named person (merge-person frame 8, RULES 3.2): "Already in the
   * tree?", their card, and the outlined "Yes, she is Mary Joseph". It fills the place for all the
   * children at once (setParent / mergePlaceholder), back on the page it came from, with one Undo.
   */
  const fillWith = (who: Person) => {
    if (!likely?.child || !likely.slot || merging.current) return;
    merging.current = true;
    leaving.current = true;
    const rel: Relation = likely.slot === 'fatherId' ? 'father' : 'mother';
    const out = linkWithUndo({ store, view: state.view!, anchor: likely.child, target: who, relation: rel, word: rel, page: origin && router.canGoBack() ? origin : null });
    if (out === 'refused') store.showFlash(`${who.calledName} was not linked: someone changed the family.`, 'warn');
    goBack(fallback);
  };
  const dupLine = (p: Person) => [p.calledName, headerRelationLine(index, p), familyNameOf(index, p)].filter(Boolean).join(', ');

  return (
    <Screen
      top={<TopBar left="back" onLeft={leave} />}
      // Only lines made on this form: never an old "Saved …" from the last time it was open (QA, 28 Dec 2026).
      status={mode === 'edit' ? <StatusLine state={state} onRetry={() => store.retryNow()} onUndo={() => store.runUndo()} onLeavePage={(pg) => store.clearUndo(pg)} fresh /> : undefined}
      dock={<Button label="Save" onPress={save} />}
      afterDock={
        removable ? (
          <>
            {linked.length ? (
              <LinkedTo rows={linked} person={editing!} hint={hasNamedSiblings(index, editing!)} onRemove={(row) => setUnlinking(removalFor(index, editing!, row))} />
            ) : null}
            {canMerge ? <TwiceRow person={editing!} onPress={() => router.push(sameHref(key, editing!.id))} /> : null}
            {/* The action that loses the most: a red link, last, after the fields and Save in reading order
                and on screen (RULES.md 2.4, 4.5). 32 below Save: the dock's 16 under the button, then 16. */}
            <View style={{ marginTop: linked.length || canMerge ? 24 : 16, alignItems: 'center' }}>
              <Button kind="danger" label={`Remove ${removeName} from the tree`} onPress={() => setRemoving(true)} />
            </View>
          </>
        ) : undefined
      }>
      <Title overline={overline}>{title}</Title>
      {viaFind && anchor && (relation || generic) ? (
        // From the find screen: one line saying what the person will be (audit section 5, frames 10, 11).
        <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 4 }}>
          {`${calledName.trim() || 'This person'} will be ${anchorName}'s ${
            relation ?? (gender ? relationFor(gender) : generic === 'child' ? 'son or daughter' : generic === 'sibling' ? 'brother or sister' : parentOnly === 'm' ? 'father' : parentOnly === 'f' ? 'mother' : 'father or mother')
          }.`}
        </Txt>
      ) : null}
      {parentOnly === 'm' || parentOnly === 'f' ? (
        // Why there is no Man or Woman choice: only the free place can be filled (code review M1).
        <Txt variant="body" color={t.color.inkMuted} style={{ marginTop: 8 }}>
          {`${anchorName}'s ${parentOnly === 'm' ? 'mother' : 'father'} is already in the tree, so you are adding ${anchorHer} ${parentOnly === 'm' ? 'father' : 'mother'}.`}
        </Txt>
      ) : null}

      {likely?.child && likely.slot ? (
        <View style={{ marginTop: 16, backgroundColor: t.color.yellowTint, borderRadius: t.radius.card, padding: 16 }}>
          <Txt variant="heading" accessibilityRole="header">
            Already in the tree?
          </Txt>
          <View style={{ backgroundColor: t.color.bg, borderRadius: t.radius.sm, overflow: 'hidden', marginTop: 12, marginBottom: 8 }}>
            <PersonRow personId={likely.person.id} name={likely.person.calledName} line={whoLine(index, likely.person)} gender={likely.person.gender} photo={likely.person.photo} lineNamesRelation inMemory={likely.person.inMemory} />
          </View>
          <Button
            kind="secondary"
            label={`Yes, ${likely.person.gender === 'm' ? 'he' : 'she'} is ${likely.person.calledName}`}
            onPress={() => fillWith(likely.person)}
          />
        </View>
      ) : null}

      {/* Names hybrid (RULES 8.9; design/wireframes/names/README.md): one "Name" box, "Which name is this?"
          right under it, then the other name. The tile never changes while she types. */}
      <FieldBlock label="Name" error={errors.name}>
        <Input
          label="Name"
          value={calledName}
          onChangeText={(raw) => {
            // A name copied from a page at large text carries invisible soft hyphens.
            const v = plainText(raw);
            setCalledName(v);
            if (dups.length) setDups([]);
            if (errors.name && v.trim()) setErrors({ ...errors, name: null });
            if (mainIsFull) suggestFamily(v);
          }}
          onBlur={checkDuplicates}
          autoCapitalize="words"
          invalid={!!errors.name}
          autoFocus={mode === 'add'}
        />
      </FieldBlock>
      <FieldBlock label="Which name is this?">
        <ChoicePair
          label="Which name is this?"
          value={mainIsFull ? 'full' : 'called'}
          onChange={(v) => {
            const full = v === 'full';
            setMainIsFull(full);
            // The family guess reads whichever box now holds the full name.
            suggestFamily(full ? calledName : legalName);
          }}
          options={[
            { value: 'called', label: 'Called name' },
            { value: 'full', label: 'Full name' },
          ]}
        />
      </FieldBlock>
      <FieldBlock label={otherLabel}>
        <Input
          label={otherLabel}
          value={legalName}
          onChangeText={(raw) => {
            const v = plainText(raw);
            setLegalName(v);
            if (!mainIsFull) suggestFamily(v);
          }}
          autoCapitalize="words"
          placeholder={mainIsFull ? `What the family calls ${them}` : 'Full name'}
        />
        {sameNameTwice(calledName, legalName) ? (
          // Grey, no warning colour: Save still works and keeps the name once.
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 8 }}>
            <Icon name="info" size={20} color={t.color.inkMuted} style={{ marginTop: 1 }} />
            <Txt variant="meta" color={t.color.inkMuted} style={{ flex: 1 }}>
              Same as above. Saved once.
            </Txt>
          </View>
        ) : null}
      </FieldBlock>

      {dups.length ? (
        <View style={{ marginTop: 12, backgroundColor: t.color.yellowTint, borderRadius: t.radius.card, padding: 16 }} accessibilityLiveRegion="polite" aria-live="polite">
          <Txt variant="heading" accessibilityRole="header">
            Already in the tree?
          </Txt>
          <Txt variant="meta" style={{ marginTop: 2, color: t.color.ink }}>
            {`We found ${dups.map(dupLine).join('; ')}.`}
          </Txt>
          {dups.slice(0, 3).map((p) => {
            const info = familyCardInfo(index, p, p.familyId, today);
            return (
              <View key={p.id} style={{ marginTop: 12 }}>
                <View style={{ backgroundColor: t.color.bg, borderRadius: t.radius.sm, overflow: 'hidden', marginBottom: 8 }}>
                  <PersonRow personId={p.id} name={p.calledName} line={info.text} gender={p.gender} photo={p.photo} lineNamesRelation={info.relation} inMemory={p.inMemory} />
                </View>
                <Button label={`Yes, it's the same ${p.calledName}`} onPress={() => sameAs(p)} />
              </View>
            );
          })}
          <Button
            kind="secondary"
            label={`No, add a new ${calledName.trim()}`}
            style={{ marginTop: 8, backgroundColor: 'transparent' }}
            onPress={() => {
              setDismissed([...dismissed, normalizeName(calledName)]);
              setDups([]);
            }}
          />
        </View>
      ) : null}

      {/* Man or woman right after the name, before the family: choosing Man fills the father's family in view (Tony, 28 Dec 2026). */}
      {impliedGender ? null : (
        <FieldBlock label="Man or woman" error={errors.gender}>
          <ChoicePair
            label="Man or woman"
            value={gender}
            onChange={(g) => {
              setGender(g);
              if (errors.gender) setErrors({ ...errors, gender: null });
              // A father takes the person's family; a mother waits ("Not sure yet") until chosen.
              if (generic === 'parent' && anchor && !familyTouched.current && !familyParam) setFamilyId(g === 'm' ? defaultFamilyFor(index, anchor, 'father') : null);
            }}
            options={[
              { value: 'm', label: 'Man' },
              { value: 'f', label: 'Woman' },
            ]}
          />
        </FieldBlock>
      )}

      {mode === 'add' ? familyBlock : null}

      {/* Age or date of birth, side by side (option A, design/wireframes/age-dob/; RULES.md 8.7). No hint under it (Tony, 28 Dec 2026). */}
      <AgeOrBirth
        age={ageShown}
        onAgeChange={(raw) => {
          setAge(typeAge(raw, birth).age);
          if (errors.birth) setErrors({ ...errors, birth: null });
        }}
        onAgeBlur={() => {
          const next = settleAge(age, birth, inMemory, today);
          if (next.age !== age) setAge(next.age);
          if (next.birth !== birth) setBirth(next.birth);
        }}
        ageLocked={ageLocked}
        dateText={birthBoxText(birth)}
        dateWords={birthWords(birth)}
        onOpenDate={() => {
          setDateDraftError(null);
          setDateDraft(birth);
        }}
        invalid={!!errors.birth}
      />
      {errors.birth ? <ErrorText text={errors.birth} /> : null}
      <BirthSheet
        visible={!!dateDraft}
        title={plainText(calledName).trim() ? `${plainText(calledName).trim()}'s date of birth` : 'Date of birth'}
        value={dateDraft ?? birth}
        onChange={(v) => {
          setDateDraft(v);
          if (dateDraftError) setDateDraftError(null);
        }}
        echo={dateDraft ? birthEcho(dateDraft, inMemory, today) : null}
        error={dateDraftError}
        onDone={() => {
          if (!dateDraft) return;
          const why = birthSheetProblem(dateDraft, today);
          if (why) return setDateDraftError(why);
          const next = applyBirth(dateDraft, age, inMemory, today);
          setBirth(next.birth);
          setAge(next.age);
          setDateDraft(null);
          if (errors.birth) setErrors({ ...errors, birth: null });
        }}
        onClose={() => setDateDraft(null)}
      />

      <FieldBlock label="Alive or in memory">
        <ChoicePair
          label="Alive or in memory"
          value={inMemory ? 'mem' : 'alive'}
          onChange={(v) => {
            setInMemory(v === 'mem');
            // Back to "With us": the year fills the age in again.
            if (v === 'alive' && birth.year) setAge(shownAge('', birth, false, today));
            // "In memory" reveals the Ormma day box: the page brings it into view; focus stays on the tile (RULES 8.11).
            if (v === 'mem' && !inMemory) setTimeout(() => revealInView(ormmaRef.current), 50);
          }}
          options={[
            { value: 'alive', label: 'With us' },
            { value: 'mem', label: 'In memory' },
          ]}
        />
        {inMemory ? (
          <View ref={ormmaRef} style={{ marginTop: 16 }}>
            <Txt variant="label">Ormma day (the day they passed)</Txt>
            <View style={{ marginTop: 8 }}>
              <DateBox
                label="Ormma day"
                text={birthBoxText(death)}
                words={birthWords(death)}
                placeholder="Day, month, year"
                invalid={!!errors.death}
                onPress={() => {
                  setDeathDraftError(null);
                  setDeathDraft(death);
                }}
              />
            </View>
            {errors.death ? <ErrorText text={errors.death} /> : null}
          </View>
        ) : null}
      </FieldBlock>
      <BirthSheet
        visible={!!deathDraft}
        field="Ormma day"
        title={plainText(calledName).trim() ? `${plainText(calledName).trim()}'s Ormma day` : 'Ormma day'}
        value={deathDraft ?? death}
        onChange={(v) => {
          setDeathDraft(v);
          if (deathDraftError) setDeathDraftError(null);
        }}
        echo={deathDraft ? ormmaEcho(deathDraft, today) : null}
        error={deathDraftError}
        onDone={() => {
          if (!deathDraft) return;
          const why = birthSheetProblem(deathDraft, today);
          if (why) return setDeathDraftError(why);
          setDeath(deathDraft);
          setDeathDraft(null);
          if (errors.death) setErrors({ ...errors, death: null });
        }}
        onClose={() => setDeathDraft(null)}
      />

      {mode === 'edit' ? familyBlock : null}
      {Object.values(errors).some(Boolean) ? <ErrorText text="Please check the fields above." /> : null}
      <Confirm
        visible={removing}
        title={`Remove ${removeName} from the tree?`}
        body={removeBody}
        confirmLabel={`Remove ${removeName}`}
        cancelLabel={`Keep ${removeName}`}
        onCancel={() => setRemoving(false)}
        onConfirm={remove}
        first={offerButton}
        instant={!!offer && offer.kind === 'several'}
      />
      <MergeConfirm index={index} keep={mergeKeep} copy={mergeKeep ? editing ?? null : null} onKeep={() => setMergeKeep(null)} onMerge={() => mergeKeep && mergeInto(mergeKeep)} />
      <Confirm
        visible={!!unlinking}
        title={unlinkCopy?.title ?? ''}
        body={unlinkCopy?.body ?? ''}
        confirmLabel={unlinkCopy?.remove ?? ''}
        cancelLabel={unlinkCopy?.keep ?? ''}
        onCancel={() => setUnlinking(null)}
        onConfirm={unlink}
      />

      <Sheet visible={famOpen} title={familyQuestion} onClose={() => setFamOpen(false)}>
        {families.map((f) => (
          <SheetRow
            key={f.id}
            title={familyLabel(f.name)}
            current={familyId === f.id}
            onPress={() => {
              chooseFamily(f.id);
              setFamOpen(false);
            }}
          />
        ))}
        <SheetRow
          title="Not sure yet"
          current={familyId === null}
          onPress={() => {
            chooseFamily(null);
            setFamOpen(false);
          }}
        />
        <SheetRow
          icon="plus"
          title={marriedIn ? 'A new family' : 'Add a family'}
          onPress={() => {
            setFamOpen(false);
            setAddFamOpen(true);
          }}
        />
      </Sheet>
      <AddFamilySheet
        visible={addFamOpen}
        onClose={() => setAddFamOpen(false)}
        onAdd={(name) => {
          const { family, edit } = addFamilyEdit(name);
          store.apply([edit]);
          chooseFamily(family.id);
          setAddFamOpen(false);
        }}
      />
      {keepAsk ? (
        <KeepSheet
          ask={keepAsk}
          familyName={familyLabel(index.family(keepAsk.family)?.name ?? '')}
          onYes={(openHow) => {
            const id = editing!.id;
            leaving.current = true;
            // "Yes" then S4b: not over another family where they are still "Not linked yet"; S4b can
            // still link them here (code review 2). Close keeps them here as promised: that must set it.
            const after = applyEdits(state.view!, keepAsk.edits);
            store.apply([...keepAsk.edits, ...setJoinedFamilyEdits(after, id, keepAsk.family, { keepOther: openHow })]);
            setKeepAsk(null);
            if (openHow) {
              store.showFlash(keepAsk.saved);
              router.replace(howHref(key, id, keepAsk.family, 'person'));
            } else {
              const w = keepAsk.gender === 'f' ? 'She stays' : keepAsk.gender === 'm' ? 'He stays' : 'They stay';
              store.showFlash(`${keepAsk.saved} ${w} in the ${familyLabel(index.family(keepAsk.family)?.name ?? '')}, not linked yet.`);
              goBack(fallback);
            }
          }}
          onNo={() => {
            leaving.current = true;
            store.apply(keepAsk.edits);
            store.showFlash(keepAsk.saved);
            setKeepAsk(null);
            goBack(fallback);
          }}
        />
      ) : null}
      <DiscardSheet
        visible={!!confirmLeave}
        title={editing ? `Discard your changes to ${nameInLabel(editing)}?` : 'Discard this new person?'}
        onKeep={() => setConfirmLeave(null)}
        onDiscard={() => {
          const go = confirmLeave;
          setConfirmLeave(null);
          go?.();
        }}
      />
    </Screen>
  );
}

/**
 * S5 "Linked to" (option A, Tony 28 Dec 2026): between Save and "Remove … from the tree". Each row
 * is the name, then the relation, then a quiet grey "Remove link" (48 tall) that opens the sheet;
 * the rows are form rows, not people to open (RULES.md Exceptions: 5.2 and 2.4). "Remove link"
 * drops under the name when the row is narrow (320 wide, 200% text).
 */
function LinkedTo({ rows, person, hint, onRemove }: { rows: LinkRow[]; person: Person; hint: boolean; onRemove: (row: LinkRow) => void }) {
  const t = useVeedu();
  return (
    <View>
      <GroupHeader title="Linked to" />
      {rows.map((row) => {
        const r = rowText(person, row);
        const id = row.kind === 'parent' ? row.parent.id : row.kind === 'spouse' ? row.spouse.id : row.kind === 'siblings' ? row.via.id : 'children';
        return (
          <View
            key={`${row.kind}-${id}`}
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, minHeight: 64, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: t.color.hairline }}>
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 200, paddingVertical: 4 }}>
              <Txt variant="body" weight="semibold">
                {r.name}
              </Txt>
              <Txt variant="meta" color={t.color.inkMuted}>
                {r.line}
              </Txt>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={r.label}
              onPress={() => onRemove(row)}
              style={({ pressed }) => ({ minHeight: t.size.target, justifyContent: 'center', paddingHorizontal: 4, marginHorizontal: -4, borderRadius: t.radius.sm, backgroundColor: pressed ? t.color.surface : 'transparent' })}>
              <Txt variant="meta" weight="medium" color={t.color.inkMuted} style={{ textDecorationLine: 'underline' }}>
                Remove link
              </Txt>
            </Pressable>
          </View>
        );
      })}
      {hint ? (
        <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 12 }}>
          Wrong brother or sister? Remove the father or mother they share.
        </Txt>
      ) : null}
    </View>
  );
}

/**
 * "In the tree twice?" (merge-person frame 1, audit M5; DESIGN.md): one full-width row in the
 * "Linked to" row shape, hairlines above and below, 56 high, ink text not underlined, a chevron.
 */
function TwiceRow({ person, onPress }: { person: Person; onPress: () => void }) {
  const t = useVeedu();
  const name = nameInLabel(person);
  return (
    <View>
      <GroupHeader title="In the tree twice?" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} is the same person as someone else in the tree. Choose who.`}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 56,
          paddingVertical: 8,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: t.color.hairline,
          backgroundColor: pressed ? t.color.surface : 'transparent',
        })}>
        <Txt variant="body" style={{ flex: 1 }}>
          {`${name} is the same person as…`}
        </Txt>
        <Icon name="chev" color={t.color.border} size={20} />
      </Pressable>
    </View>
  );
}

/**
 * S5 "Is Mini still part of the Kokkad family?" (wireframe 10). Black: the choice that loses
 * nothing (RULES.md 1.1). Close also keeps her, without the next question (8.4).
 */
function KeepSheet({
  ask,
  familyName,
  onYes,
  onNo,
}: {
  ask: { name: string; newFamily: string | null };
  familyName: string;
  onYes: (openHow: boolean) => void;
  onNo: () => void;
}) {
  return (
    <Sheet visible title={`Is ${ask.name} still part of the ${familyName}?`} onClose={() => onYes(false)}>
      <View style={{ gap: 8, marginTop: 4 }}>
        <Button label={`Yes, keep ${ask.name} in the ${familyName}`} onPress={() => onYes(true)} />
        <Button kind="secondary" label={ask.newFamily ? `No, only the ${ask.newFamily}` : `No, ${ask.name} is not in the ${familyName}`} onPress={onNo} />
      </View>
    </Sheet>
  );
}
