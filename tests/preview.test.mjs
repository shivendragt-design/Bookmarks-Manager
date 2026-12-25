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

test("Public X media uses only the ID and prefers the selected photo or video poster", async () => {
  for (const host of ["x.com", "mobile.twitter.com"]) {
    const seen = [];
    const result = await extractPreview(
      "https://" + host + "/artist/status/12345/video/2?s=private",
      async (url) => {
        seen.push(url.href);
        if (seen.length === 1)
          return {
            mime: "application/json",
            bytes: Buffer.from(
              JSON.stringify({
                tweet: {
                  id: "12345",
                  author: { name: "Studio", screen_name: "studio" },
                  text: "New work",
                  media: {
                    all: [
                      {
                        type: "photo",
                        url: "https://pbs.twimg.com/media/first.jpg",
                      },
                      {
                        type: "video",
                        thumbnail_url:
                          "https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg?name=orig",
                      },
                    ],
                  },
                },
              }),
            ),
          };
        return image;
      },
    );
    assert.deepEqual(seen, [
      "https://api.fxtwitter.com/i/status/12345",
      "https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg?name=medium",
    ]);
    assert.equal(result.title, "Studio on X");
    assert.equal(result.description, "New work");
    assert.equal(result.image.width, 960);
  }
});

test("X fallback rejects provider redirects and never invokes the provider for lookalike domains", async () => {
  for (const host of ["x.com", "x.com.example.org"]) {
    const seen = [];
    const result = await extractPreview(
      "https://" + host + "/i/web/status/44",
      async (url) => {
        seen.push(url.hostname);
        if (url.hostname === "api.fxtwitter.com")
          return { location: "https://example.org/private" };
        if (url.pathname === "/cover.jpg") return image;
        return html('<meta property="og:image" content="/cover.jpg">');
      },
    );
    assert.deepEqual(
      seen,
      host === "x.com"
        ? ["api.fxtwitter.com", "fxtwitter.com", host, host]
        : [host, host],
    );
    assert.ok(result.image);
  }
});

test("YouTube thumbnails survive missing page metadata", async () => {
  for (const path of [
    "youtu.be/aqz-KE-bpKQ",
    "www.youtube.com/shorts/aqz-KE-bpKQ",
    "youtube.com/watch?v=aqz-KE-bpKQ",
  ]) {
    const result = await extractPreview("https://" + path, async (url) => {
      if (url.href === "https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg")
        return image;
      throw Error("Unavailable");
    });
    assert.ok(result.image);
  }
});

test("Try distinct safe fallback covers after broken, duplicate and private candidates", async () => {
  const seen = [];
  const result = await extractPreview(href, async (url) => {
    seen.push(url.pathname);
    if (url.href === href)
      return html(
        '<meta property="og:image" content="/bad"><meta property="og:image" content="/bad#again"><meta property="og:image" content="http://localhost/private"><meta name="twitter:image" content="/good">',
      );
    if (url.pathname === "/bad")
      return { mime: "image/png", bytes: Buffer.from("corrupt") };
    return image;
  });
  assert.deepEqual(seen, ["/post", "/bad", "/good"]);
  assert.ok(result.image);
});

test("Structured images, link tags, video posters and lazy images supply fallback covers", async () => {
  for (const markup of [
    '<script type="application/ld+json">{"@graph":[{"image":{"url":"cover.jpg"}}]}</script>',
    '<link rel="image_src" href="cover.jpg">',
    '<body><video poster="cover.jpg">',
    '<body><img src="logo.png"><img width="1" src="track"><img data-src="cover.jpg">',
  ]) {
    const seen = [];
    const result = await extractPreview(href, async (url) => {
      seen.push(url.pathname);
      return url.href === href ? html(markup) : image;
    });
    assert.deepEqual(seen, ["/post", "/cover.jpg"]);
    assert.ok(result.image);
  }
});

test("Use the public X embed card if the provider API times out", async () => {
  const result = await extractPreview(
    "https://x.com/studio/status/999?private=1",
    async (url) => {
      if (url.hostname === "api.fxtwitter.com") throw Error("timeout");
      if (url.href === "https://fxtwitter.com/i/status/999")
        return html(
          '<meta property="og:image" content="https://pbs.twimg.com/media/test.jpg">',
        );
      if (url.hostname === "pbs.twimg.com") return image;
      throw Error("unexpected URL");
    },
  );
  assert.equal(result.site, "X");
  assert.ok(result.image);
});

