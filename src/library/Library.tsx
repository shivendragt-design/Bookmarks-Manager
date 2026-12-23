"use client";
import { useState, useEffect, useRef } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { Tooltip } from "@base-ui/react/tooltip";
import { Header, type SearchState } from "./Header";
import { Filters } from "./Controls";
import { Result } from "./Media";
import { useShortcuts } from "./use-shortcuts";
import { linkLabel } from "./link-label";
import { usePreviews } from "./use-previews";
import { useBookmarks } from "./use-bookmarks";
import Navigation from "./Navigation";
import { destination, filingOptions, navigate } from "./destinations";
import { EmptyState } from "./EmptyState";
import { samples, filters, Bookmark } from "./data";
import { Dialog, Preview, Capture } from "./Dialogs";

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
      <section className="shortcuts">
        <h3 className="f-label">Keyboard shortcuts</h3>
        <dl>
          {Object.entries({
            "Search this collection": "/",
            "Search all bookmarks": "⌘ / Ctrl + K",
            "Toggle navigation": "⌘ / Ctrl + B",
            "Paste a link": "⌘ / Ctrl + V",
            "Preview focused bookmark": "Space",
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
  const [page, setPage] = useState(initialPage),
    [filter, setFilter] = useState("All"),
    [sort, setSort] = useState("Recent"),
    [list, setList] = useState(false);
  const [search, setSearch] = useState<SearchState | null>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [modal, show] = useState<
    | "settings"
    | { url: string; collection: string }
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
  const { previews, fetchPreview } = usePreviews(saved);
  const [notice, notify] = useState<{ text: string; visible: boolean } | null>(
    null,
  );
  useEffect(() => {
    const media = matchMedia("(max-width: 760px)");
    function resize() {
      if (!media.matches) setDrawer(false);
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!notice?.visible) return;
    const id = setTimeout(() => notify({ ...notice, visible: false }), 3000);
    return () => clearTimeout(id);
  }, [notice]);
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
        filingOptions.includes(page) && !search?.global ? page : "Inbox",
    });
  }
  function openSearch(global: boolean) {
    setSearch((prev) => ({
      global,
      query: prev?.query ?? "",
      filter: global ? "All" : filter,
    }));
    window.scrollTo(0, 0);
    if (search)
      document.querySelector<HTMLInputElement>("header input")?.select();
  }
  function closeSearch() {
    setSearch(null);
    requestAnimationFrame(() => searchTrigger.current?.focus());
  }
  function toggleNav() {
    if (matchMedia("(max-width: 760px)").matches) setDrawer((value) => !value);
    else setCollapsed((value) => !value);
  }
  useShortcuts({
    modal: !!modal,
    drawer,
    searching: !!search,
    toggleNav,
    openSearch,
    closeSearch,
    capture: (url) => show({ url, collection: "Inbox" }),
  });
  const global = !!search?.global || ["Home", "All Bookmarks"].includes(page);
  const all = [...saved, ...samples].filter(
    (b) => global || b.collection === page,
  );
  const selected = search?.filter ?? filter;
  const terms = search?.query.trim().toLowerCase().split(/\s+/) ?? [];
  const results = all.filter((b) => {
    if (selected !== "All" && b.kind !== selected) return false;
    if (!search?.query) return true;
    const metadata = previews.get(b.url)?.data;
    const text = [
      metadata?.title,
      metadata?.description,
      metadata?.site,
      metadata?.author,
      b.title,
      b.kind,
      b.collection,
      b.size ? "" : b.url,
      b.size ? "" : linkLabel(b.url, b.title).label,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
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
  function save(item: Bookmark, fetchCover: boolean) {
    const duplicate = persist(item);
    try {
      localStorage.setItem("fetch-previews", String(fetchCover));
    } catch {}
    if (!duplicate && fetchCover && !previews.get(item.url)?.data)
      void fetchPreview(item.url);
    close();
    notify({
      visible: true,
      text: (duplicate ? "Already in " : "Saved to ") + item.collection,
    });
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
    <Tooltip.Provider delay={450} closeDelay={60}>
      <div className={collapsed ? "f-shell collapsed" : "f-shell"}>
        <Navigation
          page={page}
          go={go}
          open={drawer}
          setOpen={setDrawer}
          trigger={navTrigger}
          collapsed={collapsed}
        />
        <main className="f-main">
          <Header
            page={page}
            count={results.length}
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
          {all.length > 0 && (
            <Filters
              key={page}
              options={filters.filter(
                (f) => f === "All" || all.some((b) => b.kind === f),
              )}
              filter={selected}
              setFilter={(f) =>
                search ? setSearch({ ...search, filter: f }) : setFilter(f)
              }
              sort={sort}
              setSort={setSort}
              list={list}
              setList={setList}
            />
          )}
          {results.length ? (
            <div className={list ? "" : "f-grid"}>
              {results.map((b, i) => (
                <Result
                  key={JSON.stringify([b.collection, b.url])}
                  item={b}
                  preview={previews.get(b.url)}
                  list={list}
                  global={global}
                  open={() => show({ items: results, index: i })}
                />
              ))}
            </div>
          ) : ready && !unavailable ? (
            <EmptyState
              page={page}
              filtered={!!search || all.length > 0}
              add={add}
              browse={() => go("All Bookmarks")}
              clear={reset}
            />
          ) : null}
        </main>
        {modal &&
          typeof modal === "object" &&
          ("items" in modal ? (
            <Preview
              items={modal.items}
              previews={previews}
              fetchPreview={fetchPreview}
              initialIndex={modal.index}
              close={close}
            />
          ) : (
            <Capture
              initialUrl={modal.url}
              collection={modal.collection}
              save={save}
              close={close}
            />
          ))}
        {modal === "settings" && <Appearance close={close} />}
        <div
          className="notice"
          role="status"
          data-visible={!!notice?.visible}
          aria-hidden={!notice?.visible}
        >
          {notice && (
            <>
              <Check />
              {notice.text}
            </>
          )}
        </div>
      </div>
    </Tooltip.Provider>
  );
}
