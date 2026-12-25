import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { issueTicket, playback } from "../src/server/playback.ts";

function request(headers = {}) {
  const path = issueTicket(
    "https://video.twimg.com/media/demo.mp4?test=private",
  );
  assert(!path.includes("private"));
  return new Request("http://localhost" + path, {
    headers: {
      "sec-fetch-site": "same-origin",
      "sec-fetch-dest": "video",
      range: "bytes=2-5",
      ...headers,
    },
  });
}
function response(statusCode, headers) {
  return Object.assign(Readable.from([Buffer.from("demo")]), {
    statusCode,
    headers,
  });
}
test("Video proxy forwards seeking ranges and only passes through media headers", async () => {
  const result = await playback(
    request(),
    async (url, signal, accept, range) => {
      assert.equal(range, "bytes=2-5");
      return response(206, {
        "content-type": "video/mp4",
        "content-length": "4",
        "content-range": "bytes 2-5/100",
        "set-cookie": "bad",
      });
    },
  );
  assert.equal(result.status, 206);
  assert.equal(result.headers.get("content-range"), "bytes 2-5/100");
  assert.equal(result.headers.get("set-cookie"), null);
  assert.equal(await result.text(), "demo");
});
test("Video proxy rejects invalid targets, redirects, requests and response types", async () => {
  assert.throws(() => issueTicket("http://localhost/test"));
  assert.equal(
    (await playback(request({ "sec-fetch-site": "cross-site" }))).status,
    403,
  );
  assert.equal(
    (await playback(request({ "sec-fetch-dest": "document" }))).status,
    403,
  );
  assert.equal(
    (await playback(request({ range: "bytes=0-1,3-5" }))).status,
    416,
  );
  let calls = 0;
  const blocked = await playback(request(), async () => {
    calls++;
    return response(302, { location: "http://127.0.0.1/private" });
  });
  assert.equal(calls, 1);
  assert.equal(blocked.status, 502);
  const rejected = await playback(request(), async () =>
    response(200, { "content-type": "text/html", "content-length": "4" }),
  );
  assert.equal(rejected.status, 502);
});
