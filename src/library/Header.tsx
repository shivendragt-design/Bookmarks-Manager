import { useRef } from "react";
import { Menu, PanelLeft, Plus, Search, X } from "lucide-react";
import { Tool, Picker } from "./Controls";

export type SearchState = {
  global: boolean;
  query: string;
  filter: string;
  collection?: string;
  source?: string;
};

export function Header({
  page,
  singleKeys,
  count,
  previewFirst,
  search,
  openSearch,
  update,
  closeSearch,
  navTrigger,
  searchTrigger,
  collapsed,
  toggleNav,
  add,
}: {
  page: string;
  singleKeys: boolean;
  count: number;
  previewFirst: () => void;
  search: SearchState | null;
  openSearch: (global: boolean) => void;
  update: (state: SearchState) => void;
  closeSearch: () => void;
  navTrigger: React.RefObject<HTMLButtonElement | null>;
  searchTrigger: React.RefObject<HTMLButtonElement | null>;
  collapsed: boolean;
  toggleNav: () => void;
  add: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <header className="collection-header">
      <Tool
        label="Open navigation"
        ref={navTrigger}
        className="menu"
        onClick={toggleNav}
        aria-haspopup="dialog"
      >
        <Menu />
      </Tool>
      {collapsed && (
        <Tool
          label="Show sidebar"
          hint="Show sidebar · ⌘ B"
          className="sidebar-toggle"
          aria-expanded={!collapsed}
          onClick={toggleNav}
        >
          <PanelLeft />
        </Tool>
      )}
      <div className={search ? "sr-only" : "heading"}>
        <h1 className="f-heading">{page}</h1>
        <span className="f-meta" aria-live="polite">
          {count} {count === 1 ? "bookmark" : "bookmarks"}
        </span>
      </div>
      {search && (
        <div className="search-box" role="search">
          <Picker
            label="Search scope"
            variant="scope"
            value={search.global ? "all" : "here"}
            options={[
              { value: "here", label: page, short: "Here" },
              { value: "all", label: "Entire library", short: "All" },
            ]}
            returnTo={input}
            change={(value) =>
              update({
                query: search.query,
                global: value === "all",
                filter: "All",
              })
            }
          />
          <input
            ref={input}
            type="search"
            aria-label="Search bookmarks"
            autoFocus
            placeholder={search.global ? "Search library…" : "Search…"}
            enterKeyHint="go"
            onKeyDown={(e) => {
              if (
                !count ||
                e.nativeEvent.isComposing ||
                e.altKey ||
                e.ctrlKey ||
                e.metaKey ||
                e.shiftKey
              )
                return;
              if (e.key === "Enter") {
                e.preventDefault();
                if (!e.repeat) previewFirst();
              }
              if (e.key === "ArrowDown") {
                e.preventDefault();
                document
                  .querySelector<HTMLElement>(
                    ".result .f-tile, .result .library-row",
                  )
                  ?.focus();
              }
            }}
            value={search.query}
            onChange={(e) => update({ ...search, query: e.target.value })}
          />
          {search.query.trim() && (
            <span className="f-meta search-count" aria-hidden="true">
              {count} {count === 1 ? "result" : "results"}
            </span>
          )}
          <Tool
            label="Close search"
            hint="Close search · Esc"
            onClick={closeSearch}
          >
            <X />
          </Tool>
        </div>
      )}
      <Tool
        ref={searchTrigger}
        label="Search"
        hidden={!!search}
        hint={singleKeys ? "Search · /" : "Search"}
        aria-keyshortcuts={
          singleKeys ? "/ Meta+k Control+k" : "Meta+k Control+k"
        }
        onClick={() => openSearch(false)}
      >
        <Search />
      </Tool>
      <Tool
        className="add"
        label="Add bookmark"
        aria-keyshortcuts={singleKeys ? "n" : undefined}
        hint={singleKeys ? "Add bookmark · N" : "Add bookmark"}
        onClick={add}
      >
        <Plus />
      </Tool>
    </header>
  );
}
