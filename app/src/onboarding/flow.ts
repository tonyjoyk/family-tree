import { FamilyGraph } from '../model/graph';
import {
  addFirstPerson,
  addHouse,
  addRelative,
  dropHouseIfUnused,
  findHouseByName,
  houseMembers,
  houseNameKey,
  renameHouse,
  updatePerson,
  type OperationOptions,
} from '../model/operations';
import type { DeathInfo, FamilyData, Gender, HouseId, Person, PersonId } from '../model/types';
import {
  ONBOARDING_STEPS,
  withTermPack,
  withViewer,
  type OnboardingStep,
  type PhoneSettings,
} from '../store/settings';

/**
 * The first run, as pure functions (onboarding-first-family.md, sections 2
 * and 6). Each step takes the stored data and the phone settings and returns
 * the new pair; the controller then saves the data once and the settings once,
 * in that order. Screens never work anything out.
 *
 * Rules kept here:
 * - Each "Next" saves. Skip writes nothing but the step.
 * - Back then Next updates the saved person; it never inserts a second one.
 * - A family name that matches an existing family is never merged silently:
 *   the step returns a question (O4b) and saves nothing until it is answered.
 */

export interface FlowState {
  data: FamilyData;
  settings: PhoneSettings;
}

export type ParentSlot = 'father' | 'mother';

/** O4b: "Is this the same family?" */
export interface SameFamilyQuestion {
  houseId: HouseId;
  houseName: string;
  /** "Your father's family is also called <house>." */
  helper: string;
}

export type SameFamilyAnswer = 'same' | 'different';

export type StepResult =
  | { kind: 'saved'; state: FlowState }
  /** The D4 error under the name field. Nothing is saved. */
  | { kind: 'invalid'; error: string }
  /** Ask O4b, then call again with the answer. Nothing is saved. */
  | { kind: 'ask'; question: SameFamilyQuestion };

export interface MeInput {
  calledName: string;
  /** Son or Daughter, or neither. */
  gender: 'male' | 'female' | null;
}

export interface ParentInput {
  calledName: string;
  /** "His family name" / "Her family name before she married". Optional. */
  familyName: string;
  /** "He is in our memory". */
  inMemory: boolean;
  /** "The day he passed away" (if you know it). Ignored unless in memory. */
  death?: DeathInfo;
}

export type WordsChoice =
  | { kind: 'pack'; packId: string }
  /** "Something else": English, plus the user's own word for each parent. */
  | { kind: 'own'; words: Record<PersonId, string> };

// ---------- steps and routes ----------

const STEP_NUMBER: Partial<Record<OnboardingStep, number>> = { me: 1, father: 2, mother: 3, words: 4 };

/** "Step 2 of 4". Null for the welcome and the reveal. */
export function stepLabel(step: OnboardingStep): string | null {
  const n = STEP_NUMBER[step];
  return n ? `Step ${n} of 4` : null;
}

export function laterStep(a: OnboardingStep, b: OnboardingStep): OnboardingStep {
  return ONBOARDING_STEPS.indexOf(a) >= ONBOARDING_STEPS.indexOf(b) ? a : b;
}

function livePeople(data: FamilyData): Person[] {
  return data.people.filter((p) => !p.deletedAt);
}

/**
 * The first unfinished step. A phone with family data and no first-run record
 * (it had a family before the first run existed, or the demo) is done.
 */
export function currentStep(state: FlowState): OnboardingStep {
  return state.settings.onboarding?.step ?? (livePeople(state.data).length ? 'done' : 'me');
}

export const ONBOARDING_ROUTES = {
  welcome: '/onboarding',
  me: '/onboarding/you',
  father: '/onboarding/father',
  mother: '/onboarding/mother',
  words: '/onboarding/words',
  reveal: '/onboarding/started',
  home: '/',
} as const;

/** Where the app opens for a step. 'me' opens the welcome (O1): nothing has been written yet. */
export function routeForStep(step: OnboardingStep): string {
  switch (step) {
    case 'me':
      return ONBOARDING_ROUTES.welcome;
    case 'done':
      return ONBOARDING_ROUTES.home;
    default:
      return ONBOARDING_ROUTES[step];
  }
}

export function meOf(state: FlowState): Person | undefined {
  const graph = new FamilyGraph(state.data);
  return graph.get(state.settings.viewerId);
}

export function parentOf(state: FlowState, slot: ParentSlot): Person | undefined {
  const graph = new FamilyGraph(state.data);
  const me = graph.get(state.settings.viewerId);
  if (!me) return undefined;
  return slot === 'father' ? graph.fatherOf(me.id) : graph.motherOf(me.id);
}

