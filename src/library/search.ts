// Normalize both sides without changing displayed titles or stored URLs.
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/(?<=\p{Script=Latin})\p{M}+/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchQuery(query: string) {
  const terms = Array.from(
    normalize(query).matchAll(/"([^"]*)"?|[^\s"]+/g),
    (m) => (m[1] ?? m[0]).trim(),
  ).filter(Boolean);
  return (fields: (string | undefined)[]) => {
    if (!terms.length) return true;
    const values = fields
      .filter((field): field is string => !!field)
      .map(normalize);
    return terms.every((term) => values.some((value) => value.includes(term)));
  };
}
export function sourceOf(item: { url: string; size?: number[] }) {
  return item.size
    ? "Built-in artwork"
    : new URL(item.url).hostname.replace(/^www\./, "");
}
