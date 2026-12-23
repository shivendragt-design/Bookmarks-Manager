import { Menu, PanelLeft, Plus, Search, X } from "lucide-react";
import { Tool } from "./Controls";

export type SearchState = { global: boolean; query: string; filter: string };

export function Header({
  page,
  count,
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
  count: number;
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
      <Tool
        label={collapsed ? "Show sidebar" : "Hide sidebar"}
        hint={collapsed ? "Show sidebar · ⌘ B" : "Hide sidebar · ⌘ B"}
        className="sidebar-toggle"
        aria-expanded={!collapsed}
        onClick={toggleNav}
      >
        <PanelLeft />
      </Tool>
      <div className={search ? "sr-only" : "heading"}>
        <h1 className="f-title">{page}</h1>
        <span className="f-meta" aria-live="polite">
          {count} {count === 1 ? "bookmark" : "bookmarks"}
        </span>
      </div>
      {search && (
        <div className="search-box" role="search">
          <label className="search-scope">
            <span>{search.global ? "All" : "Here"}</span>
            <select
              aria-label="Search scope"
              value={search.global ? "all" : "here"}
              onChange={(e) => {
                update({
                  ...search,
                  global: e.target.value === "all",
                  filter: "All",
                });
                e.currentTarget
                  .closest("header")
                  ?.querySelector("input")
                  ?.focus();
              }}
            >
              <option value="here">{page}</option>
              <option value="all">Entire library</option>
            </select>
          </label>
          <input
            type="search"
            aria-label="Search bookmarks"
            autoFocus
            placeholder="Search…"
            value={search.query}
            onChange={(e) => update({ ...search, query: e.target.value })}
          />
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
        hint="Search · /"
        aria-keyshortcuts="/ Meta+k Control+k"
        onClick={() => openSearch(false)}
      >
        <Search />
      </Tool>
      <button
        className="f-btn f-primary add"
        aria-label="Add bookmark"
        onClick={add}
      >
        <Plus />
        <span>Add bookmark</span>
      </button>
    </header>
  );
}
