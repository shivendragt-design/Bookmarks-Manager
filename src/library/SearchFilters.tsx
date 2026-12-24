import { Picker } from "./Controls";
import type { SearchState } from "./Header";
import type { Bookmark } from "./data";
import { sourceOf } from "./search";

function sourceChoices(values: string[]) {
  const sorted = [...new Set(values)].sort((a, b) => a.localeCompare(b));
  return [
    { value: "*", label: "All sources", short: "Source" },
    ...sorted.map((value) => ({
      value,
      label: value,
      short: value === "Built-in artwork" ? "Artwork" : undefined,
    })),
  ];
}
export function SearchFilters({
  items,
  search,
  update,
  name,
}: {
  items: Bookmark[];
  search: SearchState;
  update: (value: SearchState) => void;
  name: (id: string) => string;
}) {
  const collections = Array.from(new Set(items.map((b) => b.collection)));
  const options = collections
    .filter((id) => name(id) !== "Unfiled")
    .map((value) => ({ value, label: name(value) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  if (collections.some((id) => name(id) === "Unfiled"))
    options.push({ value: "Unfiled", label: "Unfiled" });
  const sources = sourceChoices(items.map(sourceOf));
  if (
    search.collection &&
    !options.some((option) => option.value === search.collection)
  )
    options.push({ value: search.collection, label: "Unavailable" });
  if (
    search.source &&
    !sources.some((option) => option.value === search.source)
  )
    sources.push({
      value: search.source,
      label: search.source,
      short: undefined,
    });
  const active = search.collection || search.source || search.filter !== "All";
  return (
    <div className="search-filters" role="group" aria-label="Refine search">
      <Picker
        label="Filter by collection"
        variant="facet"
        options={[
          { value: "*", label: "All collections", short: "Collection" },
          ...options,
        ]}
        value={search.collection ?? "*"}
        change={(v) =>
          update({ ...search, collection: v === "*" ? undefined : v })
        }
      />
      <Picker
        label="Filter by source"
        variant="facet"
        options={sources}
        value={search.source ?? "*"}
        change={(v) => update({ ...search, source: v === "*" ? undefined : v })}
      />
      {active && (
        <button
          className="f-meta"
          onClick={() =>
            update({ global: true, query: search.query, filter: "All" })
          }
        >
          Reset
        </button>
      )}
    </div>
  );
}
