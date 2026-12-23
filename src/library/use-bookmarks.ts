import { useCallback, useEffect, useState } from "react";
import type { Bookmark } from "./data";
import {
  type LibrarySnapshot,
  isBookmarkKey,
  readBookmarks,
  saveBookmark,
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

  function save(item: Bookmark) {
    const { snapshot, duplicate } = saveBookmark(window.localStorage, item);
    setSnapshot(snapshot);
    setUnavailable(false);
    return duplicate;
  }

  return { ...snapshot, ready, unavailable, refresh, save };
}
