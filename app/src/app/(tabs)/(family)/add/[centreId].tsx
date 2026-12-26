import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import {
  Button,
  DateFields,
  Field,
  Sheet,
  SheetRow,
  StatedLine,
  StepLayout,
  StepTitle,
  TopBar,
  type DateParts,
} from '@/components';
import { possessive } from '@/kinship';
import { addRelativeWithFamily, allowedSlots, defaultHouseFor, SLOT_GENDER, type RelativeSlot } from '@/model';
import { deathFromParts } from '@/onboarding/flow';
import { useFamily } from '@/store';

const SLOT_WORD: Record<RelativeSlot, string> = {
  son: 'son',
  daughter: 'daughter',
  husband: 'husband',
  wife: 'wife',
  father: 'father',
  mother: 'mother',
  brother: 'brother',
  sister: 'sister',
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Add a relative: D1 (which relationship) then D2 (one form), and O8 when
 * opened from a Home prompt ("Add Joy's parents" opens this on Joy with only
 * Father and Mother). `slots` limits the rows; one slot opens the form.
 *
 * Built: the rows, the name, full name, the family line ("Family: <house>.
 * Change", or "Her family name before she married"), "He is with us. Change"
 * with the day, the same-family question, the saved line naming the family,
 * and the NEW tag on Home.
 *
 * TODO(add-relative), for the screen builder: age or date of birth, photo,
 * "You will call him X. Change", the duplicate check on leaving the name
 * field (`findPossibleDuplicates`, D3), and showing D1 as a bottom sheet.
 */
export default function AddRelativeScreen() {
  const params = useLocalSearchParams<{ centreId: string; slots?: string }>();
  const { graph, repo, viewerId, setSavedLine, notePersonAdded } = useFamily();
  const centre = graph.get(String(params.centreId));
  const offered = useMemo(() => {
    if (!centre) return [];
    const allowed = allowedSlots(graph, centre.id);
    const wanted = params.slots ? (String(params.slots).split(',') as RelativeSlot[]) : allowed;
    return wanted.filter((s) => allowed.includes(s));
  }, [graph, centre, params.slots]);
  const [slot, setSlot] = useState<RelativeSlot | null>(offered.length === 1 ? offered[0] : null);

  if (!centre) {
    return (
      <StepLayout top={<TopBar title="Add a person" showBack />} foot={null}>
        <StepTitle title="This person is no longer in the family." />
      </StepLayout>
    );
  }
  const isMe = centre.id === viewerId;
  const owner = isMe ? 'Your' : `${centre.calledName ?? 'Their'}'s`;

  if (!slot) {
    // D1: which relationship.
    return (
      <StepLayout top={<TopBar title={isMe ? 'Add to your family' : `Add to ${centre.calledName}'s family`} showBack />} foot={null}>
        <StepTitle title="Who are you adding?" />
        {offered.map((s) => (
          <SheetRow key={s} title={cap(SLOT_WORD[s])} sub={`${isMe ? 'Your' : cap(possessive(centre.gender))} ${SLOT_WORD[s]}`} onPress={() => setSlot(s)} />
        ))}
      </StepLayout>
    );
  }

  return (
    <AddForm
      key={slot}
      title={`${owner} ${SLOT_WORD[slot]}`}
      slot={slot}
      defaultHouseName={graph.house(defaultHouseFor(graph, centre.id, slot))?.name}
      onSave={async (input, family) => {
        const result = addRelativeWithFamily(repo.getData(), centre.id, slot, input, family);
        if (result.kind === 'ask') return { houseName: result.houseName };
        await repo.apply(() => result.data);
        await notePersonAdded(result.personId);
        const n = input.calledName.trim();
        setSavedLine(result.houseName ? `${n} added to the ${result.houseName} family.` : `${n} added.`);
        router.back();
        return null;
      }}
    />
  );
}

type FamilyChoice = { keepDefault: true } | { name: string; answer?: 'same' | 'different' };

function AddForm({
  title,
  slot,
  defaultHouseName,
  onSave,
}: {
  title: string;
  slot: RelativeSlot;
  defaultHouseName: string | undefined;
  onSave: (
    input: { calledName: string; legalName?: string; lifeStatus: 'living' | 'inMemory'; death?: { date?: string; year?: number } },
    family: FamilyChoice,
  ) => Promise<{ houseName: string } | null>;
}) {
  const gender = SLOT_GENDER[slot];
  const him = gender === 'female' ? 'her' : 'him';
  const he = gender === 'female' ? 'She' : 'He';
  const marriedIn = slot === 'wife' || slot === 'husband' || slot === 'mother';
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [changingFamily, setChangingFamily] = useState(!defaultHouseName);
  const [family, setFamily] = useState(defaultHouseName ?? '');
  const [inMemory, setInMemory] = useState(false);
  const [day, setDay] = useState<DateParts>({ day: '', month: '', year: '' });
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);

  const save = async (answer?: 'same' | 'different') => {
    if (!name.trim()) return setError(`Type ${him === 'her' ? 'her' : 'his'} name.`);
    const parsed = inMemory ? deathFromParts(day) : {};
    if (parsed.error) return setDateError(parsed.error);
    const choice: FamilyChoice = changingFamily ? { name: family, answer } : { keepDefault: true };
    const result = await onSave(
      { calledName: name, legalName: legalName || undefined, lifeStatus: inMemory ? 'inMemory' : 'living', death: parsed.death },
      choice,
    );
    setAsk(result ? result.houseName : null);
  };

  const familyLabel = slot === 'husband' ? 'His family name' : marriedIn ? 'Her family name before she married' : `${gender === 'female' ? 'Her' : 'His'} family name`;

  return (
    <StepLayout top={<TopBar title={title} showBack />} foot={<Button kind="primary" label="Save" onPress={() => save()} />}>
      <Field
        label="Name the family uses"
        tag="(needed)"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (v.trim()) setError(null);
        }}
        error={error}
        autoFocus
        inputProps={{ autoCapitalize: 'words' }}
      />
      <Field label="Full name" tag="(if you know it)" value={legalName} onChangeText={setLegalName} inputProps={{ autoCapitalize: 'words' }} />
      {changingFamily ? (
        <Field label={familyLabel} tag="(if you know it)" value={family} onChangeText={setFamily} inputProps={{ autoCapitalize: 'words' }} />
      ) : (
        <StatedLine text={`Family: ${defaultHouseName}.`} onPress={() => setChangingFamily(true)} />
      )}
      <StatedLine text={inMemory ? `${he} is in our memory.` : `${he} is with us.`} onPress={() => setInMemory(!inMemory)} />
      {inMemory ? (
        <DateFields label={`The day ${he.toLowerCase()} passed away`} tag="(if you know it)" value={day} onChange={setDay} error={dateError} />
      ) : null}
      <Sheet visible={!!ask} title="Is this the same family?" helper={ask ? `A family called ${ask} is already saved.` : undefined} onClose={() => setAsk(null)}>
        <SheetRow title="Yes, the same family." sub="They are relatives from one family." onPress={() => save('same')} />
        <SheetRow title="No, two families with the same name." sub="They only share the name." onPress={() => save('different')} />
      </Sheet>
    </StepLayout>
  );
}
