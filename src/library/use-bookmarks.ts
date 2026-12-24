import { useCallback, useEffect, useState } from "react";
import type { Bookmark } from "./data";
import {
  type LibrarySnapshot,
  isBookmarkKey,
  readBookmarks,
  saveBookmark,
  editBookmark,
} from "./bookmark-store";

export function useBookmarks() {
  const [snapshot, setSnapshot] = useState<LibrarySnapshot>({
    items: [],
    unreadable: {},
  });
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const refresh = useCallback(() => {
    try {
      setSnapshot(readBookmarks(window.localStorage));
      setUnavailable(false);
    } catch {
      // Keep the last readable view if the browser denies storage access.
      setUnavailable(true);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (isBookmarkKey(event.key)) refresh();
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", refresh);
    queueMicrotask(refresh);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", refresh);
    };
  }, [refresh]);

  function save(item: Bookmark, original?: Bookmark) {
    function commit() {
      const { snapshot, duplicate } = original
        ? {
            snapshot: editBookmark(window.localStorage, original, item),
            duplicate: false,
          }
        : saveBookmark(window.localStorage, item);
      setSnapshot(snapshot);
      setUnavailable(false);
      const existing = snapshot.items.find(
        (b) => b.url === item.url && b.collection === item.collection,
      );
      return { duplicate, existing };
    }
    return navigator.locks
      ? navigator.locks.request("bookmarks:write", commit)
      : Promise.resolve().then(commit);
  }

  return { ...snapshot, ready, unavailable, refresh, save };
}
