import { cleanCode, normaliseName, weakCode } from '../../../api/_lib/familyCode';
import type { FoundTree } from '@/remote/api';
import { ApiError, isNetworkError } from '@/remote/api';

import { cleanFamilyName, familyLabel } from './labels';

/**
 * Screen logic for many family trees (multi-tree-directions-audit.md section 3): the family code
 * field, the join search, and the words each answer from the server gets. The code rules are the
 * server's own (api/_lib/familyCode.ts), so the phone and the server never disagree.
 */

export const OFFLINE = "Couldn't reach Veedu. Check your connection and try again.";
export const CODE_TOO_SHORT = 'Type all 5 numbers.';
export const CODE_WEAK = 'Pick numbers that are harder to guess.';
export const CREATE_OFF = 'New family trees are switched off for now. Ask your family for the link.';
export const TREE_CAP = "Veedu can't take new family trees right now. Try again later.";
export const WRONG_CODE = "That code doesn't match. Check the numbers and try again.";
export const TOO_MANY_TRIES = 'Too many tries. Wait 15 minutes and try again.';
export const JOIN_PAUSED = 'Joining by code is paused for an hour. Ask your family for the link.';
export const TOO_MANY_SEARCHES = 'Too many searches. Wait a few minutes and try again.';
export const TOO_MANY_TREES = 'Too many new family trees from here today. Try again tomorrow.';
export const TOO_MANY_CHECKS = 'Too many tries. Wait a few minutes and try again.';
export const SOMETHING_WRONG = 'Something went wrong. Try again.';
export const TREE_GONE = 'This family tree is no longer here. Search again.';

/** What the code field keeps from typing or pasting: numbers only, at most 5. */
export const codeDigits = (text: string) => text.replace(/\D/g, '').slice(0, 5);

/** The message by the code field when choosing a code, or null when it can be used. Only two patterns are refused. */
export function chosenCodeProblem(text: string): string | null {
  const code = cleanCode(text);
  if (!code) return CODE_TOO_SHORT;
  return weakCode(code) ? CODE_WEAK : null;
}

/** The message by the code field when joining, before anything is sent. */
export const typedCodeProblem = (text: string): string | null => (cleanCode(text) ? null : CODE_TOO_SHORT);

/** Screen readers hear a code one number at a time: "4 8 2 9 1". */
export const spokenCode = (code: string) => [...code].join(' ');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10" -> "Started Oct 2026". */
export function startedText(month: string | undefined): string | null {
  const m = month?.match(/^(\d{4})-(\d{2})$/);
  const i = m ? Number(m[2]) - 1 : -1;
  return m && i >= 0 && i < 12 ? `Started ${MONTHS[i]} ${m[1]}` : null;
}

/** The name as people say it in a sentence: "Kokkad" (no trailing "family"). */
export const sayName = (treeName: string) => cleanFamilyName(treeName) || treeName.trim();

// ---------------------------------------------------------------- search

/** What the search page last got from the server: the query (normalised) and its answer. */
export interface LastSearch {
  q: string;
  results: FoundTree[];
  more: boolean;
}

export type SearchStep =
  /** Under 4 letters and not submitted: the hint only, no list. */
  | { kind: 'hint' }
  /** Answered from the last results, no request: they held every match. */
  | { kind: 'local'; results: FoundTree[] }
  | { kind: 'fetch'; q: string };

/**
 * What to do with what is typed. 4 letters or more searches (as typing pauses); 2 or 3 letters only
 * when submitted (a short name, typed in full). Once an answer held every match (`more` false), a
 * longer query that starts with it is filtered here, with no request.
 */
export function searchStep(typed: string, submitted: boolean, last: LastSearch | null): SearchStep {
  const q = normaliseName(typed);
  const short = q.length < 4;
  // The answer already held for this very query (a short name submitted earlier, then Back): keep it.
  if (last && last.q === q && q.length >= 2) return { kind: 'local', results: last.results };
  if (q.length < 2 || (short && !submitted)) return { kind: 'hint' };
  if (last && !short && last.q.length >= 4 && !last.more && q.startsWith(last.q)) {
    return { kind: 'local', results: last.results.filter((r) => normaliseName(r.name).startsWith(q)) };
  }
  return { kind: 'fetch', q };
}

/** Two results with the same name each show the month started; the server only sends it then. */
export const rowSecondLine = (r: FoundTree) => startedText(r.started);

// ---------------------------------------------------------------- answers from the server

const codeOf = (e: unknown) => (e instanceof ApiError ? e.code : null);

/** Step 1 "Choose a code" and step 2 "Start the tree": what a refusal says. */
export function createErrorText(e: unknown): string {
  if (isNetworkError(e)) return OFFLINE;
  const code = codeOf(e);
  if (code === 'tree-cap') return TREE_CAP;
  if (code === 'create-limit') return TOO_MANY_TREES;
  if (code === 'find-limit') return TOO_MANY_CHECKS;
  if (code === 'bad-request') return SOMETHING_WRONG;
  if (code === 'weak-code') return CODE_WEAK;
  if (code === 'bad-code') return CODE_TOO_SHORT;
  const status = (e as ApiError).status;
  if (status === 403 || status === 405) return CREATE_OFF;
  return OFFLINE;
}

/** "Open the tree" on the join page: what a refusal says. */
export function joinErrorText(e: unknown): string {
  if (isNetworkError(e)) return OFFLINE;
  const code = codeOf(e);
  if (code === 'wrong-code') return WRONG_CODE;
  if (code === 'too-many-tries') return TOO_MANY_TRIES;
  if (code === 'join-paused') return JOIN_PAUSED;
  if (code === 'bad-code') return CODE_TOO_SHORT;
  if (code === 'not-found') return TREE_GONE;
  return OFFLINE;
}

/** True when the answer means the person may have picked the wrong family (shows "Pick another family"). */
export const isWrongCode = (e: unknown) => codeOf(e) === 'wrong-code';

/** The search page: what a refusal says. */
export function findErrorText(e: unknown): string {
  return codeOf(e) === 'find-limit' ? TOO_MANY_SEARCHES : OFFLINE;
}

// ---------------------------------------------------------------- Share

/** The body line under the title. */
export function shareBody(treeName: string, code: string | undefined): string {
  return code ? `Send the link to your family. Or tell them to find ${sayName(treeName)} and type the code.` : 'Send this link to your family so they can add the people they know.';
}

/** The caution line in the dock. */
export const shareCaution = (code: string | undefined) => (code ? 'Anyone with the link, or the name and code, can change this tree.' : 'Anyone with this link can see and change this tree.');

/** The WhatsApp message's extra line for a tree with a code. `site` is the address without https://. */
export const whatsAppJoinLine = (site: string, treeName: string, code: string) => `Or open ${site}, tap Join a family tree, find ${sayName(treeName)} and type the code ${code}.`;

/** The status line on Home after joining. */
export const joinedText = (treeName: string) => `You're in the ${familyLabel(treeName)} tree.`;
