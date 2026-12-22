import type { Bookmark } from "./data";

const legacy = "links";
const prefix = "bookmarks:v1:";

export function isBookmarkKey(key: string | null) {
  return key === null || key === legacy || key.startsWith(prefix);
}

function keyFor(item: Bookmark) {
  return prefix + JSON.stringify([item.collection, item.url]);
}

export class UnreadableBookmarkError extends Error {}

export function parseWebUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function parseLink(value: unknown): Bookmark | null {
  if (!value || typeof value !== "object") return null;
  const { title, collection, kind, url, size } = value as Partial<Bookmark>;
  if (
    typeof title !== "string" ||
    typeof collection !== "string" ||
    kind !== "Web" ||
    size !== undefined ||
    typeof url !== "string"
  )
    return null;
  const parsed = parseWebUrl(url);
  if (!parsed) return null;
  return { title, collection, kind, url: parsed.href };
}

export type LibrarySnapshot = {
  items: Bookmark[];
  unreadable: Record<string, string>;
};

// The original array is read-only. A malformed entry must never cause its
// neighbours to be discarded when a different bookmark is saved.
export function readBookmarks(storage: Storage): LibrarySnapshot {
  const unreadable: Record<string, string> = {};
  const records = new Map<string, { item: Bookmark; savedAt: number }>();
  const raw = storage.getItem(legacy);
  if (raw !== null) {
    try {
      const rows: unknown = JSON.parse(raw);
      if (!Array.isArray(rows)) throw new Error("Invalid library");
      for (const row of rows) {
        const item = parseLink(row);
        if (!item) unreadable[legacy] = raw;
        else records.set(keyFor(item), { item, savedAt: 0 });
      }
    } catch {
      unreadable[legacy] = raw;
    }
  }

  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const raw = storage.getItem(key);
    if (raw === null) continue;
    try {
      const record = JSON.parse(raw);
      const item = parseLink(record);
      if (
        !item ||
        keyFor(item) !== key ||
        !Number.isSafeInteger(record.savedAt) ||
        record.savedAt <= 0
      ) {
        unreadable[key] = raw;
        continue;
      }
      records.set(key, { item, savedAt: record.savedAt });
    } catch {
      unreadable[key] = raw;
    }
  }
  const items = [...records.values()]
    .sort((a, b) => b.savedAt - a.savedAt)
    .map(({ item }) => item);
  return { items, unreadable };
}

export function saveBookmark(storage: Storage, input: Bookmark) {
  const item = parseLink(input);
  if (!item) throw new Error("Invalid bookmark");
  const key = keyFor(item);
  const snapshot = readBookmarks(storage);
  if (Object.hasOwn(snapshot.unreadable, key)) {
    throw new UnreadableBookmarkError("Unreadable bookmark");
  }
  const duplicate = snapshot.items.some(
    (b) => b.url === item.url && b.collection === item.collection,
  );
  if (!duplicate) {
    storage.setItem(key, JSON.stringify({ ...item, savedAt: Date.now() }));
    snapshot.items.unshift(item);
  }
  return { snapshot, duplicate };
}
