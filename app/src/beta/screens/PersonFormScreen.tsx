import { router, useNavigation } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { ageOn, dateProblem, formatDateWords, formatPartial, isRoughAge, parsePartial, type DateParts } from '@/beta/model/dates';
import { findDuplicates, normalizeName } from '@/beta/model/duplicates';
import { addFamilyEdit, addPersonEdits, changedFieldNames, defaultFamilyFor, linkExistingEdits, updatePersonEdits, type PersonFields } from '@/beta/model/edits';
import { addedMessage, cleanFamilyName, familyCardLine, familyLabel, familyNameOf, headerRelationLine } from '@/beta/model/labels';
import { RELATION_GENDER, RELATIONS, type Person, type Relation } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { familyHref, goBack, personHref, treeHref } from '../nav';
import { getToday } from '../today';
import { Screen, Title, TopBar } from '../ui/chrome';
import { ChoicePair, DateFields, Echo, emptyDate, ErrorText, FieldBlock, Input, SelectButton, type DateInput } from '../ui/form';
import { Button, PersonRow, TextLink, Txt } from '../ui/kit';
import { Sheet, SheetRow } from '../ui/overlay';
import { AddFamilySheet } from './HomeScreen';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/** S4 Add a person and S5 Edit a person: one form. */
export function AddPersonScreen() {
  return <TreeGate>{(ctx) => <PersonForm {...ctx} mode="add" />}</TreeGate>;
}

export function EditPersonScreen() {
  return <TreeGate>{(ctx) => <PersonForm {...ctx} mode="edit" />}</TreeGate>;
}

const toInput = (v: string | null | undefined): DateInput => {
  const p = parsePartial(v);
  return { day: p.day != null ? String(p.day) : '', month: p.month ?? null, year: p.year != null ? String(p.year) : '' };
};

const toParts = (d: DateInput): DateParts => ({
  day: d.day ? Number(d.day) : undefined,
  month: d.month ?? undefined,
  year: d.year ? Number(d.year) : undefined,
});

