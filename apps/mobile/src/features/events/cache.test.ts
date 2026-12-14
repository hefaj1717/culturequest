import type { InfiniteData } from '@tanstack/react-query';

import { toEventDetails, toEventListItem } from './api';
import { findInPages, goingPatch, patchEventDetails, patchEventList, patchEventMap } from './cache';
import { buildMockEventRows } from './mock';
import type { EventPage } from './types';

const rows = buildMockEventRows(new Date(2026, 11, 8, 18));
const items = rows.map(toEventListItem);
const [first, second] = items;
const [firstRow] = rows;
if (!first || !second || !firstRow) throw new Error('mock rows are empty');

const pages: InfiniteData<EventPage> = {
  pages: [
    { items: [first], nextCursor: { startsAt: first.startsAt, id: first.id } },
    { items: [second], nextCursor: null },
  ],
  pageParams: [null, { startsAt: first.startsAt, id: first.id }],
};

describe('event cache patches', () => {
  it('counts "Wybieram się" up and down, never below zero', () => {
    expect(goingPatch({ goingCount: 3 }, true)).toEqual({ isGoing: true, goingCount: 4 });
    expect(goingPatch({ goingCount: 0 }, false)).toEqual({ isGoing: false, goingCount: 0 });
  });

  it('patches only the matching event on every page', () => {
    const patched = patchEventList(pages, second.id, { isGoing: true, goingCount: 99 });
    expect(patched?.pages[0]?.items[0]).toBe(first);
    expect(patched?.pages[1]?.items[0]).toMatchObject({
      id: second.id,
      isGoing: true,
      goingCount: 99,
    });
    expect(patched?.pageParams).toBe(pages.pageParams);
  });

  it('patches the map page and details, and leaves empty caches alone', () => {
    const map = patchEventMap({ items, nextCursor: null }, first.id, { isGoing: true });
    expect(map?.items[0]?.isGoing).toBe(true);
    const details = toEventDetails({ ...firstRow, has_checked_in: false });
    expect(patchEventDetails(details, first.id, { goingCount: 1 })?.goingCount).toBe(1);
    expect(patchEventList(undefined, first.id, { isGoing: true })).toBeUndefined();
  });

  it('finds an event in cached pages for an instant details screen', () => {
    expect(findInPages([undefined, ...pages.pages], second.id)).toBe(second);
    expect(findInPages(pages.pages, 'missing')).toBeUndefined();
  });
});