/**
 * Self-repair after the app was closed between the data save and the settings
 * save of one step: the person is saved but the step was not moved on. The
 * first person made on the phone is "me"; a saved parent means that step is done.
 */
export function reconcile(state: FlowState): FlowState {
  const step = currentStep(state);
  if (step === 'done' || !state.settings.onboarding) return state;
  const graph = new FamilyGraph(state.data);
  let settings = state.settings;
  if (!graph.has(settings.viewerId)) {
    const first = livePeople(state.data)[0];
    if (!first) return state;
    settings = withViewer(settings, first.id);
  }
  const me = settings.viewerId;
  let next = step;
  if (next === 'me') next = 'father';
  if (next === 'father' && graph.fatherOf(me)) next = 'mother';
  if (next === 'mother' && graph.motherOf(me)) next = 'words';
  if (next !== step) settings = { ...settings, onboarding: { ...settings.onboarding, step: next } };
  return settings === state.settings ? state : { data: state.data, settings };
}

function withStep(settings: PhoneSettings, step: OnboardingStep): PhoneSettings {
  const current = settings.onboarding?.step ?? 'me';
  return { ...settings, onboarding: { ...settings.onboarding, step: laterStep(current, step) } };
}

// ---------- O2: you ----------

export function saveMe(state: FlowState, input: MeInput, opts: OperationOptions = {}): StepResult {
  const calledName = input.calledName.trim();
  if (!calledName) return { kind: 'invalid', error: 'Type your name.' };
  const gender: Gender = input.gender ?? 'unknown';
  const graph = new FamilyGraph(state.data);
  let data: FamilyData;
  let meId: PersonId;
  if (graph.has(state.settings.viewerId)) {
    meId = state.settings.viewerId;
    data = updatePerson(state.data, meId, { calledName, gender }, opts);
  } else {
    ({ data, personId: meId } = addFirstPerson(state.data, { calledName, gender }, opts));
  }
  const settings = withStep(withViewer(state.settings, meId), 'father');
  return { kind: 'saved', state: { data, settings } };
}

// ---------- O3, O4: father, mother ----------

export function skipParent(state: FlowState, slot: ParentSlot): StepResult {
  return { kind: 'saved', state: { data: state.data, settings: withStep(state.settings, slot === 'father' ? 'mother' : 'words') } };
}

export function nameError(slot: ParentSlot, canSkip: boolean): string {
  const him = slot === 'father' ? 'his' : 'her';
  return canSkip ? `Type ${him} name, or tap Skip.` : `Type ${him} name.`;
}

export function saveParent(
  state: FlowState,
  slot: ParentSlot,
  input: ParentInput,
  answer?: SameFamilyAnswer,
  opts: OperationOptions = {},
): StepResult {
  const graph = new FamilyGraph(state.data);
  const me = graph.get(state.settings.viewerId);
  if (!me) throw new Error('No "me" yet: the first step must be saved first.');
  const existing = slot === 'father' ? graph.fatherOf(me.id) : graph.motherOf(me.id);
  const calledName = input.calledName.trim();
  if (!calledName) return { kind: 'invalid', error: nameError(slot, !existing) };

  // 1. The family name to a house id.
  const resolved = resolveHouse(state.data, graph, me, slot, existing, input.familyName, answer);
  if (resolved.kind === 'ask') return resolved;
  let data = resolved.data;
  const houseId = resolved.houseId;

  const lifeStatus = input.inMemory ? 'inMemory' : 'living';
  const death = input.inMemory && input.death && (input.death.date || input.death.year) ? input.death : undefined;

  // 2. Insert the parent through the slot, or update the one saved before (Back then Next).
  if (existing) {
    data = updatePerson(data, existing.id, { calledName, houseId, lifeStatus, death }, opts);
    data = dropHouseIfUnused(data, existing.houseId !== houseId ? existing.houseId : undefined);
  } else {
    data = addRelative(data, me.id, slot, { calledName, houseId, lifeStatus, death }, { now: opts.now, id: opts.id }).data;
    if (houseId === undefined) {
      // addRelative gives a new father the child's family; the first run asks instead, so keep it empty.
      const added = data.people[data.people.length - 1];
      if (added.houseId !== undefined) data = updatePerson(data, added.id, { houseId: undefined }, opts);
    }
  }

  // 3. A child takes the father's family by default (open question 1).
  if (slot === 'father' && me.houseId !== houseId) {
    const oldMeHouse = me.houseId;
    data = updatePerson(data, me.id, { houseId }, opts);
    data = dropHouseIfUnused(data, oldMeHouse);
  }

  // 4. The step.
  return { kind: 'saved', state: { data, settings: withStep(state.settings, slot === 'father' ? 'mother' : 'words') } };
}

