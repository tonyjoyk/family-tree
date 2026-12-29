import { LIMITS } from './limits';
import type { Edit, Person, PersonPhoto } from './types';

/**
 * Shape checks for request bodies. Envelope problems become 400s; a bad single edit
 * becomes a `rejected` entry so one bad record never blocks the rest of a batch.
 */

export type Checked<T> = { ok: true; value: T } | { ok: false; reason: string };

const ID_RE = /^[A-Za-z0-9_.:-]+$/;
/** 'YYYY', 'YYYY-MM', 'YYYY-MM-DD', or '--MM-DD' for a day and month with no year. */
const DATE_RE = /^(\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?|--(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))$/;
const PHOTO_RE = /photo|image|avatar|picture|thumbnail/i;
const EXTRA_KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,39}$/;

/** False for a day the month does not have (2023-02-31, --04-31). A year-less 29 February is allowed. */
function realDay(v: string): boolean {
  const m = v.match(/^(\d{4}|-)-(\d\d)-(\d\d)$/);
  if (!m) return true;
  const year = m[1] === '-' ? 2000 : Number(m[1]);
  const days = new Date(Date.UTC(year, Number(m[2]), 0)).getUTCDate();
  return Number(m[3]) <= days;
}

/** Names that would shadow object methods if stored as fields. */
const RESERVED_KEYS = new Set(Object.getOwnPropertyNames(Object.prototype));

export function isId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= LIMITS.maxIdLength && ID_RE.test(v);
}

export function checkName(v: unknown, what: string): Checked<string> {
  if (typeof v !== 'string') return { ok: false, reason: `${what} must be text` };
  const name = v.trim();
  if (!name) return { ok: false, reason: `${what} is empty` };
  if (name.length > LIMITS.maxNameLength) return { ok: false, reason: `${what} is longer than ${LIMITS.maxNameLength} characters` };
  return { ok: true, value: name };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

type FieldKind = 'id|null' | 'name|null' | 'gender' | 'date' | 'bool' | 'int' | 'spouses';

/** Known person fields. `null` clears every one of them. */
const PERSON_FIELDS: Record<string, FieldKind> = {
  familyId: 'id|null',
  /** The family a person was added from when it is not their birth family (married-in flow). */
  joinedFamilyId: 'id|null',
  calledName: 'name|null',
  legalName: 'name|null',
  /** The first name box holds the full name, so legalName holds the called name (RULES 8.9). */
  mainIsFull: 'bool',
  gender: 'gender',
  birthDate: 'date',
  birthApprox: 'bool',
  ageRecorded: 'int',
  ageRecordedOn: 'date',
  deathDate: 'date',
  inMemory: 'bool',
  isPlaceholder: 'bool',
  placeholder: 'bool',
  birthOrder: 'int',
  fatherId: 'id|null',
  motherId: 'id|null',
  spouseIds: 'spouses',
};

/**
 * Fields accepted on input and ignored: the server's stamp, and the extra fathers and mothers, which
 * only linkParent and unlinkParent change (rule 12; code review minor 2: a whole list could replace
 * another phone's link).
 */
const IGNORED_FIELDS = new Set(['updatedAt', 'extraFatherIds', 'extraMotherIds']);

function checkField(key: string, kind: FieldKind, v: unknown): string | null {
  if (v === null) return null;
  switch (kind) {
    case 'id|null':
      return isId(v) ? null : `${key} is not a valid id`;
    case 'name|null': {
      if (typeof v !== 'string') return `${key} must be text`;
      return v.length > LIMITS.maxNameLength ? `${key} is longer than ${LIMITS.maxNameLength} characters` : null;
    }
    case 'gender':
      return v === 'm' || v === 'f' ? null : `${key} must be 'm', 'f' or null`;
    case 'date':
      if (typeof v !== 'string' || !DATE_RE.test(v)) return `${key} must be YYYY, YYYY-MM, YYYY-MM-DD or --MM-DD`;
      return realDay(v) ? null : `${key} is not a real date`;
    case 'bool':
      return typeof v === 'boolean' ? null : `${key} must be true or false`;
    case 'int':
      return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1000 ? null : `${key} must be a whole number from 0 to 1000`;
    case 'spouses':
      if (!Array.isArray(v)) return `${key} must be a list`;
      if (v.length > LIMITS.maxSpouses) return `${key} has more than ${LIMITS.maxSpouses} entries`;
      return v.every(isId) ? null : `${key} holds an invalid id`;
  }
}

function checkPersonPatch(raw: unknown): Checked<Partial<Person> & { id: string }> {
  if (!isPlainObject(raw)) return { ok: false, reason: 'person must be an object' };
  if (!isId(raw.id)) return { ok: false, reason: 'person.id is missing or invalid' };
  const out: Record<string, unknown> = { id: raw.id };
  let extras = 0;
  for (const [key, v] of Object.entries(raw)) {
    if (key === 'id' || IGNORED_FIELDS.has(key) || v === undefined) continue;
    // `photo: null` removes the photo (photos-architecture.md section 1). Only POST /photos sets one,
    // so any other photo value, and any other photo-like key, is still refused.
    if (key === 'photo' && v === null) {
      out.photo = null;
      continue;
    }
    if (key === 'photo') return { ok: false, reason: 'a photo is set only by uploading it' };
    if (PHOTO_RE.test(key)) return { ok: false, reason: `photo fields are not stored (${key})` };
    const kind = Object.hasOwn(PERSON_FIELDS, key) ? PERSON_FIELDS[key] : undefined;
    if (kind) {
      if (kind === 'date' && v === '') {
        out[key] = null; // An emptied date field clears the date.
        continue;
      }
      const err = checkField(key, kind, v);
      if (err) return { ok: false, reason: err };
      out[key] = kind === 'spouses' && Array.isArray(v) ? [...new Set(v as string[])] : v;
      continue;
    }
    // Unknown fields: keep small primitives so a newer client loses nothing; refuse anything else.
    if (!EXTRA_KEY_RE.test(key) || RESERVED_KEYS.has(key)) return { ok: false, reason: `unknown field ${JSON.stringify(key.slice(0, 40))}` };
    if (++extras > LIMITS.maxExtraFields) return { ok: false, reason: 'too many unknown fields' };
    const ok =
      v === null ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v)) ||
      (typeof v === 'string' && v.length <= LIMITS.maxExtraStringLength);
    if (!ok) return { ok: false, reason: `field ${key} must be short text, a number, true/false or null` };
    out[key] = v;
  }
  return { ok: true, value: out as Partial<Person> & { id: string } };
}

