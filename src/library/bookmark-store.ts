import type { Bookmark } from "./data";

const legacy = "links";
const prefix = "bookmarks:v1:";

export function isBookmarkKey(key: string | null) {
  return key === null || key === legacy || key.startsWith(prefix);
}

function keyFor(item: Bookmark) {
  return prefix + JSON.stringify([item.collection, item.url]);
}

export class EditConflict extends Error {}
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
function readRecords(storage: Storage) {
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
        (record.id === undefined ? keyFor(item) !== key : record.id !== key) ||
        !Number.isSafeInteger(record.savedAt) ||
        record.savedAt < (record.id === key ? 0 : 1)
      ) {
        unreadable[key] = raw;
        continue;
      }
      records.set(key, { item, savedAt: record.savedAt });
    } catch {
      unreadable[key] = raw;
    }
  }
  return { records, unreadable };
}

type Records = ReturnType<typeof readRecords>;

// Keep the storage identity of open drafts separate from their editable fields.
const sourceKeys = new WeakMap<Bookmark, string>();

function snapshot({ records, unreadable }: Records): LibrarySnapshot {
  for (const [key, { item }] of records) sourceKeys.set(item, key);
  const items = [...records.values()]
    .sort((a, b) => b.savedAt - a.savedAt)
    .map(({ item }) => item);
  return { items, unreadable };
}

export function readBookmarks(storage: Storage) {
  return snapshot(readRecords(storage));
}

function destination(state: Records, item: Bookmark) {
  const key = keyFor(item);
  if (Object.hasOwn(state.unreadable, key))
    throw new UnreadableBookmarkError("Unreadable bookmark");
  return [...state.records].find(([, entry]) => keyFor(entry.item) === key);
}

function write(
  storage: Storage,
  state: Records,
  id: string,
  item: Bookmark,
  savedAt: number,
) {
  storage.setItem(id, JSON.stringify({ ...item, savedAt, id }));
  state.records.set(id, { item, savedAt });
  return snapshot(state);
}

export function saveBookmark(storage: Storage, input: Bookmark) {
  const item = parseLink(input);
  if (!item) throw new Error("Invalid bookmark");
  const state = readRecords(storage);
  if (destination(state, item))
    return { snapshot: snapshot(state), duplicate: true };
  // A moved record retains its key. Reusing its former address needs a fresh slot.
  const key = keyFor(item);
  const id = state.records.has(key) ? prefix + crypto.randomUUID() : key;
  return {
    snapshot: write(storage, state, id, item, Date.now()),
    duplicate: false,
  };
}

export function editBookmark(
  storage: Storage,
  original: Bookmark,
  input: Bookmark,
) {
  const item = parseLink(input);
  if (!item) throw new Error("Invalid bookmark");
  const state = readRecords(storage);
  const previous = destination(state, original);
  const source = sourceKeys.get(original);
  if (
    !previous ||
    (source !== undefined && previous[0] !== source) ||
    previous[1].item.title !== original.title
  )
    throw new EditConflict(
      "This bookmark changed in another tab. Reopen it to edit the latest version.",
    );
  const [id, { savedAt }] = previous;
  const existing = destination(state, item);
  if (existing && existing[0] !== id)
    throw new EditConflict(
      "This link is already there. Choose another collection or URL.",
    );
  return write(storage, state, id, item, savedAt);
}