test("Platform metadata finds Vimeo and Reddit covers without sharing query strings", async () => {
  for (const [url, json, site] of [
    [
      "https://player.vimeo.com/video/123?token=secret",
      { thumbnail_url: "https://images.example.org/cover", title: "Film" },
      "Vimeo",
    ],
    [
      "https://reddit.com/r/design/comments/abc/hello?ref=secret",
      [
        {
          data: {
            children: [
              {
                data: {
                  preview: {
                    images: [
                      { source: { url: "https://images.example.org/cover" } },
                    ],
                  },
                },
              },
            ],
          },
        },
      ],
      "Reddit",
    ],
  ]) {
    const calls = [];
    const result = await extractPreview(url, async (u) => {
      calls.push(u.href);
      return u.hostname === "images.example.org"
        ? image
        : {
            mime: "application/json",
            bytes: Buffer.from(JSON.stringify(json)),
          };
    });
    assert.equal(result.site, site);
    assert.ok(result.image);
    assert.equal(calls.length, 2);
    assert(!calls[0].includes("secret"));
  }
});
test("Recognise public embedded Instagram, Pinterest and Substack images", async () => {
  for (const [host, key, url] of [
    ["instagram.com", "display_url", "https://cdn.example.org/frame.jpg"],
    ["www.pinterest.com", "url", "https://i.pinimg.com/originals/image.jpg"],
    [
      "studio.substack.com",
      "cover_image",
      "https://cdn.example.org/story.webp",
    ],
  ]) {
    const result = await extractPreview(
      "https://" + host + "/item",
      async (u) =>
        u.href === url
          ? image
          : html(
              '<script type="application/json">' +
                JSON.stringify({ [key]: url }) +
                "</script>",
            ),
    );
    assert.ok(result.image);
  }
});
test("Capture only after fallbacks fail and retain text if the renderer is unavailable", async () => {
  const page = html(
    "<title>Studio</title><body>Illustration and design by the workshop.</body>",
  );
  const captured = await extractPreview(
    href,
    async () => page,
    async (bytes) => {
      assert.deepEqual(bytes, page.bytes);
      return image.bytes;
    },
  );
  assert.equal(captured.snapshot, true);
  assert.equal(captured.image.width, 960);
  const text = await extractPreview(
    href,
    async () => page,
    async () => {
      throw Error("no browser");
    },
  );
  assert.equal(text.title, "Studio");
});
test("Clips use the checked loader for direct and embedded files, including redirects", async () => {
  const video = { mime: "video/webm", bytes: Buffer.from("sample") };
  const direct = await extractPreview(href, async () => video);
  assert.match(direct.clip, /^data:video\/webm;base64,/);
  const htmlPage = html(
    '<video poster="/cover.png" src="/sample.webm"></video>',
  );
  for (const blocked of [false, true]) {
    const result = await extractPreview(href, async (u) => {
      if (u.href === href) return htmlPage;
      if (u.pathname === "/cover.png") return image;
      if (u.pathname === "/sample.webm")
        return blocked ? { location: "http://localhost/video" } : video;
      throw Error("unexpected URL");
    });
    assert.ok(result.image);
    assert.equal(result.clip, blocked ? undefined : direct.clip);
  }
});

test("X preserves high quality MP4 and a lighter hover stream without downloading either into metadata", async () => {
  const high = "https://video.twimg.com/vid/large.mp4?tag=4";
  const low = "https://video.twimg.com/vid/small.mp4";
  const poster = "https://pbs.twimg.com/media/poster.jpg";
  const media = {
    type: "video",
    thumbnail_url: poster,
    variants: [
      { url: low, bitrate: 300 },
      { url: "https://evil.example.org/not.mp4", bitrate: 3000 },
      { url: high, bitrate: 2000 },
      { url: "https://video.twimg.com/list.m3u8" },
    ],
  };
  const seen = [];
  const result = await extractPreview(
    "https://x.com/studio/status/100/video/2",
    async (u) => {
      seen.push(u.hostname);
      if (u.hostname === "api.fxtwitter.com")
        return {
          mime: "application/json",
          bytes: Buffer.from(
            JSON.stringify({
              tweet: {
                id: "100",
                media: { all: [{ type: "photo", url: poster }, media] },
              },
            }),
          ),
        };
      return image;
    },
  );
  assert.deepEqual(seen, ["api.fxtwitter.com", "pbs.twimg.com"]);
  assert.equal(result.stream, high);
  assert.equal(result.hoverStream, low);
  assert.ok(result.image);
});
test("X fallback cards and GIF posts keep playable video URLs", async () => {
  const stream = "https://video.twimg.com/vid/loop.mp4";
  for (const fallback of [false, true]) {
    const result = await extractPreview(
      "https://twitter.com/studio/status/101",
      async (u) => {
        if (u.hostname === "api.fxtwitter.com") {
          if (fallback) throw Error();
          return {
            mime: "application/json",
            bytes: Buffer.from(
              JSON.stringify({
                tweet: {
                  id: "101",
                  media: { videos: [{ type: "gif", url: stream }] },
                },
              }),
            ),
          };
        }
        return html(
          '<meta property="twitter:player:stream" content="' + stream + '">',
        );
      },
    );
    assert.equal(result.stream, stream);
  }
});
test("Animated GIF and WebP retain their original frames beside the static poster", async () => {
  for (const format of ["gif", "webp"]) {
    const bytes = await sharp(
      Buffer.concat([Buffer.alloc(30000, 12), Buffer.alloc(30000, 124)]),
      { raw: { width: 100, height: 200, channels: 3, pageHeight: 100 } },
    )
      .toFormat(format, { delay: [140, 140], loop: 0 })
      .toBuffer();
    const result = await extractPreview(href, async () => ({
      mime: "image/" + format,
      bytes,
    }));
    assert.equal(
      result.image.animation,
      "data:image/" + format + ";base64," + bytes.toString("base64"),
    );
    assert.match(result.image.src, /^data:image\/webp/);
  }
});
test("Stream large direct and embedded media without embedding the video in preview JSON", async () => {
  const asset = { mime: "video/mp4", bytes: Buffer.alloc(0) };
  assert.equal((await extractPreview(href, async () => asset)).stream, href);
  const result = await extractPreview(href, async (url) =>
    url.href === href ? html('<video src="/media"></video>') : asset,
  );
  assert.equal(result.stream, "https://example.org/media");
});
