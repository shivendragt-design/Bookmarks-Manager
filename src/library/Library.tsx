"use client";
import { useState, useEffect } from "react";
import {
  LayoutGrid,
  List,
  Search,
  Plus,
  ChevronDown,
  X,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useBookmarks } from "./use-bookmarks";
import Navigation from "./Navigation";
import { samples, filters, design, Bookmark } from "./data";
import { Dialog, Media, Preview, Capture } from "./Dialogs";

function Appearance({ close }: { close: () => void }) {
  const [theme, set] = useState(
    () => document.documentElement.dataset.theme || "system",
  );
  return (
    <Dialog title="Settings" close={close}>
      <p className="f-label">Appearance</p>
      <div className="f-line">
        {["Light", "Dark", "System"].map((name, i) => {
          const Icon = [Sun, Moon, Monitor][i],
            value = name.toLowerCase();
          return (
            <button
              className="f-chip"
              key={name}
              aria-pressed={theme === value}
              onClick={() => {
                set(value);
                document.documentElement.dataset.theme = value;
                try {
                  localStorage.setItem("appearance", value);
                } catch {}
              }}
            >
              <Icon />
              {name}
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}
export default function Library() {
  const [page, setPage] = useState(design),
    [filter, setFilter] = useState("All"),
    [sort, setSort] = useState("Recent"),
    [list, setList] = useState(false);
  const [query, search] = useState<string | null>(null),
    [modal, show] = useState<
      "add" | "settings" | { items: Bookmark[]; index: number } | null
    >(null);
  const {
    items: saved,
    unreadable,
    unavailable,
    refresh,
    save: persist,
  } = useBookmarks();
  const [notice, notify] = useState("");
  useEffect(() => {
    function align() {
      const current = document.querySelector<HTMLElement>("[aria-current]");
      const rail = current?.closest("nav");
      if (rail && current) rail.scrollLeft = current.offsetLeft - 24;
    }
    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [page]);
  useEffect(() => {
    const id = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(id);
  }, [notice]);
  const all = [...saved, ...samples].filter(
    (b) => ["Home", "All Bookmarks"].includes(page) || b.collection === page,
  );
  const results = all.filter(
    (b) =>
      (filter === "All" || b.kind === filter) &&
      [b.title, b.kind, b.url]
        .join(" ")
        .toLowerCase()
        .includes(query?.trim().toLowerCase() || ""),
  );
  if (sort === "Oldest") results.reverse();
  if (sort === "A–Z") results.sort((a, b) => a.title.localeCompare(b.title));
  function reset() {
    search(null);
    setFilter("All");
  }
  function go(name: string) {
    if (name === "Settings") {
      show("settings");
      return;
    }
    setPage(name);
    reset();
    window.scrollTo(0, 0);
  }
  function close() {
    show(null);
  }
  function save(item: Bookmark) {
    const duplicate = persist(item);
    close();
    notify((duplicate ? "Already in " : "Saved to ") + item.collection);
  }
  function downloadBackup() {
    const file = new Blob([JSON.stringify(unreadable)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bookmark-recovery.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="f-shell">
      <Navigation page={page} go={go} />
      <main className="f-main">
        <header className="f-line f-between">
          <div className="f-line">
            <h1 className="f-title">{page}</h1>
            <span className="f-meta" aria-live="polite">
              {results.length} {results.length === 1 ? "bookmark" : "bookmarks"}
            </span>
          </div>
          <div className="f-line">
            <button
              className="icon"
              aria-label="Search"
              onClick={() => search(query === null ? "" : null)}
            >
              <Search />
            </button>
            <button
              className="f-btn f-primary"
              aria-label="Add bookmark"
              onClick={() => show("add")}
            >
              <Plus />
              <span className="hidden sm:inline">Add bookmark</span>
            </button>
          </div>
        </header>
        {(unavailable || Object.keys(unreadable).length > 0) && (
          <div className="f-line mt-3">
            <p className="f-meta f-error" role="alert">
              {unavailable
                ? "Can’t read browser storage. Allow site data and retry."
                : "Some bookmarks couldn’t be read. We left the stored data unchanged."}
            </p>
            {!unavailable && (
              <button className="f-btn" onClick={downloadBackup}>
                Download recovery data
              </button>
            )}
            <button className="f-btn" onClick={refresh}>
              Retry
            </button>
          </div>
        )}
        {query !== null && (
          <label className="f-line mt-3">
            Search
            <input
              autoFocus
              aria-label="Search bookmarks"
              type="search"
              className="f-field grow"
              placeholder={"Search " + page}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") search(null);
              }}
            />
            <button
              className="icon"
              aria-label="Close search"
              onClick={() => search(null)}
            >
              <X />
            </button>
          </label>
        )}
        {all.length > 0 && (
          <div className="f-bar">
            {filters
              .filter((f) => f === "All" || all.some((b) => b.kind === f))
              .map((f) => (
                <button
                  className="f-chip"
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            <div className="f-line ml-auto">
              <label className="relative">
                <select
                  className="f-chip sort"
                  aria-label="Sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {["Recent", "Oldest", "A–Z"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </label>
              <div className="views">
                {[LayoutGrid, List].map((Icon, i) => (
                  <button
                    key={i}
                    className="icon"
                    aria-label={i ? "List view" : "Grid view"}
                    aria-pressed={list === !!i}
                    onClick={() => setList(!!i)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {results.length ? (
          <div className={list ? "" : "f-grid"}>
            {results.map((b, i) => (
              <button
                key={b.collection + b.url}
                aria-label={b.title}
                className={list ? "f-row" : "f-tile"}
                onClick={() => show({ items: results, index: i })}
              >
                {list ? (
                  <>
                    <span className="f-label">{b.title}</span>
                    <span className="f-meta">
                      {b.url.startsWith("/art/") ? "Original concept" : b.url}
                    </span>
                    <span className="f-meta">{b.kind}</span>
                  </>
                ) : (
                  <>
                    <Media item={b} />
                    {b.size && <span className="f-caption">{b.title}</span>}
                  </>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid justify-items-center gap-4 py-12">
            <p className="f-meta">
              {all.length ? "No matching bookmarks" : "No bookmarks here yet"}
            </p>
            <button
              className="f-btn"
              onClick={() => (all.length ? reset() : go(design))}
            >
              {all.length ? "Clear filters" : "Browse Design Inspiration"}
            </button>
          </div>
        )}
      </main>
      {modal && typeof modal === "object" && (
        <Preview
          items={modal.items}
          index={modal.index}
          setIndex={(index) => show({ ...modal, index })}
          close={close}
        />
      )}
      {modal === "settings" && <Appearance close={close} />}
      {modal === "add" && <Capture save={save} close={close} />}
      <div className="notice" role="status">
        {notice}
      </div>
    </div>
  );
}
