import { router, type Href } from 'expo-router';
import { useCallback } from 'react';

import type { PersonId } from '@/model';
import { useFamily } from '@/store';

/**
 * The breadcrumb trail (spec 2.3, P6) lives in navigation state: every
 * family page gets the people before it as a route param,
 *   /person/annu?trail=ittoop,josekutty
 * so the trail is real history, survives a web reload, and Back (top bar or
 * system) simply pops one screen.
 *
 * - Tapping a person pushes a new family page with the trail extended.
 * - Tapping someone already in the trail cuts the trail back to them.
 * - Tapping yourself, the "My family" crumb or the My family tab goes Home.
 * - Search and Dates start a fresh trail: `openPersonFresh(id)`.
 */

export function parseTrail(param: string | string[] | undefined): PersonId[] {
  const raw = Array.isArray(param) ? param[0] : param;
  return raw ? raw.split(',').filter(Boolean) : [];
}

export function personHref(id: PersonId, trail: PersonId[] = []): Href {
  return trail.length
    ? { pathname: '/person/[id]', params: { id, trail: trail.join(',') } }
    : { pathname: '/person/[id]', params: { id } };
}

export function detailsHref(id: PersonId): Href {
  return { pathname: '/details/[id]', params: { id } };
}

export function addHref(centreId: PersonId): Href {
  return { pathname: '/add/[centreId]', params: { centreId } };
}

export function goHome() {
  if (router.canDismiss()) router.dismissAll();
  else router.navigate('/');
}

/** Open a family page with a fresh trail (from Search, Dates, Home). */
export function openPersonFresh(id: PersonId, viewerId: PersonId) {
  if (id === viewerId) return goHome();
  router.push(personHref(id));
}

/** Navigation for a family page whose trail is `trail` and whose centre is `currentId`. */
export function useTrailNavigation(currentId: PersonId, trail: PersonId[]) {
  const { viewerId } = useFamily();
  const crumbs = [...trail, currentId];

  const openPerson = useCallback(
    (id: PersonId) => {
      if (id === viewerId) return goHome();
      const index = crumbs.indexOf(id);
      if (index >= 0) {
        // Loop: cut the trail back to that person.
        const back = crumbs.length - 1 - index;
        if (back > 0 && router.canDismiss()) router.dismiss(back);
        return;
      }
      router.push(personHref(id, crumbs));
    },
    // crumbs is derived from the two inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewerId, currentId, trail.join(',')],
  );

  const openCrumb = useCallback(
    (index: number) => {
      const back = crumbs.length - 1 - index;
      if (back > 0 && router.canDismiss()) router.dismiss(back);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentId, trail.join(',')],
  );

  return { crumbs, openPerson, openCrumb, goHome };
}
