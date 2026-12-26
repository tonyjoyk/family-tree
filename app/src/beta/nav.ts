import { router, useNavigation, type Href } from 'expo-router';
import { useCallback } from 'react';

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

export function familyHref(key: string, id: Id | null, trail: Crumb[] = []): Href {
  const params: Record<string, string> = { key, id: id ?? NO_FAMILY };
  if (trail.length) params.trail = trailParam(trail);
  return { pathname: '/t/[key]/family/[id]', params };
}

export function personHref(key: string, id: Id, trail: Crumb[] = []): Href {
  const params: Record<string, string> = { key, id };
  if (trail.length) params.trail = trailParam(trail);
  return { pathname: '/t/[key]/person/[id]', params };
}

export interface AddContext {
  anchor?: Id;
  relation?: Relation;
  family?: Id;
}

export function addHref(key: string, ctx: AddContext = {}): Href {
  const params: Record<string, string> = { key };
  if (ctx.anchor) params.anchor = ctx.anchor;
  if (ctx.relation) params.relation = ctx.relation;
  if (ctx.family) params.family = ctx.family;
  return { pathname: '/t/[key]/add', params };
}

export const editHref = (key: string, id: Id): Href => ({ pathname: '/t/[key]/edit/[id]', params: { key, id } });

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

export const firstParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
