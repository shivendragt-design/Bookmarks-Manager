import { test } from "node:test";
import assert from "node:assert/strict";
import { providerPlayer } from "../src/preview-source.ts";
import { socialMedia } from "../src/server/platform.ts";
import { extractPreview } from "../src/server/preview.ts";
const html = (source) => ({ mime: "text/html", bytes: Buffer.from(source) });

test("Reels decode signed CDN links and ignore unrelated hosts", async () => {
  const url = "https://www.instagram.com/reel/test/";
  const stream = "https://cdn.cdninstagram.com/o/reel.mp4?a=1&b=2";
  const result = await extractPreview(url, async () =>
    html(JSON.stringify({ video_url: stream }).replace("&", "\\u0026")),
  );
  assert.equal(result.stream, stream);
  assert.equal(
    socialMedia(
      new URL(url),
      '{"video_url":"https://cdninstagram.com.evil.org/demo.mp4"}',
    ),
    undefined,
  );
  assert.equal(
    socialMedia(
      new URL(url),
      JSON.stringify({ video_versions: [{ url: stream }] }),
    ).stream,
    stream,
  );
});
test("Pin redirects preserve direct video and a separate lightweight hover rendition", async () => {
  const pin = "https://www.pinterest.com/pin/1234/";
  const low = "https://v1.pinimg.com/videos/mc/360p/low.mp4";
  const high = low.replace("360p", "720p");
  const result = await extractPreview("https://pin.it/abc", async (url) =>
    url.href === pin
      ? html(
          JSON.stringify({
            video_list: { V_360P: { url: low }, V_720P: { url: high } },
          }),
        )
      : { location: pin },
  );
  assert.equal(result.stream, high);
  assert.equal(result.hoverStream, low);
  assert.equal(result.resolved, pin);
});
test("Reddit native video works without a thumbnail", async () => {
  const stream = "https://v.redd.it/abc/DASH_720.mp4";
  const result = await extractPreview("https://redd.it/abc", async () => ({
    mime: "application/json",
    bytes: Buffer.from(
      JSON.stringify([
        {
          data: {
            children: [
              {
                data: {
                  thumbnail: "default",
                  media: { reddit_video: { fallback_url: stream } },
                },
              },
            ],
          },
        },
      ]),
    ),
  }));
  assert.equal(result.stream, stream);
});
test("Reddit embed selects the requested post and only local video renditions", async () => {
  const url = "https://www.reddit.com/r/test/comments/abc/";
  const result = await extractPreview(url, async (u) => {
    if (u.hostname === "embed.reddit.com")
      return html(
        '<video post-id="t3_xyz" preview="https://v.redd.it/xyz/DASH_96.mp4"></video><video post-id="t3_abc" preview="https://v.redd.it/sample/DASH_96.mp4"></video>',
      );
    if (u.href === "https://v.redd.it/sample/DASHPlaylist.mpd")
      return {
        mime: "application/dash+xml",
        bytes: Buffer.from(
          "<BaseURL>DASH_720.mp4</BaseURL><BaseURL>https://example.org/DASH_1080.mp4</BaseURL><BaseURL>DASH_audio.mp4</BaseURL>",
        ),
      };
    throw Error();
  });
  assert.equal(result.stream, "https://v.redd.it/sample/DASH_720.mp4");
  assert.equal(result.hoverStream, "https://v.redd.it/sample/DASH_96.mp4");
});
test("Player links use recognised hosts and IDs, dropping URL parameters", () => {
  for (const [url, name] of [
    ["instagram.com/reel/demo/", "Instagram"],
    ["pinterest.com/pin/123/", "Pinterest"],
    ["reddit.com/r/space/comments/abc", "Reddit"],
    ["youtu.be/abcdefghijk", "YouTube"],
    ["vimeo.com/123", "Vimeo"],
    ["www.tiktok.com/@studio/video/123", "TikTok"],
  ]) {
    const player = providerPlayer(new URL("https://" + url + "?token=private"));
    assert.equal(player.name, name);
    assert(!player.src.includes("private"));
  }
  for (const url of [
    "https://instagram.com.example.org/reel/demo",
    "https://user@vimeo.com/123",
    "https://example.org/?embed=1",
  ])
    assert.equal(providerPlayer(new URL(url)), undefined);
});