/** Ops an Undo may hold (rule 13): person and link edits only; never another undo, a family or the tree name. */
const UNDO_OPS = new Set(['putPerson', 'deletePerson', 'linkSpouse', 'unlinkSpouse', 'linkParent', 'unlinkParent', 'unsetParent', 'deletePlaceholder', 'mergePlaceholder']);

/** Edits a request holds, an Undo's inner edits included (the request limit counts them all). */
export function editCount(edits: unknown[]): number {
  let n = 0;
  for (const e of edits) n += isPlainObject(e) && e.op === 'undo' && Array.isArray(e.edits) ? Math.max(1, e.edits.length) : 1;
  return n;
}

const strictFlag = (v: unknown): Checked<true | undefined> => (v === undefined ? { ok: true, value: undefined } : v === true ? { ok: true, value: true } : { ok: false, reason: 'strict must be true' });

export function checkEdit(raw: unknown): Checked<Edit> {
  if (!isPlainObject(raw)) return { ok: false, reason: 'edit must be an object' };
  switch (raw.op) {
    case 'putPerson': {
      const person = checkPersonPatch(raw.person);
      if (!person.ok) return person;
      const base = raw.baseUpdatedAt;
      if (base !== undefined && base !== null && typeof base !== 'string') return { ok: false, reason: 'baseUpdatedAt must be text' };
      const edit: Edit = { op: 'putPerson', person: person.value };
      if (typeof base === 'string') edit.baseUpdatedAt = base;
      return { ok: true, value: edit };
    }
    case 'deletePerson':
    case 'deleteFamily':
      if (!isId(raw.id)) return { ok: false, reason: 'id is missing or invalid' };
      return { ok: true, value: { op: raw.op, id: raw.id } };
    case 'putFamily': {
      const f = raw.family;
      if (!isPlainObject(f) || !isId(f.id)) return { ok: false, reason: 'family.id is missing or invalid' };
      if (f.name === undefined) return { ok: true, value: { op: 'putFamily', family: { id: f.id } } };
      const name = checkName(f.name, 'family.name');
      if (!name.ok) return name;
      return { ok: true, value: { op: 'putFamily', family: { id: f.id, name: name.value } } };
    }
    case 'linkSpouse':
    case 'unlinkSpouse': {
      if (!isId(raw.id) || !isId(raw.spouseId)) return { ok: false, reason: 'id or spouseId is missing or invalid' };
      if (raw.id === raw.spouseId) return { ok: false, reason: 'a person cannot be their own husband or wife' };
      if (raw.op === 'linkSpouse') return { ok: true, value: { op: 'linkSpouse', id: raw.id, spouseId: raw.spouseId } };
      const strict = strictFlag(raw.strict);
      if (!strict.ok) return strict;
      return { ok: true, value: { op: 'unlinkSpouse', id: raw.id, spouseId: raw.spouseId, ...(strict.value ? { strict: true as const } : {}) } };
    }
    case 'mergePlaceholder': {
      if (!isId(raw.from) || !isId(raw.into)) return { ok: false, reason: 'from or into is missing or invalid' };
      if (raw.from === raw.into) return { ok: false, reason: 'from and into are the same person' };
      if (raw.slot !== 'fatherId' && raw.slot !== 'motherId') return { ok: false, reason: "slot must be 'fatherId' or 'motherId'" };
      if (raw.child !== undefined && !isId(raw.child)) return { ok: false, reason: 'child is not a valid id' };
      const edit: Edit = { op: 'mergePlaceholder', from: raw.from, into: raw.into, slot: raw.slot };
      if (raw.child !== undefined) edit.child = raw.child as string;
      return { ok: true, value: edit };
    }
    case 'mergePerson': {
      if (!isId(raw.keep) || !isId(raw.copy)) return { ok: false, reason: 'keep or copy is missing or invalid' };
      if (raw.keep === raw.copy) return { ok: false, reason: 'keep and copy are the same person' };
      return { ok: true, value: { op: 'mergePerson', keep: raw.keep, copy: raw.copy } };
    }
    case 'deletePlaceholder': {
      if (!isId(raw.id)) return { ok: false, reason: 'id is missing or invalid' };
      const strict = strictFlag(raw.strict);
      if (!strict.ok) return strict;
      return { ok: true, value: { op: 'deletePlaceholder', id: raw.id, ...(strict.value ? { strict: true as const } : {}) } };
    }
    case 'linkParent':
    case 'unlinkParent': {
      if (!isId(raw.id) || !isId(raw.parentId)) return { ok: false, reason: 'id or parentId is missing or invalid' };
      if (raw.id === raw.parentId) return { ok: false, reason: 'a person cannot be their own parent' };
      if (raw.slot !== 'fatherId' && raw.slot !== 'motherId') return { ok: false, reason: "slot must be 'fatherId' or 'motherId'" };
      if (raw.op === 'linkParent') return { ok: true, value: { op: 'linkParent', id: raw.id, parentId: raw.parentId, slot: raw.slot } };
      const strict = strictFlag(raw.strict);
      if (!strict.ok) return strict;
      return { ok: true, value: { op: 'unlinkParent', id: raw.id, parentId: raw.parentId, slot: raw.slot, ...(strict.value ? { strict: true as const } : {}) } };
    }
    case 'unsetParent':
      if (!isId(raw.id) || !isId(raw.ifParentId)) return { ok: false, reason: 'id or ifParentId is missing or invalid' };
      if (raw.id === raw.ifParentId) return { ok: false, reason: 'a person cannot be their own parent' };
      if (raw.slot !== 'fatherId' && raw.slot !== 'motherId') return { ok: false, reason: "slot must be 'fatherId' or 'motherId'" };
      if (raw.ifUnnamed !== undefined && raw.ifUnnamed !== true) return { ok: false, reason: 'ifUnnamed must be true when present' };
      return { ok: true, value: { op: 'unsetParent', id: raw.id, slot: raw.slot, ifParentId: raw.ifParentId, ...(raw.ifUnnamed ? { ifUnnamed: true as const } : {}) } };
    case 'undo': {
      if (raw.who !== undefined && !isId(raw.who)) return { ok: false, reason: 'who is not a valid id' };
      if (!Array.isArray(raw.edits) || raw.edits.length === 0) return { ok: false, reason: 'undo.edits must be a list of edits' };
      if (raw.edits.length > LIMITS.maxEditsPerRequest) return { ok: false, reason: `at most ${LIMITS.maxEditsPerRequest} edits per request` };
      const edits: Edit[] = [];
      for (const sub of raw.edits) {
        if (!isPlainObject(sub) || !UNDO_OPS.has(String(sub.op))) return { ok: false, reason: `undo cannot hold ${JSON.stringify(String(isPlainObject(sub) ? sub.op : sub).slice(0, 40))}` };
        const c = checkEdit(sub);
        if (!c.ok) return { ok: false, reason: `undo: ${c.reason}` };
        edits.push(c.value);
      }
      return { ok: true, value: { op: 'undo', ...(raw.who !== undefined ? { who: raw.who as string } : {}), edits } };
    }
    case 'renameTree': {
      const name = checkName(raw.name, 'name');
      if (!name.ok) return name;
      return { ok: true, value: { op: 'renameTree', name: name.value } };
    }
    default:
      return { ok: false, reason: `unknown op ${JSON.stringify(String(raw.op).slice(0, 40))}` };
  }
}

