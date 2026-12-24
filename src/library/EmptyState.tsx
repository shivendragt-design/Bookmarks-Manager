import type { Collections } from "./collections";
import { icons } from "./Navigation";
import { Folder, SearchX } from "lucide-react";

const hints: Record<string, string> = {
  Inbox: "Paste a link here to save it now and sort it later.",
  Favourites: "No favourites yet. Browse your library to revisit saved links.",
  Archive: "There are no archived bookmarks.",
  Trash: "There are no deleted bookmarks.",
  "Motion Design":
    "Collect title sequences, transitions and animation studies.",
  "Micro Animations":
    "Save small interactions like a button press or a loading state.",
  "UI References": "Keep examples of screens, components and flows.",
  Moodboards:
    "Gather colours, textures and compositions for your next project.",
  Websites: "Save sites you want to revisit for layout and interaction ideas.",
  Tools: "Keep the apps, plugins and utilities you want to try.",
  Skills: "Collect links to useful skills, guides and workflows.",
  Books: "Save a book you want to read or recommend.",
  Reading: "Build a reading list of articles, essays and newsletters.",
  "Cool Tech": "Keep track of gadgets and technology you want to explore.",
  Clothes: "Save clothing and outfit ideas for your wishlist.",
  Shoes: "Keep pairs you want to compare in one place.",
  Accessories: "Collect accessories you want to come back to.",
};

export function EmptyState({
  page,
  model,
  filtered,
  add,
  browse,
  clear,
  expand,
}: {
  page: string;
  model: Collections;
  filtered: boolean;
  add: () => void;
  browse: () => void;
  clear: () => void;
  expand?: () => void;
}) {
  const Icon = filtered ? SearchX : (icons[page] ?? Folder);
  const canFile = model.options.includes(page);
  return (
    <section className="empty-state">
      <Icon aria-hidden="true" />
      <h2 className="f-heading">
        {filtered
          ? "No matching bookmarks"
          : canFile
            ? "Nothing in " + model.name(page) + " yet"
            : page + " is empty"}
      </h2>
      <p className="f-meta">
        {filtered
          ? "Try another search or clear your filters."
          : (hints[page] ?? "Keep your visual references together.")}
      </p>
      {expand && (
        <button className="f-btn f-primary" onClick={expand}>
          Search entire library
        </button>
      )}
      <button
        className="f-btn"
        onClick={filtered ? clear : canFile ? add : browse}
      >
        {filtered
          ? "Clear filters"
          : canFile
            ? "Add to " + model.name(page)
            : "Browse all bookmarks"}
      </button>
    </section>
  );
}
