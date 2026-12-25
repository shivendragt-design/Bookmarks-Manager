"use client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { feedback } from "./feedback";
import { Tooltip } from "@base-ui/react/tooltip";
import { Header, type SearchState } from "./Header";
import { Filters } from "./Controls";
import { matchQuery, sourceOf } from "./search";
import { SearchFilters } from "./SearchFilters";
import { Result } from "./Media";
import { useShortcuts } from "./use-shortcuts";
import { previewPreference } from "../preview-source";
import { linkLabel } from "./link-label";
import { usePreviews } from "./use-previews";
import { useBookmarks } from "./use-bookmarks";
import { CollectionEditor } from "./CollectionEditor";
import { Names, useCollections, type Draft } from "./collections";
import Navigation from "./Navigation";
import { destination, navigate } from "./destinations";
import { EmptyState } from "./EmptyState";
import { samples, filters, Bookmark } from "./data";
import { Preview } from "./Preview";
import { Dialog, Capture } from "./Dialogs";

function Appearance({
  bulk,
  close,
  singleKeys,
  changeKeys,
}: {
  close: () => void;
  bulk: ReturnType<typeof usePreviews>["bulk"];
  singleKeys: boolean;
  changeKeys: (value: boolean) => void;
}) {
  const [includeX, setIncludeX] = useState(false);
  const count = bulk.web + (includeX ? bulk.posts : 0);
  const [density, setDensity] = useState(
    () => document.documentElement.dataset.density || "Standard",
  );
  const [theme, set] = useState(
    () => document.documentElement.dataset.theme || "system",
  );
  return (
    <Dialog title="Settings" close={close}>
      <p className="f-label">Appearance</p>
      <div className="f-line" role="group" aria-label="Appearance">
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
      <p className="f-label">Grid density</p>
      <div className="f-line" role="group" aria-label="Grid density">
        {["Compact", "Standard", "Large"].map((value) => (
          <button
            key={value}
            className="f-chip"
            aria-pressed={density === value}
            onClick={() => {
              setDensity(value);
              document.documentElement.dataset.density = value;
              try {
                localStorage.setItem("grid-density", value);
              } catch {}
            }}
          >
            {value}
          </button>
        ))}
      </div>
      {(bulk.web + bulk.posts > 0 || bulk.progress) && (
        <section className="shortcuts cover-settings">
          <h3 className="f-label">Missing covers</h3>
          {!!bulk.posts && (
            <label className="preview-option">
              <input
                type="checkbox"
                checked={includeX}
                disabled={bulk.running}
                onChange={(e) => setIncludeX(e.target.checked)}
              />
              <span>
                Include X posts ({bulk.posts})
                <span className="block f-meta">
                  Sends post IDs to FxTwitter.
                </span>
              </span>
            </label>
          )}
          {!bulk.running && count > 0 && (
            <p className="f-meta">
              The server will visit {count} saved{" "}
              {count === 1 ? "link" : "links"}. Skip this if any are private.
            </p>
          )}
          <div className="f-line">
            {(count > 0 || bulk.running) && (
              <button
                className="f-btn"
                onClick={
                  bulk.running
                    ? bulk.stop
                    : () => void bulk.refreshMissing(includeX)
                }
              >
                {bulk.running ? "Stop refresh" : "Refresh missing covers"}
              </button>
            )}
            <span role="status" className="f-meta">
              {bulk.progress}
            </span>
          </div>
        </section>
      )}
      <section className="shortcuts">
        <h3 className="f-label">Keyboard shortcuts</h3>
        <label className="preview-option key-preference">
          <input
            type="checkbox"
            checked={singleKeys}
            onChange={(e) => changeKeys(e.target.checked)}
          />
          <span>Enable single-key shortcuts</span>
        </label>
        <dl>
          {Object.entries({
            ...(singleKeys
              ? {
                  "Search this collection": "/",
                  "Add bookmark": "N",
                  "Zoom or fit image": "Z",
                  "Toggle image details": "I",
                }
              : {}),
            "Search all bookmarks": "⌘ / Ctrl + K",
            "Preview first search result": "Enter",
            "Focus first search result": "↓",
            "Toggle navigation": "⌘ / Ctrl + B",
            "Paste a link": "⌘ / Ctrl + V",
            "Preview focused bookmark": "Space",
            "Save bookmark": "⌘ / Ctrl + Enter",
            "Pan when zoomed": "Shift + arrows",
            "Previous or next": "←  →",
            Dismiss: "Esc",
          }).map(([action, key]) => (
            <div className="f-line f-between" key={key}>
              <dt>{action}</dt>
              <dd className="f-meta">
                <kbd>{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </Dialog>
  );
}
export default function Library({ initialPage }: { initialPage: string }) {
  const model = useCollections();
  const [draft, manage] = useState<Draft | null>(null);
  const dragRef = useRef<Bookmark | null>(null);
  const [requested, setPage] = useState(initialPage),
    [filter, setFilter] = useState("All"),
    [sort, setSort] = useState("Recent"),
    [list, setList] = useState(false);
  const page =
    model.options.includes(requested) ||
    ["Home", "All Bookmarks", "Favourites", "Archive", "Trash"].includes(
      requested,
    )
      ? requested
      : "All Bookmarks";
  const [search, setSearch] = useState<SearchState | null>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const [singleKeys, setSingleKeys] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [modal, show] = useState<
    | "settings"
    | { url: string; collection: string; original?: Bookmark; moving?: boolean }
    | { items: Bookmark[]; index: number }
    | null
  >(null);
  const {
    items: saved,
    ready,
    unreadable,
    unavailable,
    refresh,
    save: persist,
  } = useBookmarks();
  const { previews, fetchPreview, changeCover, bulk } = usePreviews(saved);
  useEffect(() => {
    function syncKeys() {
      try {
        setSingleKeys(localStorage.getItem("single-keys") !== "off");
      } catch {}
    }
    queueMicrotask(syncKeys);
    window.addEventListener("storage", syncKeys);
    const media = matchMedia("(max-width: 960px)");
    function resize() {
      if (!media.matches) setDrawer(false);
    }
    media.addEventListener("change", resize);
    return () => {
      media.removeEventListener("change", resize);
      window.removeEventListener("storage", syncKeys);
    };
  }, []);
  useEffect(() => {
    function restore() {
      setPage(
        destination(new URLSearchParams(location.search).get("collection")),
      );
      setSearch(null);
      setFilter("All");
      show(null);
      setDrawer(false);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function add() {
    show({
      url: "",
      collection:
        model.options.includes(page) && !search?.global ? page : "Inbox",
    });
  }
  const beforeSearch = useRef(0);
  function openSearch(global: boolean) {
    if (!search) beforeSearch.current = window.scrollY;
    setSearch((prev) => ({
      global,
      query: prev?.query ?? "",
      filter: global ? "All" : filter,
    }));
    window.scrollTo(0, 0);
    if (search)
      document.querySelector<HTMLInputElement>("header input")?.select();
  }
  const restoreSearchFocus = useRef(false);
  useLayoutEffect(() => {
    if (!search && restoreSearchFocus.current) {
      restoreSearchFocus.current = false;
      window.scrollTo(0, beforeSearch.current);
      const bar = document.querySelector<HTMLElement>(".f-bar");
      // Escape may return before IntersectionObserver has seen search open.
      const pinned =
        bar &&
        getComputedStyle(bar).position === "sticky" &&
        bar.getBoundingClientRect().top < 0;
      if (pinned) bar.setAttribute("data-pinned", "");
      const target = pinned
        ? bar.querySelector<HTMLButtonElement>(".toolbar-search")
        : searchTrigger.current;
      target?.focus({ preventScroll: true });
    }
  }, [search]);
  function closeSearch() {
    restoreSearchFocus.current = true;
    setSearch(null);
  }
  const transferFocus = useRef(false);
  useLayoutEffect(() => {
    if (!transferFocus.current) return;
    transferFocus.current = false;
    document
      .querySelector<HTMLButtonElement>(
        collapsed ? "header .sidebar-toggle" : ".rail-header .sidebar-toggle",
      )
      ?.focus({ preventScroll: true });
  }, [collapsed]);
  function toggleNav() {
    if (matchMedia("(max-width: 960px)").matches) setDrawer((value) => !value);
    else {
      transferFocus.current =
        !!document.activeElement?.matches(".sidebar-toggle");
      setCollapsed((value) => !value);
    }
  }
  useShortcuts({
    singleKeys,
    modal: !!modal || !!draft,
    drawer,
    searching: !!search,
    toggleNav,
    openSearch,
    closeSearch,
    add,
    capture: (url) => show({ url, collection: "Inbox" }),
  });
  const global = !!search?.global || ["Home", "All Bookmarks"].includes(page);
  const all = [...saved, ...samples].filter(
    (b) => global || b.collection === page,
  );
  const selected = search?.filter ?? filter;
  const matches = matchQuery(search?.query ?? "");
  const results = all.filter((b) => {
    if (selected !== "All" && b.kind !== selected) return false;
    if (search?.global) {
      if (
        search.collection &&
        search.collection !==
          (model.name(b.collection) === "Unfiled" ? "Unfiled" : b.collection)
      )
        return false;
      if (search.source && search.source !== sourceOf(b)) return false;
    }
    if (!search?.query.trim()) return true;
    const metadata = previews.get(b.url)?.data;
    return matches([
      metadata?.title,
      metadata?.description,
      metadata?.site,
      metadata?.author,
      b.title,
      b.kind,
      model.name(b.collection),
      b.size ? undefined : b.url,
      b.size ? undefined : linkLabel(b.url, b.title).label,
    ]);
  });
  if (sort === "Oldest") results.reverse();
  if (sort === "A–Z") {
    const title = (item: Bookmark) =>
      item.size
        ? item.title
        : linkLabel(item.url, item.title, previews.get(item.url)?.data?.title)
            .label;
    results.sort((a, b) => title(a).localeCompare(title(b)));
  }
  function reset() {
    setSearch(null);
    setFilter("All");
  }
  function go(name: string) {
    if (name === "Settings") {
      show("settings");
      return;
    }
    navigate(name);
    setPage(name);
    reset();
    window.scrollTo(0, 0);
  }
  function close() {
    show(null);
  }
  function edit(item: Bookmark, moving = false) {
    show({
      url: item.url,
      collection: item.collection,
      original: item,
      moving,
    });
  }
  async function save(
    item: Bookmark,
    fetchCover: boolean,
    original?: Bookmark,
  ) {
    const { duplicate, existing } = await persist(item, original);
    if (!original) {
      try {
        localStorage.setItem(
          previewPreference(new URL(item.url)),
          String(fetchCover),
        );
      } catch {}
    }
    if (
      !duplicate &&
      fetchCover &&
      original?.url !== item.url &&
      !previews.get(item.url)?.data?.image
    )
      void fetchPreview(item.url, !original);
    close();
    const message = duplicate
      ? "Already in " + model.name(item.collection)
      : !original
        ? "Saved to " + model.name(item.collection)
        : original.collection !== item.collection
          ? "Moved to " + model.name(item.collection)
          : "Bookmark updated";
    feedback(
      message,
      false,
      duplicate,
      existing ? () => edit(existing) : undefined,
    );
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
    <Names value={model.name}>
      <Tooltip.Provider delay={450} closeDelay={60}>
        <div className={collapsed ? "f-shell collapsed" : "f-shell"}>
          <button
            className="skip-bookmarks f-btn f-primary"
            onClick={() =>
              document
                .querySelector<HTMLElement>(
                  "main .result .f-tile, main .result .library-row, main .empty-state button",
                )
                ?.focus()
            }
          >
            Skip to bookmarks
          </button>
          {draft && (
            <CollectionEditor
              model={model}
              draft={draft}
              page={page}
              close={() => manage(null)}
              go={go}
            />
          )}
          <Navigation
            model={model}
            manage={(d) => {
              setDrawer(false);
              manage(d);
            }}
            dropLink={async (id) => {
              const item = dragRef.current;
              dragRef.current = null;
              if (!item || item.collection === id) return;
              try {
                const { existing } = await persist(
                  { ...item, collection: id },
                  item,
                );
                if (existing)
                  feedback(
                    "Moved to " + model.name(id),
                    false,
                    false,
                    async () => {
                      try {
                        await persist(item, existing);
                        feedback("Move undone");
                      } catch {
                        feedback("Couldn’t undo move.", true);
                      }
                    },
                    "Undo",
                  );
              } catch {
                feedback(
                  "Couldn’t move. Check for a duplicate or newer edit.",
                  true,
                );
              }
            }}
            page={page}
            go={go}
            open={drawer}
            setOpen={setDrawer}
            trigger={navTrigger}
            toggleNav={toggleNav}
            collapsed={collapsed}
          />
          <main className="f-main">
            <Header
              singleKeys={singleKeys}
              page={model.name(page)}
              count={results.length}
              previewFirst={() => show({ items: results, index: 0 })}
              search={search}
              update={setSearch}
              openSearch={openSearch}
              closeSearch={closeSearch}
              navTrigger={navTrigger}
              searchTrigger={searchTrigger}
              collapsed={collapsed}
              toggleNav={toggleNav}
              add={add}
            />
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
            {search?.global && (
              <SearchFilters
                items={all}
                search={search}
                update={setSearch}
                name={model.name}
              />
            )}
            {all.length > 0 && (
              <Filters
                find={() => {
                  if (search) {
                    window.scrollTo(0, 0);
                    document
                      .querySelector<HTMLInputElement>("header input")
                      ?.focus();
                  } else openSearch(false);
                }}
                key={page}
                options={filters.filter(
                  (f) => f === "All" || all.some((b) => b.kind === f),
                )}
                filter={selected}
                setFilter={(f) => {
                  if (f === selected) return;
                  if (search) setSearch({ ...search, filter: f });
                  else setFilter(f);
                  window.scrollTo(0, 0);
                }}
                sort={sort}
                setSort={(value) => {
                  setSort(value);
                  window.scrollTo(0, 0);
                }}
                list={list}
                setList={(value) => {
                  setList(value);
                  window.scrollTo(0, 0);
                }}
              />
            )}
            {results.length ? (
              <div className={list ? "" : "f-grid"}>
                {results.map((b, i) => (
                  <Result
                    dragRef={dragRef}
                    key={JSON.stringify([b.collection, b.url])}
                    item={b}
                    preview={previews.get(b.url)}
                    feedback={feedback}
                    edit={edit}
                    list={list}
                    global={global}
                    open={() => show({ items: results, index: i })}
                  />
                ))}
              </div>
            ) : ready && !unavailable ? (
              <EmptyState
                model={model}
                page={page}
                filtered={!!search || all.length > 0}
                add={add}
                browse={() => go("All Bookmarks")}
                expand={
                  search && !global && search.query.trim()
                    ? () => openSearch(true)
                    : undefined
                }
                clear={
                  search
                    ? () => {
                        setSearch({
                          global: search.global,
                          query: "",
                          filter: "All",
                        });
                        document
                          .querySelector<HTMLInputElement>("header input")
                          ?.focus();
                      }
                    : reset
                }
              />
            ) : null}
          </main>
          {modal &&
            typeof modal === "object" &&
            ("items" in modal ? (
              <Preview
                singleKeys={singleKeys}
                items={modal.items}
                edit={edit}
                previews={previews}
                fetchPreview={fetchPreview}
                changeCover={changeCover}
                initialIndex={modal.index}
                close={close}
              />
            ) : (
              <Capture
                model={model}
                initialUrl={modal.url}
                original={modal.original}
                moving={modal.moving}
                saved={saved}
                previews={previews}
                collection={modal.collection}
                save={save}
                close={close}
              />
            ))}
          {modal === "settings" && (
            <Appearance
              bulk={bulk}
              close={close}
              singleKeys={singleKeys}
              changeKeys={(value) => {
                setSingleKeys(value);
                try {
                  localStorage.setItem("single-keys", value ? "on" : "off");
                } catch {
                  feedback(
                    "Shortcut preference applies to this tab only.",
                    true,
                  );
                }
              }}
            />
          )}
        </div>
      </Tooltip.Provider>
    </Names>
  );
}
