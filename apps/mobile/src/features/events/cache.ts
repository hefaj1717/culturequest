import type { InfiniteData } from '@tanstack/react-query';

import type { EventDetails, EventListItem, EventPage } from './types';

export type EventPatch = Partial<Pick<EventListItem, 'isGoing' | 'goingCount'>>;

function patchItem<T extends EventListItem>(item: T, eventId: string, patch: EventPatch): T {
  return item.id === eventId ? { ...item, ...patch } : item;
}

function patchPage(page: EventPage, eventId: string, patch: EventPatch): EventPage {
  return { ...page, items: page.items.map((item) => patchItem(item, eventId, patch)) };
}

export function patchEventList(
  data: InfiniteData<EventPage> | undefined,
  eventId: string,
  patch: EventPatch,
): InfiniteData<EventPage> | undefined {
  return data && { ...data, pages: data.pages.map((page) => patchPage(page, eventId, patch)) };
}

export function patchEventMap(
  data: EventPage | undefined,
  eventId: string,
  patch: EventPatch,
): EventPage | undefined {
  return data && patchPage(data, eventId, patch);
}

export function patchEventDetails(
  data: EventDetails | undefined,
  eventId: string,
  patch: EventPatch,
): EventDetails | undefined {
  return data && patchItem(data, eventId, patch);
}

/** "Wybieram się" toggled: the new flag and the count moved by one (never below zero). */
export function goingPatch(event: Pick<EventListItem, 'goingCount'>, going: boolean): EventPatch {
  return {
    isGoing: going,
    goingCount: Math.max(0, event.goingCount + (going ? 1 : -1)),
  };
}

/** First copy of an event found in list pages or the map, to open details without waiting. */
export function findInPages(
  pages: (EventPage | undefined)[],
  eventId: string,
): EventListItem | undefined {
  for (const page of pages) {
    const found = page?.items.find((item) => item.id === eventId);
    if (found) return found;
  }
  return undefined;
}
