import assert from "node:assert/strict";
import test from "node:test";
import {
  readBookmarks,
  saveBookmark,
  isBookmarkKey,
} from "../src/library/bookmark-store.ts";

function storage() {
  const entries = new Map();
  return {
    get length() {
      return entries.size;
    },
    key(i) {
      return [...entries.keys()][i] ?? null;
    },
    getItem(key) {
      return entries.get(key) ?? null;
    },
    setItem(key, value) {
      entries.set(key, value);
    },
  };
}
const a = {
  url: "https://example.org/a",
  collection: "Inbox",
  kind: "Web",
  title: "A",
};
const b = { ...a, url: "https://example.org/b", title: "B" };

test("overlapping writes from two tabs do not replace each other", () => {
  const shared = storage();
  // Both readers see an empty store. B commits just before A writes.
  const tabA = {
    ...shared,
    setItem(key, value) {
      saveBookmark(shared, b);
      shared.setItem(key, value);
    },
  };
  saveBookmark(tabA, a);
  assert.deepEqual(
    readBookmarks(shared)
      .items.map((i) => i.title)
      .sort(),
    ["A", "B"],
  );
  assert.equal(shared.length, 2);
});

test("legacy data stays byte-for-byte intact, in order after newer saves", () => {
  const store = storage();
  const original = JSON.stringify([a, b], null, 2);
  store.setItem("links", original);
  assert.equal(
    saveBookmark(store, { ...a, url: "https://EXAMPLE.org:443/a" }).duplicate,
    true,
  );
  const other = { ...a, collection: "Books" };
  saveBookmark(store, other);
  assert.deepEqual(readBookmarks(store).items, [other, a, b]);
  assert.equal(store.getItem("links"), original);
});

test("duplicate save keeps original title, distinct collections stay independent", () => {
  const store = storage();
  saveBookmark(store, a);
  assert.equal(saveBookmark(store, { ...a, title: "Changed" }).duplicate, true);
  assert.deepEqual(readBookmarks(store).items, [a]);
  assert.equal(
    saveBookmark(store, { ...a, collection: "Reading" }).duplicate,
    false,
  );
  assert.equal(store.length, 2);
});

test("unreadable legacy libraries survive a save and are available for recovery", () => {
  for (const raw of ["", "null", "{invalid", "{}"]) {
    const store = storage();
    store.setItem("links", raw);
    saveBookmark(store, b);
    assert.equal(store.getItem("links"), raw);
    assert.deepEqual(readBookmarks(store), {
      items: [b],
      unreadable: { links: raw },
    });
  }
});

test("invalid records never become clickable or suppress valid neighbours", () => {
  const store = storage();
  const raw = JSON.stringify([
    a,
    null,
    { ...b, url: "javascript:alert(1)" },
    b,
  ]);
  store.setItem("links", raw);
  assert.deepEqual(readBookmarks(store), {
    items: [a, b],
    unreadable: { links: raw },
  });
  assert.throws(() =>
    saveBookmark(store, { ...b, url: "file:///tmp/example" }),
  );
});

test("a damaged individual record cannot be overwritten by a retry", () => {
  const store = storage();
  saveBookmark(store, a);
  const key = store.key(0);
  store.setItem(key, "broken");
  assert.throws(() => saveBookmark(store, a), /Unreadable/);
  saveBookmark(store, b);
  assert.deepEqual(readBookmarks(store), {
    items: [b],
    unreadable: { [key]: "broken" },
  });
});

test("a failed write is retryable and never creates a phantom duplicate", () => {
  const store = storage();
  saveBookmark(store, a);
  const write = store.setItem;
  store.setItem = () => {
    throw new DOMException("full", "QuotaExceededError");
  };
  assert.throws(() => saveBookmark(store, b), { name: "QuotaExceededError" });
  assert.deepEqual(readBookmarks(store).items, [a]);
  store.setItem = write;
  assert.equal(saveBookmark(store, b).duplicate, false);
  assert.equal(readBookmarks(store).items.length, 2);
});

test("blocked reads prevent writes", () => {
  const store = storage();
  store.getItem = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  assert.throws(() => saveBookmark(store, a), { name: "SecurityError" });
  assert.equal(store.length, 0);
});

test("sync recognises fresh saves, legacy changes and clearing storage only", () => {
  const store = storage();
  saveBookmark(store, a);
  for (const key of [null, "links", store.key(0)])
    assert.equal(isBookmarkKey(key), true);
  assert.equal(isBookmarkKey("appearance"), false);
});
