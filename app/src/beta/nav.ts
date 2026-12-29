import { router, useNavigation, type Href } from 'expo-router';
import { useCallback } from 'react';

import type { JoinRole } from './model/familyPage';
import type { TreeIndex } from './model/graph';
import { nobodyToFind } from './model/suggest';
import type { Id, Relation } from './model/types';

/**
 * Routes and the trail.
 *
 * The trail ("Families › Kokkad family › Joy › Appu") lives in the URL as
 * `?trail=f:<familyId>,p:<personId>`, so it survives a reload and a shared
 * deep link, and Back simply pops one screen.
 * - Opening someone pushes their page with the trail extended.
 * - Opening someone already in the trail cuts the trail back to them.
 * - From Search or Dates the trail starts fresh.
 */

export type Crumb = { kind: 'f' | 'p'; id: Id };

export function parseTrail(param: string | string[] | undefined): Crumb[] {
  const raw = Array.isArray(param) ? param[0] : param;
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => {
      const [kind, ...rest] = s.split(':');
      return { kind: kind as 'f' | 'p', id: rest.join(':') };
    })
    .filter((c) => (c.kind === 'f' || c.kind === 'p') && !!c.id);
}

export const trailParam = (trail: Crumb[]) => trail.map((c) => `${c.kind}:${c.id}`).join(',');

export const NO_FAMILY = 'none';

export const treeHref = (key: string): Href => `/t/${key}`;
export const shareHref = (key: string, isNew = false): Href => ({ pathname: '/t/[key]/share', params: isNew ? { key, new: '1' } : { key } });
export const searchHref = (key: string): Href => ({ pathname: '/t/[key]/search', params: { key } });
export const datesHref = (key: string): Href => ({ pathname: '/t/[key]/dates', params: { key } });

export function familyHref(key: string, id: Id | null, trail: Crumb[] = [], claim?: string): Href {
  const params: Record<string, string> = { key, id: id ?? NO_FAMILY };
  if (trail.length) params.trail = trailParam(trail);
  if (claim) params.claim = claim;
  return { pathname: '/t/[key]/family/[id]', params };
}

/** "Related families": the families that are not one of hers (Home, "Your families" first). */
export const relatedHref = (key: string): Href => ({ pathname: '/t/[key]/related', params: { key } });

/**
 * "Which one is you?" (your-families step 1, 5.2). `entry`: asked on opening the tree, with no page
 * of hers before it, so Back is the same as "Not now".
 */
export const whoHref = (key: string, entry = false): Href => ({ pathname: '/t/[key]/who', params: entry ? { key, entry: '1' } : { key } });

/**
 * After "Which one is you?": her family page (or the tree's home family page) over Home, so Back
 * from it reaches Home. Home is below: back to it, then the family page on top. Opened by a link
 * with no Home below: the family page takes this screen's place. No family at all: Home.
 */
export function landOnFamily(navigation: { getState?: () => unknown }, key: string, familyId: Id | null, claim?: string) {
  const state = navigation.getState?.() as { routes?: NavRoute[]; index?: number } | undefined;
  const routes = state?.routes ?? [];
  const top = state?.index ?? routes.length - 1;
  const home = routes.findIndex((r) => r?.name === 'index');
  const href = familyId ? familyHref(key, familyId, [], claim) : treeHref(key);
  if (home < 0) return router.replace(href);
  if (!familyId) return router.dismiss(top - home);
  if (top - home === 1) return router.replace(href);
  router.dismiss(top - home);
  router.push(href);
}

export function personHref(key: string, id: Id, trail: Crumb[] = [], claim?: string): Href {
  const params: Record<string, string> = { key, id };
  if (trail.length) params.trail = trailParam(trail);
  if (claim) params.claim = claim;
  return { pathname: '/t/[key]/person/[id]', params };
}

/** Where the married-in questions (S4b, S4c) were opened from, so they can return there. */
export type JoinFrom = 'add' | 'family' | 'person';

export interface AddContext {
  anchor?: Id;
  /** 'child', 'parent' and 'sibling' leave Man or Woman to the form ("Add her son or daughter"). */
  relation?: Relation | 'child' | 'parent' | 'sibling';
  family?: Id;
  /** Married-in flow: adding `anchor`'s relative links her to this family (clears joinedFamilyId). */
  link?: Id;
  from?: JoinFrom;
  /** A name typed on the find screen, carried into the form. */
  name?: string;
  /** Opened from the find screen ("Add a new person"): the form says what the person will be. */
  viaFind?: boolean;
  /** The navigation key of the page the flow started on: a link made in the form shows its Undo line there. */
  origin?: string;
  /** "Add yourself" from "Which one is you?" (your-families step 1, 5.4): Save makes her "you". */
  self?: boolean;
}

