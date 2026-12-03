import { createContext } from "react";

/** The views in a combined tab that could show Play; only the first one does. */
export type PlaybackSlots = {
  /** Adds a view at its place in the tab; returns its removal. */
  register: (id: string, order: number) => () => void;
  first: () => string | undefined;
  subscribe: (listener: () => void) => () => void;
};

export function createPlaybackSlots(): PlaybackSlots {
  const views = new Map<string, number>();
  const listeners = new Set<() => void>();
  let first: string | undefined;
  const update = () => {
    let next: string | undefined;
    views.forEach((order, id) => {
      if (next === undefined || order < views.get(next)!) next = id;
    });
    if (next === first) return;
    first = next;
    listeners.forEach((listener) => listener());
  };
  return {
    register: (id, order) => {
      views.set(id, order);
      update();
      return () => {
        views.delete(id);
        update();
      };
    },
    first: () => first,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const PlaybackSlotContext = createContext<
  { slots: PlaybackSlots; order: number } | undefined
>(undefined);
