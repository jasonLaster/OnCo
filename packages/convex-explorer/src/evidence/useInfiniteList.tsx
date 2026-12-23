import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface ScrollState<Page, Item> {
  key: string | null;
  extraItems: Item[];
  pendingCursor: string | null;
  tailCursor: string | null;
  tailDone: boolean;
  lastPage: Page | null;
}

function freshState<Page, Item>(key: string | null): ScrollState<Page, Item> {
  return { key, extraItems: [], pendingCursor: null, tailCursor: null, tailDone: false, lastPage: null };
}

export interface LoadMoreControls {
  canLoadMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  /** Ref for the element whose approach fetches the next batch. */
  sentinelRef: (node: HTMLDivElement | null) => void;
}

/**
 * A list that grows as the reader nears its end. The caller subscribes to the first page; later batches are read one
 * at a time through `useNextPage`, kept here, and their subscription dropped, so nothing shown is ever reloaded.
 */
export function useInfiniteList<Page, Item>({
  queryKey,
  firstPage,
  itemsOf,
  keyOf,
  nextCursor,
  useNextPage,
}: {
  /** Identifies the query; a new value starts the list over. Null while the list is not on screen keeps what it has. */
  queryKey: string | null;
  firstPage: Page | undefined;
  itemsOf: (page: Page) => readonly Item[];
  keyOf: (item: Item) => string;
  nextCursor: (page: Page) => string | null;
  /** A hook: called on every render, with null when no batch is wanted. */
  useNextPage: (cursor: string | null) => Page | undefined;
}) {
  const [state, setState] = useState(() => freshState<Page, Item>(queryKey));
  if (queryKey !== null && state.key !== queryKey) setState(freshState<Page, Item>(queryKey));
  const current = queryKey === null || state.key !== queryKey ? null : state;

  const pendingCursor = current?.pendingCursor ?? null;
  const nextPage = useNextPage(pendingCursor);

  useEffect(() => {
    if (!pendingCursor || !nextPage) return;
    setState(prev => {
      if (prev.key !== queryKey || prev.pendingCursor !== pendingCursor) return prev;
      const following = nextCursor(nextPage);
      const tailCursor = following === pendingCursor ? null : following;
      return {
        key: prev.key,
        extraItems: [...prev.extraItems, ...itemsOf(nextPage)],
        pendingCursor: null,
        tailCursor,
        tailDone: !tailCursor,
        lastPage: nextPage,
      };
    });
  }, [pendingCursor, nextPage, queryKey, itemsOf, nextCursor]);

  const extraItems = current?.extraItems;
  const items = useMemo(() => {
    if (!firstPage) return [];
    const base = itemsOf(firstPage);
    if (!extraItems?.length) return [...base];
    const seen = new Set<string>();
    return [...base, ...extraItems].filter(item => {
      const key = keyOf(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [firstPage, extraItems, itemsOf, keyOf]);

  const cursor = !firstPage ? null : current?.lastPage || current?.tailDone ? current.tailCursor : nextCursor(firstPage);
  const canLoadMore = queryKey !== null && Boolean(cursor);
  const isLoadingMore = Boolean(pendingCursor);

  const loadMore = useCallback(() => {
    if (!canLoadMore || isLoadingMore) return;
    setState(prev => (prev.key === queryKey ? { ...prev, pendingCursor: cursor } : prev));
  }, [canLoadMore, isLoadingMore, cursor, queryKey]);

  // Held as state so that a sentinel which unmounts and comes back is observed again.
  const [sentinel, sentinelRef] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!sentinel || !canLoadMore || isLoadingMore || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "360px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, canLoadMore, isLoadingMore, loadMore]);

  return {
    items,
    /** The newest page read, for the totals the server reports with it. */
    lastPage: current?.lastPage ?? firstPage,
    canLoadMore,
    isLoadingMore,
    loadMore,
    sentinelRef,
  };
}

/** The foot of an infinite list: the sentinel, then loading, a manual button, or the end. */
export function InfiniteListFooter({
  more,
  noun,
  loaded,
  done,
}: {
  more: LoadMoreControls;
  noun: string;
  /** "80 of 500 loaded", beside the manual button. */
  loaded: string;
  done: ReactNode;
}) {
  return (
    <div ref={more.sentinelRef} className="ent-scroll-footer" aria-live="polite">
      {more.isLoadingMore ? (
        <div className="ent-scroll-status" role="status">
          <Loader2 size={15} className="ent-spin" aria-hidden="true" />
          Loading more {noun}…
        </div>
      ) : more.canLoadMore ? (
        <button type="button" className="ent-load-more-btn" onClick={more.loadMore}>
          Load more {noun}
          <span className="ent-load-more-meta">{loaded}</span>
        </button>
      ) : (
        <div className="ent-scroll-done">{done}</div>
      )}
    </div>
  );
}

/**
 * Puts the reader back where they were when a list comes back on screen: the phone layout hides it behind an open
 * record, and a full-page record or another view unmounts it.
 */
export function useListScrollMemory(listLabel: string, queryKey: string | null) {
  const memory = useRef<{ key: string; top: number; y: number } | null>(null);
  const wasShown = useRef(false);
  const lastKey = useRef(queryKey);
  if (queryKey !== null) lastKey.current = queryKey;

  const shownList = useCallback(() => {
    const pane = document.querySelector<HTMLElement>(`.app-pane-list[aria-label="${listLabel}"]`);
    return pane?.querySelector(".plist") && pane.getClientRects().length > 0 ? pane : null;
  }, [listLabel]);

  useEffect(() => {
    const remember = () => {
      const pane = shownList();
      if (pane && lastKey.current !== null) {
        memory.current = { key: lastKey.current, top: pane.scrollTop, y: window.scrollY };
      }
    };
    // Capture: a pane's scroll events do not bubble to the window.
    window.addEventListener("scroll", remember, true);
    return () => window.removeEventListener("scroll", remember, true);
  }, [shownList]);

  useLayoutEffect(() => {
    const pane = shownList();
    const saved = memory.current;
    if (pane && !wasShown.current && saved && saved.key === queryKey) {
      pane.scrollTop = saved.top;
      window.scrollTo(0, saved.y);
    }
    wasShown.current = Boolean(pane);
  });
}
