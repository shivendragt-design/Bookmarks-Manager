// Derive labels without fetching the destination or rewriting stored bookmarks.
export function linkLabel(href: string, title: string, extracted?: string) {
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/^\/|\/$/g, "");
  const parts = path.split("/");
  const last = parts.at(-1) || "";
  let slug = last;
  try {
    slug = decodeURIComponent(last);
  } catch {
    // Preserve malformed percent escapes verbatim.
  }
  const named = title.trim() && title !== url.hostname && title !== host;
  const reel = host === "instagram.com" && parts[0] === "reel";
  const label = named
    ? title
    : extracted ||
      (reel && last
        ? "Reel · " + slug
        : slug.replace(/[-_]+/g, " ").trim() || host);
  const detail = path + url.search + url.hash;
  // Skip the subtitle when it is just a machine-readable copy of the label.
  const redundant =
    !named && !url.search && !url.hash && (reel || parts.length === 1);
  return {
    host,
    label,
    detail: redundant ? "" : detail,
    address: url.host + url.pathname + url.search + url.hash,
  };
}
