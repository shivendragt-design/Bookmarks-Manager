import test from "node:test";
import assert from "node:assert/strict";
import { matchQuery, sourceOf } from "../src/library/search.ts";
test("search accepts accent variants and terms across different fields", () => {
  const fields = ["Kōro Coffee", "Design Inspiration", undefined, "Branding"];
  assert(matchQuery("  KORO    branding ")(fields));
  assert(matchQuery("ko\u0304ro")(fields));
  assert(!matchQuery("koro design missing")(fields));
});
test("quoted phrases stay within one field and tolerate unfinished input", () => {
  const fields = ["Paper Moon", "Design Studio"];
  assert(matchQuery('"paper moon" studio')(fields));
  assert(!matchQuery('"moon design"')(fields));
  assert(matchQuery('"Design Stu')(fields));
  assert(matchQuery("  ")(fields));
});
test("source options group paths without merging unrelated subdomains", () => {
  assert.equal(
    sourceOf({ url: "https://www.example.org/x?q=private" }),
    "example.org",
  );
  assert.equal(
    sourceOf({ url: "https://news.example.org/" }),
    "news.example.org",
  );
  assert.equal(
    sourceOf({ url: "/media/one.webp", size: [1, 1] }),
    "Built-in artwork",
  );
});
