import { design, groups } from "./data";

export const filingOptions = [
  "Inbox",
  ...groups.Collections,
  ...groups.Wishlist,
];
const destinations = Object.values(groups)
  .flat()
  .filter((name) => name !== "Settings");

function slug(name: string) {
  return name.toLowerCase().replaceAll(" ", "-");
}

export function destination(value: string | null | undefined) {
  return destinations.find((name) => slug(name) === value) ?? design;
}

export function navigate(name: string) {
  const url = new URL(window.location.href);
  if (name === design) url.searchParams.delete("collection");
  else url.searchParams.set("collection", slug(name));
  if (url.href !== window.location.href)
    window.history.pushState(null, "", url);
}