export function addHref(key: string, ctx: AddContext = {}): Href {
  const params: Record<string, string> = { key };
  if (ctx.anchor) params.anchor = ctx.anchor;
  if (ctx.relation) params.relation = ctx.relation;
  if (ctx.family) params.family = ctx.family;
  if (ctx.link) params.link = ctx.link;
  if (ctx.from) params.from = ctx.from;
  if (ctx.name) params.name = ctx.name;
  if (ctx.viaFind) params.via = 'find';
  if (ctx.origin) params.origin = ctx.origin;
  if (ctx.self) params.self = '1';
  return { pathname: '/t/[key]/add', params };
}

/**
 * The find screen (search first): "Joy's brother or sister". `origin` is the navigation key of the
 * page it was opened from, so the result line with Undo shows there when the flow returns.
 */
export function findHref(key: string, anchor: Id, relation: NonNullable<AddContext['relation']>, origin?: string): Href {
  const params: Record<string, string> = { key, anchor, relation };
  if (origin) params.origin = origin;
  return { pathname: '/t/[key]/find', params };
}

/**
 * Where an add row goes: the find screen, or straight to the form when nobody else is in the tree
 * to find (search-first plan, "Nobody to suggest, and the empty tree").
 */
export function addRelativeHref(key: string, index: TreeIndex, anchor: Id, relation: NonNullable<AddContext['relation']>, origin?: string): Href {
  return nobodyToFind(index, anchor) ? addHref(key, { anchor, relation, origin }) : findHref(key, anchor, relation, origin);
}

/** S4b "How is Mini part of the Kokkad family?" */
export const howHref = (key: string, id: Id, family: Id, from: JoinFrom): Href => ({ pathname: '/t/[key]/how/[id]', params: { key, id, family, from } });

/** S4c "Who is Mini's husband?" */
export const chooseHref = (key: string, id: Id, family: Id, role: JoinRole, from: JoinFrom): Href => ({
  pathname: '/t/[key]/choose/[id]',
  params: { key, id, family, role, from },
});

/** The Edit form (or "Add the name"); `origin`: the page it was opened from, where a link made in it shows its Undo line. */
export const editHref = (key: string, id: Id, origin?: string): Href => ({ pathname: '/t/[key]/edit/[id]', params: origin ? { key, id, origin } : { key, id } });
/** The Edit form opened at one field from the person page (RULES.md 8.12): the name, the other name, the age, the Ormma day. */
export type EditField = 'name' | 'other' | 'birth' | 'ormma';
export const editFieldHref = (key: string, id: Id, field: EditField): Href => ({ pathname: '/t/[key]/edit/[id]', params: { key, id, field } });

/**
 * The pick screen of "Same person as…" (merge-person frame 3): the find screen, for `id`'s other copy.
 * `keepPicked`: opened from the Remove sheet, where `id` is the copy and the one picked is kept.
 */
export function sameHref(key: string, id: Id, keepPicked = false): Href {
  return { pathname: '/t/[key]/find', params: keepPicked ? { key, anchor: id, relation: 'same', keep: 'picked' } : { key, anchor: id, relation: 'same' } };
}

/**
 * After two copies are made one: land on the kept person's page (merge-person, README rule 4). Pops
 * every screen above it that is about `gone` (the copy, removed), then back to the kept page when it
 * is right below, else opens it. Returns the navigation key of the page when it was already there,
 * else a claim the opened page takes the Undo line with (`claim` param, RemoteTreeStore.claimUndo).
 */
