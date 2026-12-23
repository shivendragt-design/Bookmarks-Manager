import { test } from "node:test";
import assert from "node:assert/strict";
import { linkLabel } from "../src/library/link-label.ts";

test("two untitled reels from the same source have distinct names", () => {
  const labels = ["A79x", "A79y"].map((id) =>
    linkLabel(
      "https://www.instagram.com/reel/" + id + "/",
      "www.instagram.com",
    ),
  );
  assert.deepEqual(
    labels.map((x) => x.label),
    ["Reel · A79x", "Reel · A79y"],
  );
  assert.equal(labels[0].host, "instagram.com");
});
test("authored titles survive and path labels tolerate malformed escapes", () => {
  assert.equal(
    linkLabel("https://example.org/my-story", "My title").label,
    "My title",
  );
  assert.equal(
    linkLabel("https://example.org/my-story", "example.org").label,
    "my story",
  );
  assert.equal(linkLabel("https://example.org/%E6%97%A5", "").label, "日");
  assert.equal(linkLabel("https://example.org/50%", "").label, "50%");
});
test("source text keeps query details without showing URL credentials", () => {
  const info = linkLabel(
    "https://guest@example.org/watch?v=123#clip",
    "example.org",
  );
  assert.equal(info.detail, "watch?v=123#clip");
  assert.equal(info.address, "example.org/watch?v=123#clip");
});