function PersonForm({ treeKey: key, store, state, index, mode }: TreeCtx & { mode: 'add' | 'edit' }) {
  const t = useVeedu();
  const today = getToday();
  const editId = useParam('id');
  const anchorId = useParam('anchor');
  const relParam = useParam('relation');
  const familyParam = useParam('family');
  const relation = mode === 'add' && relParam && (RELATIONS as string[]).includes(relParam) ? (relParam as Relation) : undefined;
  const anchor = anchorId ? index.get(anchorId) : undefined;
  const editing = mode === 'edit' && editId ? index.get(editId) : undefined;
  // The person as the server last sent them: unsent changes on this phone are never "someone else" (M8).
  const basePerson = useRef(editing ? (store.serverPerson(editing.id) ?? editing) : undefined);
  const baseUpdatedAt = useRef(basePerson.current?.updatedAt || undefined);
  const navigation = useNavigation() as unknown as {
    addListener: (event: 'beforeRemove', cb: (e: { preventDefault: () => void; data: { action: unknown } }) => void) => () => void;
    dispatch: (action: unknown) => void;
  };
  const leaving = useRef(false);
  const familyTouched = useRef(false);
  const [confirmLeave, setConfirmLeave] = useState<null | (() => void)>(null);

  const initial = useMemo(() => {
    if (editing) {
      const rough = isRoughAge(editing);
      return {
        calledName: editing.calledName,
        legalName: editing.legalName ?? '',
        gender: (editing.gender ?? null) as 'm' | 'f' | null,
        birth: rough ? emptyDate : toInput(editing.birthDate),
        rough,
        roughAge: rough ? String(ageOn(editing, today) ?? '') : '',
        inMemory: editing.inMemory,
        death: toInput(editing.deathDate),
        familyId: editing.familyId && index.family(editing.familyId) ? editing.familyId : null,
      };
    }
    const fam = familyParam && index.family(familyParam) ? familyParam : defaultFamilyFor(index, anchor, relation);
    return { calledName: '', legalName: '', gender: null, birth: emptyDate, rough: false, roughAge: '', inMemory: false, death: emptyDate, familyId: fam };
    // The form starts once; later changes to the tree do not reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [calledName, setCalledName] = useState(initial.calledName);
  const [legalName, setLegalName] = useState(initial.legalName);
  const [gender, setGender] = useState<'m' | 'f' | null>(initial.gender);
  const [birth, setBirth] = useState<DateInput>(initial.birth);
  const [rough, setRough] = useState(initial.rough);
  const [roughAge, setRoughAge] = useState(initial.roughAge);
  const [inMemory, setInMemory] = useState(initial.inMemory);
  const [death, setDeath] = useState<DateInput>(initial.death);
  const [familyId, setFamilyId] = useState<string | null>(initial.familyId);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [dups, setDups] = useState<Person[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [famOpen, setFamOpen] = useState(false);
  const [addFamOpen, setAddFamOpen] = useState(false);

  /** The values in comparable form (dates as typed, so an unfinished date still counts as a change). */
  const snapshotOf = (v: typeof initial) =>
    JSON.stringify([v.calledName.trim(), v.legalName.trim(), v.gender, v.rough ? null : v.birth, v.rough ? v.roughAge : null, v.inMemory, v.inMemory ? v.death : null, v.familyId]);
  const dirty = snapshotOf({ calledName, legalName, gender, birth, rough, roughAge, inMemory, death, familyId }) !== snapshotOf(initial);

  // Leaving with unsaved changes asks first (QA walkthrough issue 3): the top-bar Back, the phone's back, a tab.
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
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

  if (mode === 'edit' && !editing) return <BadLink text="This person is no longer in the tree." />;

  const impliedGender = relation ? RELATION_GENDER[relation] : null;
  const anchorName = anchor?.calledName ?? '';
  const placeholderChild = editing?.isPlaceholder ? index.people.find((c) => c.fatherId === editing.id || c.motherId === editing.id) : undefined;

  let overline: string | undefined;
  let title: string;
  if (mode === 'edit') {
    if (editing!.isPlaceholder) {
      overline = 'Add the name';
      title = placeholderChild ? `${placeholderChild.calledName}'s ${placeholderChild.fatherId === editing!.id ? 'father' : 'mother'}` : 'A parent';
    } else title = `Edit ${editing!.calledName}'s details`;
  } else if (relation && anchor) {
    overline = `Add to ${anchorName}'s family`;
    title = `${anchorName}'s ${relation}`;
  } else if (familyParam && index.family(familyParam)) title = `Add to the ${familyLabel(index.family(familyParam)!.name)}`;
  else title = 'Add a person';

  const fallback = editing ? personHref(key, editing.isPlaceholder && placeholderChild ? placeholderChild.id : editing.id) : anchor ? personHref(key, anchor.id) : familyParam ? familyHref(key, familyParam) : treeHref(key);

  const birthParts = toParts(birth);
  const birthProblem = rough ? null : dateProblem(birthParts, today);
  // The echo adds the age, so the person adding can check it ("14 August 1964 · age 62"). No age for someone in memory.
  const birthAge = !inMemory && birthParts.year ? ageOn({ birthDate: formatPartial(birthParts), ageRecorded: null, ageRecordedOn: null }, today) : null;
  const birthEcho = !rough && !birthProblem && (birthParts.year || birthParts.month) ? formatDateWords(formatPartial(birthParts)) + (birthAge != null ? ` · age ${birthAge}` : '') : null;
  const deathParts = toParts(death);
  const deathProblem = inMemory ? dateProblem(deathParts, today) : null;
  const deathEcho = inMemory && !deathProblem && (deathParts.year || deathParts.month) ? formatDateWords(formatPartial(deathParts)) : null;

  const checkDuplicates = (): Person[] => {
    if (mode !== 'add' || !calledName.trim()) return [];
    if (dismissed.includes(normalizeName(calledName))) return [];
    const found = findDuplicates(index, { calledName, legalName: legalName || undefined }, anchor ? [anchor.id] : []);
    setDups(found);
    return found;
  };

  /** Form values as the fields the edit builders take (used for the form's starting values). */
  const fieldsOf = (v: typeof initial): PersonFields => {
    const bp = toParts(v.birth);
    const dp = toParts(v.death);
    return {
      calledName: v.calledName.trim(),
      legalName: v.legalName.trim() || null,
      gender: impliedGender ?? v.gender,
      birthDate: v.rough ? null : (formatPartial(bp) ?? null),
      ageRecorded: v.rough ? Number(v.roughAge) : null,
      inMemory: v.inMemory,
      deathDate: v.inMemory ? (formatPartial(dp) ?? null) : null,
      familyId: v.familyId,
    };
  };

  const save = () => {
    const e: Record<string, string | null> = {};
    if (!calledName.trim()) e.name = 'Please enter the name the family uses.';
    const g = impliedGender ?? gender;
    if (!g) e.gender = 'Please choose one.';
    if (rough) {
      const n = Number(roughAge);
      if (roughAge.trim() === '' || !Number.isInteger(n) || n < 0 || n > 130) e.birth = 'Please type an age in years, like 70.';
    } else if (birthProblem) e.birth = birthProblem;
    if (deathProblem) e.death = deathProblem;
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    if (checkDuplicates().length) return;

    const fields: PersonFields = {
      calledName: calledName.trim(),
      legalName: legalName.trim() || null,
      gender: g,
      birthDate: rough ? null : formatPartial(birthParts) ?? null,
      ageRecorded: rough ? Number(roughAge) : null,
      inMemory,
      deathDate: inMemory ? formatPartial(deathParts) ?? null : null,
      familyId,
    };

    leaving.current = true;
    if (mode === 'edit' && editing) {
      const initialFields = fieldsOf(initial);
      const current = store.serverPerson(editing.id);
      const base = baseUpdatedAt.current;
      // Someone else changed this person if the server's stamp moved beyond our own saves' stamps.
      const changedElsewhere = !!base && !!current && store.ownStamp(editing.id, base) !== current.updatedAt;
      const theirs = changedElsewhere ? changedFieldNames(basePerson.current, current) : [];
      const mine = (Object.keys(fields) as (keyof PersonFields)[]).filter((k) => JSON.stringify(fields[k] ?? null) !== JSON.stringify(initialFields[k] ?? null));
      const clash = theirs.some((k) => (mine as string[]).includes(k));
      store.apply(updatePersonEdits(state.view!, editing.id, fields, base, initialFields));
      store.showFlash(
        !changedElsewhere
          ? `Saved ${fields.calledName}'s details.`
          : clash
            ? `Someone else changed ${fields.calledName} while you were editing. Where you both changed the same detail, yours was saved.`
            : `Someone else also changed ${fields.calledName}. Both changes were saved.`,
      );
    } else {
      const r = addPersonEdits(state.view!, fields, anchor?.id, relation);
      store.apply(r.edits);
      store.markNew(r.personId);
      store.showFlash(addedMessage(fields.calledName, anchor ? anchorName : null, relation ?? null));
    }
    goBack(fallback);
  };

  const sameAs = (p: Person) => {
    leaving.current = true;
    if (anchor && relation) {
      store.apply(linkExistingEdits(state.view!, p.id, anchor.id, relation));
      store.showFlash(`Linked ${p.calledName} as ${anchorName}'s ${relation}.`);
      goBack(fallback);
    } else {
      router.replace(personHref(key, p.id));
    }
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

  const families = index.families;
  const marriedIn = relation === 'wife' || relation === 'husband' || relation === 'mother';
  const familyQuestion = relation === 'wife' || relation === 'mother' ? 'Her family before she married' : relation === 'husband' ? 'His family' : 'Family they were born in';
  const familyText = familyId ? familyLabel(index.family(familyId)?.name ?? '') : marriedIn ? 'Not sure yet (you can skip this)' : 'Not sure yet';
  const chooseFamily = (id: string | null) => {
    familyTouched.current = true;
    setFamilyId(id);
  };
  /** A full name that includes a family's name suggests that family ("Mini Chempakamattom"). */
  const suggestFamily = (full: string) => {
    if (familyTouched.current || mode !== 'add' || !marriedIn) return;
    const words = full.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = families.find((f) => {
      const n = cleanFamilyName(f.name).toLowerCase();
      return n.length > 1 && words.includes(n);
    });
    if (hit && hit.id !== familyId) setFamilyId(hit.id);
  };

  const familyBlock = (
    <FieldBlock label={familyQuestion} hint={marriedIn ? 'Pick one, or add a new family. You can leave it for now.' : undefined}>
      <View style={{ marginTop: 8 }}>
        <SelectButton label={familyQuestion} value={familyText} onPress={() => setFamOpen(true)} />
      </View>
    </FieldBlock>
  );
  const dupLine = (p: Person) => [p.calledName, headerRelationLine(index, p), familyNameOf(index, p)].filter(Boolean).join(', ');

  return (
    <Screen top={<TopBar left="back" onLeft={leave} />} dock={<Button label="Save" onPress={save} />}>
      <Title overline={overline}>{title}</Title>

      <FieldBlock label="Name the family uses" hint="The name everyone calls them, like Joy or Annu." error={errors.name}>
        <Input
          label="Name the family uses"
          value={calledName}
          onChangeText={(v) => {
            setCalledName(v);
            if (dups.length) setDups([]);
            if (errors.name && v.trim()) setErrors({ ...errors, name: null });
          }}
          onBlur={checkDuplicates}
          autoCapitalize="words"
          invalid={!!errors.name}
          autoFocus={mode === 'add'}
        />
      </FieldBlock>

      {dups.length ? (
        <View style={{ marginTop: 12, backgroundColor: t.color.yellowTint, borderRadius: t.radius.card, padding: 16 }} accessibilityLiveRegion="polite" aria-live="polite">
          <Txt variant="heading" accessibilityRole="header">
            Already in the tree?
          </Txt>
          <Txt variant="meta" style={{ marginTop: 2, color: t.color.ink }}>
            {`We found ${dups.map(dupLine).join('; ')}.`}
          </Txt>
          {dups.slice(0, 3).map((p) => (
            <View key={p.id} style={{ marginTop: 12 }}>
              <View style={{ backgroundColor: t.color.bg, borderRadius: t.radius.sm, overflow: 'hidden', marginBottom: 8 }}>
                <PersonRow name={p.calledName} line={familyCardLine(index, p, p.familyId, today)} tintIndex={tintIndexOf(index, p.familyId)} inMemory={p.inMemory} />
              </View>
              <Button label={`Yes, it's the same ${p.calledName}`} onPress={() => sameAs(p)} />
            </View>
          ))}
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

      {mode === 'add' ? familyBlock : null}

      <FieldBlock label="Full name (if you know it)">
        <Input
          label="Full name (if you know it)"
          value={legalName}
          onChangeText={(v) => {
            setLegalName(v);
            suggestFamily(v);
          }}
          autoCapitalize="words"
          placeholder="Full name"
        />
      </FieldBlock>

      {impliedGender ? null : (
        <FieldBlock label="Man or woman" error={errors.gender}>
          <ChoicePair
            label="Man or woman"
            value={gender}
            onChange={(g) => {
              setGender(g);
              if (errors.gender) setErrors({ ...errors, gender: null });
            }}
            options={[
              { value: 'm', label: 'Man' },
              { value: 'f', label: 'Woman' },
            ]}
          />
        </FieldBlock>
      )}

      {rough ? (
        <FieldBlock label="Rough age" hint="A rough age is fine. For a new baby, type 0." error={errors.birth}>
          <Input label="Rough age in years" value={roughAge} onChangeText={(v) => setRoughAge(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" inputMode="numeric" invalid={!!errors.birth} placeholder="Age in years" />
          <TextLink label="Type the birthday instead" onPress={() => setRough(false)} />
        </FieldBlock>
      ) : (
        <FieldBlock label="Birthday" hint="Leave the year empty if you don't know it." error={errors.birth ?? (birth.year.length === 4 ? birthProblem : null)}>
          <DateFields label="Birthday" value={birth} onChange={setBirth} invalid={!!errors.birth} />
          {birthEcho ? <Echo text={birthEcho} /> : null}
          <TextLink label="Don't know the birthday? Type a rough age." onPress={() => setRough(true)} />
        </FieldBlock>
      )}

      <FieldBlock label="Alive or in memory">
        <ChoicePair
          label="Alive or in memory"
          value={inMemory ? 'mem' : 'alive'}
          onChange={(v) => setInMemory(v === 'mem')}
          options={[
            { value: 'alive', label: 'With us' },
            { value: 'mem', label: 'In memory' },
          ]}
        />
      </FieldBlock>
      {inMemory ? (
        <FieldBlock label="Ormma day (the day they passed)" hint="Leave the year empty if you don't know it." error={errors.death}>
          <DateFields label="Ormma day" value={death} onChange={setDeath} invalid={!!errors.death} />
          {deathEcho ? <Echo text={deathEcho} /> : null}
        </FieldBlock>
      ) : null}

      {mode === 'edit' ? familyBlock : null}
      {Object.values(errors).some(Boolean) ? <ErrorText text="Please check the fields above." /> : null}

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
      <Sheet visible={!!confirmLeave} title={editing ? `Discard your changes to ${editing.calledName || 'this person'}?` : 'Discard this new person?'} onClose={() => setConfirmLeave(null)}>
        <Txt variant="body" style={{ marginTop: 4 }}>
          {"What you typed here hasn't been saved."}
        </Txt>
        <View style={{ gap: 8, marginTop: 20 }}>
          <Button label="Keep editing" onPress={() => setConfirmLeave(null)} />
          <Button
            kind="secondary"
            label="Discard"
            onPress={() => {
              const go = confirmLeave;
              setConfirmLeave(null);
              go?.();
            }}
          />
        </View>
      </Sheet>
    </Screen>
  );
}