/** Kinds of change in a save, reported by the app for the monthly counts (no names). */
export interface CountsReport {
  newPerson: number;
  link: number;
  undo: number;
}

export interface EditsRequest {
  baseVersion: number | null;
  edits: unknown[];
  /** Optional; missing from older apps. */
  counts: CountsReport | null;
}

const COUNT_KEYS = ['newPerson', 'link', 'undo'] as const;

/**
 * `counts` is optional and only ever numbers: anything else is ignored, never a reason to refuse the
 * save. Each kind is at most the number of edits in the save (code review minor 5: one save can't
 * report more changes than it holds). A save retried after a lost reply is counted again: the
 * request carries no save id to tell a retry apart (noted in the plan's review fixes).
 */
function checkCounts(v: unknown, edits: number): CountsReport | null {
  if (!isPlainObject(v)) return null;
  const out: CountsReport = { newPerson: 0, link: 0, undo: 0 };
  for (const k of COUNT_KEYS) {
    const n = v[k];
    if (typeof n === 'number' && Number.isInteger(n) && n > 0) out[k] = Math.min(n, edits);
  }
  return out.newPerson + out.link + out.undo > 0 ? out : null;
}

/** Envelope check for POST /api/trees/:key/edits. Failures here are 400s. */
export function checkEditsRequest(body: unknown): Checked<EditsRequest> {
  if (!isPlainObject(body)) return { ok: false, reason: 'body must be a JSON object' };
  if (!Array.isArray(body.edits)) return { ok: false, reason: 'edits must be a list' };
  if (body.edits.length === 0) return { ok: false, reason: 'edits is empty' };
  if (editCount(body.edits) > LIMITS.maxEditsPerRequest) return { ok: false, reason: `at most ${LIMITS.maxEditsPerRequest} edits per request` };
  const bv = body.baseVersion;
  if (bv !== undefined && bv !== null && !(typeof bv === 'number' && Number.isInteger(bv) && bv >= 0)) {
    return { ok: false, reason: 'baseVersion must be a whole number' };
  }
  return { ok: true, value: { baseVersion: typeof bv === 'number' ? bv : null, edits: body.edits, counts: checkCounts(body.counts, body.edits.length) } };
}

