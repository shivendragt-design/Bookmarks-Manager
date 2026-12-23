import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  extractPreview,
  publicTarget,
  selectAddress,
} from "../src/server/preview.ts";
import { linkLabel } from "../src/library/link-label.ts";
const href = "https://example.org/post";
const html = (source) => ({ mime: "text/html", bytes: Buffer.from(source) });
const image = {
  mime: "image/png",
  bytes: await sharp({
    create: { width: 1200, height: 600, channels: 3, background: "#222" },
  })
    .png()
    .toBuffer(),
};
test("Only public web hostnames and vetted IPv4 answers are used", () => {
  for (const url of [
    "file:///tmp/file",
    "http://localhost",
    "https://app.local",
    "https://127.0.0.1",
    "https://[::1]",
    "https://name:pass@example.org",
    "https://example.org:8080",
  ])
    assert.throws(() => publicTarget(new URL(url)));
  for (const ip of [
    "10.0.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "192.168.0.1",
    "100.64.0.1",
    "::1",
    "168.63.129.16",
  ])
    assert.throws(() => selectAddress(["1.1.1.1", ip]));
  assert.equal(selectAddress(["1.1.1.1"]), "1.1.1.1");
});
test("Recheck redirects and bound redirect chains", async () => {
  let calls = 0;
  await assert.rejects(
    extractPreview(href, async () => {
      calls++;
      return { location: "http://localhost" };
    }),
  );
  assert.equal(calls, 1);
  await assert.rejects(
    extractPreview(href, async () => ({ location: "/same" })),
    /redirects/,
  );
});
test("Prefer Open Graph and resolve covers against the redirected page", async () => {
  const seen = [];
  const result = await extractPreview(href, async (url) => {
    seen.push(url.href);
    if (seen.length === 1) return { location: "/news/story" };
    if (seen.length === 2)
      return html(
        '<title>Alternate</title><meta property="og:title" content="Print &amp; Paper"><meta name="twitter:creator" content="@artist"><meta name="description" content="Ink   studies"><meta property="og:site_name" content="Magazine"><meta property="og:image" content="cover.png">',
      );
    return image;
  });
  assert.equal(seen[2], "https://example.org/news/cover.png");
  assert.equal(result.title, "Print & Paper");
  assert.equal(result.author, "@artist");
  assert.equal(result.site, "Magazine");
  assert.equal(result.description, "Ink studies");
  assert.equal(result.image.width, 960);
  assert.equal(result.image.height, 480);
  assert.match(result.image.src, /^data:image\/webp;base64,/);
});
test("Unsafe or broken images preserve text and ignore markup in the body", async () => {
  for (const src of ["http://localhost/image", "/bad.png"]) {
    const result = await extractPreview(href, async (url) =>
      url.href === href
        ? html(
            '<title>My page</title><meta name="twitter:image" content="' +
              src +
              '"><body><meta property="og:title" content="Bad">',
          )
        : { mime: "image/png", bytes: Buffer.from("invalid") },
    );
    assert.equal(result.title, "My page");
    assert.equal(result.image, undefined);
  }
  await assert.rejects(
    extractPreview(href, async () => html("<body>empty</body>")),
  );
});
test("Direct images work and explicit titles have priority", async () => {
  const result = await extractPreview(href, async () => image);
  assert.equal(result.image.width, 960);
  assert.equal(linkLabel(href, "My note", "Post title").label, "My note");
  assert.equal(
    linkLabel(href, "example.org", "Post title").label,
    "Post title",
  );
});