type HouseResolution = { kind: 'house'; data: FamilyData; houseId: HouseId | undefined } | Extract<StepResult, { kind: 'ask' }>;

function resolveHouse(
  data: FamilyData,
  graph: FamilyGraph,
  me: Person,
  slot: ParentSlot,
  existing: Person | undefined,
  familyName: string,
  answer: SameFamilyAnswer | undefined,
): HouseResolution {
  const name = familyName.trim().replace(/\s+/g, ' ');
  if (!name) return { kind: 'house', data, houseId: undefined };
  const current = graph.house(existing?.houseId);

  // Unchanged (Back then Next): keep the same house and whatever was answered before.
  if (current && houseNameKey(current.name) === houseNameKey(name)) return { kind: 'house', data, houseId: current.id };

  const match = findHouseByName(data, name).find((h) => h.id !== current?.id);
  if (match) {
    if (!answer) return { kind: 'ask', question: { houseId: match.id, houseName: match.name, helper: sameFamilyHelper(graph, me, slot, match.id, match.name) } };
    if (answer === 'same') return { kind: 'house', data, houseId: match.id };
    const made = addHouse(data, name);
    return { kind: 'house', data: made.data, houseId: made.houseId };
  }

  // A changed name renames the house when only this person uses it (the child of a father follows him).
  if (current) {
    const others = houseMembers(data, current.id).filter((p) => p.id !== existing?.id && !(slot === 'father' && p.id === me.id));
    if (!others.length) return { kind: 'house', data: renameHouse(data, current.id, name), houseId: current.id };
  }
  const made = addHouse(data, name);
  return { kind: 'house', data: made.data, houseId: made.houseId };
}

function sameFamilyHelper(graph: FamilyGraph, me: Person, slot: ParentSlot, houseId: HouseId, houseName: string): string {
  const other = slot === 'mother' ? graph.fatherOf(me.id) : graph.motherOf(me.id);
  if (other?.houseId === houseId) return `Your ${slot === 'mother' ? "father's" : "mother's"} family is also called ${houseName}.`;
  return `A family called ${houseName} is already saved.`;
}

// ---------- O5: words ----------

export function saveWords(state: FlowState, choice: WordsChoice): StepResult {
  const me = state.settings.viewerId;
  let settings = withTermPack(state.settings, me, choice.kind === 'pack' ? choice.packId : 'en');
  if (choice.kind === 'own') {
    const words = Object.fromEntries(
      Object.entries(choice.words)
        .map(([id, w]) => [id, w.trim()] as const)
        .filter(([, w]) => !!w),
    );
    const all = settings.ownWordsByViewer ?? {};
    settings = { ...settings, ownWordsByViewer: { ...all, [me]: { ...(all[me] ?? {}), ...words } } };
  }
  return { kind: 'saved', state: { data: state.data, settings: withStep(settings, 'reveal') } };
}

/** "Skip, use English words". */
export function skipWords(state: FlowState): StepResult {
  return saveWords(state, { kind: 'pack', packId: 'en' });
}

// ---------- O6: the end ----------

export function finish(state: FlowState): StepResult {
  const settings = withStep(state.settings, 'done');
  return { kind: 'saved', state: { data: state.data, settings: { ...settings, onboarding: { step: 'done', startedNote: true } } } };
}

// ---------- the D7 date input ----------

/**
 * "The day he passed away" from Day, Month and Year boxes, all optional.
 * A full date gives a date; a year alone gives a year. Anything that is not a
 * real date asks to check it (nothing is guessed).
 */
export function deathFromParts(parts: { day: string; month: string; year: string }, today = new Date()): { death?: DeathInfo; error?: string } {
  const [d, m, y] = [parts.day.trim(), parts.month.trim(), parts.year.trim()];
  if (!d && !m && !y) return {};
  const bad = { error: 'Check the date, or leave it empty.' };
  const year = Number(y);
  if (!y || !/^\d{4}$/.test(y) || year < 1800 || year > today.getFullYear()) return bad;
  if (!d && !m) return { death: { year } };
  const month = Number(m);
  const day = Number(d);
  if (!d || !m || month < 1 || month > 12 || day < 1) return bad;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return bad;
  const iso = `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { death: { date: iso } };
}

/** The boxes for a saved death (Back to O3b keeps what was typed). */
export function partsFromDeath(death: DeathInfo | undefined): { day: string; month: string; year: string } {
  if (death?.date) {
    const [y, m, d] = death.date.split('-');
    return { day: String(Number(d)), month: String(Number(m)), year: y };
  }
  return { day: '', month: '', year: death?.year ? String(death.year) : '' };
}
