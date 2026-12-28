import { describe, expect, it } from 'vitest';

import { ApiError } from '@/remote/api';

import {
  chosenCodeProblem,
  codeDigits,
  createErrorText,
  findErrorText,
  joinedText,
  joinErrorText,
  sayName,
  searchStep,
  shareBody,
  shareCaution,
  spokenCode,
  startedText,
  typedCodeProblem,
  whatsAppJoinLine,
} from '../manyTrees';

const refused = (status: number, code: string | null) => new ApiError(status, 'refused', code);

describe('the family code field', () => {
  it('keeps numbers only, 5 at most; pasted spaces and dashes are dropped', () => {
    expect(codeDigits('48 2-91')).toBe('48291');
    expect(codeDigits('482915')).toBe('48291');
    expect(codeDigits('ab4')).toBe('4');
  });
  it('choosing: fewer than 5, then the two easy patterns; nothing else is refused', () => {
    expect(chosenCodeProblem('')).toBe('Type all 5 numbers.');
    expect(chosenCodeProblem('4829')).toBe('Type all 5 numbers.');
    for (const c of ['11111', '12345', '54321', '34567', '76543']) expect(chosenCodeProblem(c)).toBe('Pick numbers that are harder to guess.');
    for (const c of ['48291', '19560', '89012', '11112']) expect(chosenCodeProblem(c)).toBeNull();
  });
  it('joining: only "all 5 numbers" is checked on the phone', () => {
    expect(typedCodeProblem('482')).toBe('Type all 5 numbers.');
    expect(typedCodeProblem('12345')).toBeNull();
  });
  it('screen readers hear one number at a time', () => {
    expect(spokenCode('48291')).toBe('4 8 2 9 1');
  });
});

describe('the join search', () => {
  const kokkad = { id: 'a', name: 'Kokkad' };
  const kokkadan = { id: 'b', name: 'Kokkadan House' };
  it('under 4 letters: the hint only, unless 2 or 3 letters are submitted', () => {
    expect(searchStep('Kok', false, null)).toEqual({ kind: 'hint' });
    expect(searchStep('K', true, null)).toEqual({ kind: 'hint' });
    expect(searchStep('Roy', true, null)).toEqual({ kind: 'fetch', q: 'roy' });
  });
  it('4 letters searches; the same query again uses the answer it has', () => {
    expect(searchStep('Kokk', false, null)).toEqual({ kind: 'fetch', q: 'kokk' });
    const last = { q: 'kokk', results: [kokkad, kokkadan], more: false };
    expect(searchStep('KOKK', false, last)).toEqual({ kind: 'local', results: [kokkad, kokkadan] });
  });
  it('once an answer held every match, typing more filters it here with no request', () => {
    const last = { q: 'kokk', results: [kokkad, kokkadan], more: false };
    expect(searchStep('Kokkadan', false, last)).toEqual({ kind: 'local', results: [kokkadan] });
    expect(searchStep('Kokkx', false, last)).toEqual({ kind: 'local', results: [] });
  });
  it('Back to a short name that was submitted keeps its results (no new submit needed)', () => {
    const last = { q: 'roy', results: [{ id: 'r', name: 'Roy' }], more: false };
    expect(searchStep('Roy', false, last)).toEqual({ kind: 'local', results: last.results });
  });
  it('when there were more than 5, typing more asks the server again', () => {
    const last = { q: 'kokk', results: [kokkad], more: true };
    expect(searchStep('Kokka', false, last)).toEqual({ kind: 'fetch', q: 'kokka' });
  });
  it('"The Kokkad family" searches as "kokkad"', () => {
    expect(searchStep('The Kokkad family', false, null)).toEqual({ kind: 'fetch', q: 'kokkad' });
  });
  it('"Started Oct 2026"', () => {
    expect(startedText('2026-10')).toBe('Started Oct 2026');
    expect(startedText('2026-13')).toBeNull();
    expect(startedText(undefined)).toBeNull();
  });
});

describe('what each answer says', () => {
  it('create', () => {
    expect(createErrorText(new TypeError('Failed to fetch'))).toBe("Couldn't reach Veedu. Check your connection and try again.");
    expect(createErrorText(refused(403, 'create-disabled'))).toBe('New family trees are switched off for now. Ask your family for the link.');
    expect(createErrorText(refused(403, 'tree-cap'))).toBe("Veedu can't take new family trees right now. Try again later.");
    expect(createErrorText(refused(400, 'weak-code'))).toBe('Pick numbers that are harder to guess.');
    expect(createErrorText(refused(503, 'busy'))).toBe("Couldn't reach Veedu. Check your connection and try again.");
    expect(createErrorText(refused(429, 'find-limit'))).toBe('Too many tries. Wait a few minutes and try again.');
    expect(createErrorText(refused(400, 'bad-request'))).toBe('Something went wrong. Try again.');
  });
  it('join', () => {
    expect(joinErrorText(refused(403, 'wrong-code'))).toBe("That code doesn't match. Check the numbers and try again.");
    expect(joinErrorText(refused(429, 'too-many-tries'))).toBe('Too many tries. Wait 15 minutes and try again.');
    expect(joinErrorText(refused(503, 'join-paused'))).toBe('Joining by code is paused for an hour. Ask your family for the link.');
    expect(joinErrorText(new TypeError('offline'))).toBe("Couldn't reach Veedu. Check your connection and try again.");
    expect(joinErrorText(refused(404, 'not-found'))).toBe('This family tree is no longer here. Search again.');
    expect(findErrorText(refused(429, 'find-limit'))).toBe('Too many searches. Wait a few minutes and try again.');
  });
  it('Share: with a code, and for a tree made before codes', () => {
    expect(shareBody('Kokkad', '48291')).toBe('Send the link to your family. Or tell them to find Kokkad and type the code.');
    expect(shareBody('Kokkad', undefined)).toBe('Send this link to your family so they can add the people they know.');
    expect(shareCaution('48291')).toBe('Anyone with the link, or the name and code, can change this tree.');
    expect(shareCaution(undefined)).toBe('Anyone with this link can see and change this tree.');
    expect(whatsAppJoinLine('veeduapp.vercel.app', 'Kokkad family', '48291')).toBe('Or open veeduapp.vercel.app, tap Join a family tree, find Kokkad and type the code 48291.');
  });
  it('the joined line and names in sentences', () => {
    expect(joinedText('Kokkad')).toBe("You're in the Kokkad family tree.");
    expect(sayName('Kokkad family')).toBe('Kokkad');
  });
});
