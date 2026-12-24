import { createContext, useContext, useSyncExternalStore } from "react";
import { groups } from "./data";
import { feedback } from "./feedback";

export const Names = createContext((id: string) => id);
export function CollectionName({ id }: { id: string }) {
  return useContext(Names)(id);
}
export type Section = "Collections" | "Wishlist";
export type Entry = {
  id: string;
  name: string;
  section: Section;
  icon: string;
  removed?: boolean;
};
export type Draft = { entry: Entry; deleting?: boolean };
const defaults: Entry[] = (["Collections", "Wishlist"] as const).flatMap(
  (section) =>
    groups[section].map((name) => ({ id: name, name, section, icon: "" })),
);
const key = "folio:collections:v1";
type State = { rows: Entry[]; folded: string[] };
const initial: State = { rows: defaults, folded: [] };
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(key, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(key, fn);
  };
}
function read() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function parse(raw: string | null): State {
  if (raw === null) return initial;
  const state = JSON.parse(raw);
  if (
    !Array.isArray(state.rows) ||
    !Array.isArray(state.folded) ||
    !state.rows.every(
      (r: Entry) =>
        typeof r.name === "string" &&
        typeof r.id === "string" &&
        (r.section === "Collections" || r.section === "Wishlist") &&
        (defaults.some((d) => d.id === r.id) || /^c-[a-f0-9-]{36}$/.test(r.id)),
    )
  )
    throw Error();
  return state;
}
export function useCollections() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  let state = initial;
  try {
    state = parse(raw);
  } catch {
    /* Keep malformed data intact. */
  }
  const { rows, folded } = state;
  const active = rows.filter((r) => !r.removed);
  const options = ["Inbox", ...active.map((r) => r.id)];
  function name(id: string) {
    const r = rows.find((r) => r.id === id);
    return r?.removed ? "Unfiled" : (r?.name ?? id);
  }
  function update(change: (s: State) => State) {
    try {
      const current = read();
      if (current !== raw) {
        feedback("Collections changed. Try again.", true);
        return false;
      }
      localStorage.setItem(key, JSON.stringify(change(parse(current))));
      window.dispatchEvent(new Event(key));
      return true;
    } catch {
      feedback("Couldn’t save collections. Check browser storage.", true);
      return false;
    }
  }
  function reorder(from: string, to: string) {
    const a = active.find((r) => r.id === from),
      b = active.find((r) => r.id === to);
    if (!a || !b || a === b || a.section !== b.section) return;
    const next = rows.filter((r) => r !== a);
    next.splice(rows.indexOf(b), 0, a);
    update((s) => ({ ...s, rows: next }));
  }
  function commit(draft: Draft, entry: Entry) {
    const old = rows.find((r) => r.id === entry.id);
    if (draft.entry.id && JSON.stringify(old) !== JSON.stringify(draft.entry))
      return "Collection changed. Reopen it to continue.";
    const reserved = [
      ...groups.Library,
      ...groups.More,
      ...Object.keys(groups),
      "Unfiled",
      ...active.filter((r) => r !== old).map((r) => r.name),
    ];
    if (
      !draft.deleting &&
      reserved.some((n) => n.toLowerCase() === entry.name.toLowerCase())
    )
      return "That name is already in use.";
    const saved = { ...entry, removed: !!draft.deleting };
    const next = old
      ? rows.map((r) => (r === old ? saved : r))
      : [...rows, saved].sort((a, b) => a.section.localeCompare(b.section));
    if (
      !update((s) => ({
        rows: next,
        folded: old ? s.folded : s.folded.filter((f) => f !== entry.section),
      }))
    )
      return "Couldn’t save changes. Try again.";
    if (draft.deleting && old) {
      const expected = read();
      feedback(
        "Collection deleted",
        false,
        false,
        () => {
          if (read() !== expected) {
            feedback("Collections changed. Undo unavailable.", true);
            return;
          }
          try {
            localStorage.setItem(key, JSON.stringify(state));
            window.dispatchEvent(new Event(key));
          } catch {
            feedback("Couldn’t restore collection.", true);
          }
        },
        "Undo",
      );
    }
    return "";
  }
  return {
    active,
    options,
    name,
    folded,
    reorder,
    commit,
    toggle: (group: string) =>
      update((s) => ({
        ...s,
        folded: folded.includes(group)
          ? folded.filter((g) => g !== group)
          : [...folded, group],
      })),
  };
}
export type Collections = ReturnType<typeof useCollections>;