export function landOnKept(navigation: { getState?: () => unknown; reset?: (state: never) => void }, key: string, keepId: Id, gone: Id | null): { page: string } | { claim: string } {
  const state = navigation.getState?.() as ({ routes?: (NavRoute & { key?: string })[]; index?: number } & Record<string, unknown>) | undefined;
  const routes = state?.routes ?? [];
  const top = state?.index ?? routes.length - 1;
  const about = (r: NavRoute | undefined, id: Id) => {
    const name = r?.name ?? '';
    const p = r?.params ?? {};
    return /^(person|edit|how|choose)\//.test(name) ? String(p.id) === id : (name === 'add' || name === 'find') && String(p.anchor) === id;
  };
  let below = top - 1;
  // The pick screen and the Edit form of the kept one (or of the copy), and the copy's page, go.
  while (below >= 0 && ((gone && about(routes[below], gone)) || (routes[below]?.name ?? '').startsWith('edit/') || (routes[below]?.name ?? '') === 'find')) below--;
  const r = routes[below];
  if (r && (r.name ?? '').startsWith('person/') && String(r.params?.id) === keepId && r.key) {
    router.dismiss(top - below);
    return { page: r.key };
  }
  const claim = `claim-${Date.now()}`;
  if (below >= 0) {
    if (below < top) router.dismiss(top - below);
    router.push(personHref(key, keepId, [], claim));
  } else if (state && navigation.reset) {
    // Nothing below (the copy's page was opened by a link): the stack becomes the kept page alone, so
    // Back never reaches the removed copy (as "Remove … from the tree" does; this Expo Router takes
    // only a complete state for a reset).
    navigation.reset({ ...state, stale: false, index: 0, routes: [{ name: 'person/[id]', params: { key, id: keepId, claim } }] } as never);
  } else router.replace(personHref(key, keepId, [], claim));
  return { claim };
}

export const crumbHref = (key: string, trail: Crumb[], index: number): Href => {
  const c = trail[index];
  const before = trail.slice(0, index);
  return c.kind === 'f' ? familyHref(key, c.id === NO_FAMILY ? null : c.id, before) : personHref(key, c.id, before);
};

/** Families tab and crumb: always back to S1, however deep. */
export function goFamilies(key: string) {
  router.dismissTo(treeHref(key));
}

/** Back one step: the screen below, or the page before in the trail after a reload. */
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

interface NavRoute {
  name?: string;
  params?: Record<string, unknown>;
}

/** Navigation for a page with a trail; `current` is this page's crumb. */
export function useTrail(key: string, trail: Crumb[], current: Crumb) {
  const navigation = useNavigation();
  const crumbs = [...trail, current];

  /** Pop `back` screens when the stack really holds that page, else open it in place. */
  const cutTo = useCallback(
    (index: number) => {
      const back = crumbs.length - 1 - index;
      if (back <= 0) return;
      const target = crumbs[index];
      const state = navigation.getState?.() as { routes?: NavRoute[] } | undefined;
      const routes = state?.routes ?? [];
      const r = routes[routes.length - 1 - back];
      const kindOk = r?.name ? r.name.startsWith(target.kind === 'f' ? 'family' : 'person') : false;
      if (r && kindOk && String(r.params?.id) === target.id) router.dismiss(back);
      else router.replace(crumbHref(key, crumbs, index));
    },
    // crumbs come from the two inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, trailParam(crumbs), navigation],
  );

  const openPerson = useCallback(
    (id: Id) => {
      const i = crumbs.findIndex((c) => c.kind === 'p' && c.id === id);
      if (i >= 0) return cutTo(i);
      router.push(personHref(key, id, crumbs));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, trailParam(crumbs), cutTo],
  );

  const openFamily = useCallback(
    (id: Id | null) => {
      const fid = id ?? NO_FAMILY;
      const i = crumbs.findIndex((c) => c.kind === 'f' && c.id === fid);
      if (i >= 0) return cutTo(i);
      router.push(familyHref(key, id, crumbs));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, trailParam(crumbs), cutTo],
  );

  return { crumbs, openPerson, openFamily, openCrumb: cutTo };
}

/**
 * Back to the nearest page below in the stack that shows `target` (a family or a person), however
 * many screens up; after a reload, when it is not there, open it in place.
 */
export function useReturnTo() {
  const navigation = useNavigation();
  return useCallback(
    (target: Crumb, fallback: Href) => {
      const state = navigation.getState?.() as { routes?: NavRoute[]; index?: number } | undefined;
      const routes = state?.routes ?? [];
      const top = state?.index ?? routes.length - 1;
      for (let i = top - 1; i >= 0; i--) {
        const r = routes[i];
        if (r?.name?.startsWith(target.kind === 'f' ? 'family' : 'person') && String(r.params?.id) === target.id) {
          router.dismiss(top - i);
          return;
        }
      }
      router.replace(fallback);
    },
    [navigation],
  );
}

export const firstParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