/** A photo id: 22 characters made on the phone with crypto.getRandomValues. */
export const PHOTO_ID_RE = /^[A-Za-z0-9_-]{22}$/;
const HASH_RE = /^[A-Za-z0-9+/]+={0,2}$/;

export interface PhotoFields {
  person: string;
  photo: PersonPhoto;
}

/** The text fields of POST /photos: `person`, `id`, `hash`, `w` (photos-architecture.md section 2). */
export function checkPhotoFields(raw: { person?: unknown; id?: unknown; hash?: unknown; w?: unknown }): Checked<PhotoFields> {
  if (!isId(raw.person)) return { ok: false, reason: 'person is missing or invalid' };
  if (typeof raw.id !== 'string' || !PHOTO_ID_RE.test(raw.id)) return { ok: false, reason: 'id must be 22 letters, digits, - or _' };
  if (typeof raw.hash !== 'string' || !raw.hash || raw.hash.length > LIMITS.photoHashMaxLength || !HASH_RE.test(raw.hash)) {
    return { ok: false, reason: `hash must be base64 of at most ${LIMITS.photoHashMaxLength} characters` };
  }
  const w = typeof raw.w === 'string' && /^\d{1,4}$/.test(raw.w) ? Number(raw.w) : raw.w;
  if (typeof w !== 'number' || !Number.isInteger(w) || w < LIMITS.photoMinSide || w > LIMITS.photoMaxSide) {
    return { ok: false, reason: `w must be a whole number from ${LIMITS.photoMinSide} to ${LIMITS.photoMaxSide}` };
  }
  return { ok: true, value: { person: raw.person, photo: { id: raw.id, hash: raw.hash, w } } };
}

export interface CreateRequest {
  name: string;
  familyName: string;
}

export function checkCreateRequest(body: unknown): Checked<CreateRequest> {
  if (!isPlainObject(body)) return { ok: false, reason: 'body must be a JSON object' };
  const name = checkName(body.name, 'name');
  if (!name.ok) return name;
  const familyName = checkName(body.familyName, 'familyName');
  if (!familyName.ok) return familyName;
  return { ok: true, value: { name: name.value, familyName: familyName.value } };
}
