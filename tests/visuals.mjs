import { snapshot } from "../src/server/snapshot.ts";
import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";

export async function checkVisuals(browser, base) {
  const png = await snapshot(
    Buffer.from(
      '<body style="margin:54px;background:#ecede4;color:#142b2c;font:32px Arial"><b>FORM STUDIES</b> &nbsp; / &nbsp; 04 <div style="position:absolute;top:135px;left:530px;width:610px;height:610px;background:#f95729;border-radius:50%"></div><div style="position:absolute;top:135px;width:610px;height:610px;background:#173e39;border-radius:0 50% 50% 0;mix-blend-mode:multiply"></div><div style="position:absolute;bottom:70px;left:72px;color:white">Studio Archive &nbsp; 2026</div><script>document.body.innerHTML=""</script></body>',
    ),
  );
  assert.equal((await sharp(png).metadata()).width, 1200);
  const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  p.setDefaultTimeout(8500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(new URL("/?collection=books", base).href);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const save = async (url, title, auto = false) => {
    await btn("Add bookmark").click();
    await p.getByLabel("URL", { exact: true }).fill(url);
    await p.getByLabel("Title (optional)").fill(title);
    await p.getByRole("checkbox").setChecked(auto);
    await btn("Save").click();
    await linkButton(p, new RegExp(title)).waitFor();
  };
  const clip = await p.evaluate(async () => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const stream = canvas.captureStream(20);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise((resolve) => {
      recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
      };
    });
    recorder.start();
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = "hsl(" + i * 25 + " 50% 50%)";
      ctx.fillRect(0, 0, 300, 150);
      await new Promise((r) => setTimeout(r, 55));
    }
    recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
    return done;
  });
  const calls = [];
  const gate = Promise.withResolvers();
  const batch = Promise.withResolvers();
  await p.route("**/api/preview", async (route) => {
    const { url } = route.request().postDataJSON();
    calls.push(url);
    if (url.includes("/batch")) await batch.promise;
    if (url.endsWith("clip") && calls.length === 1)
      return route.fulfill({ status: 503 });
    if (url.endsWith("race")) await gate.promise;
    return route.fulfill({ json: { clip } });
  });
  await save("https://example.org/clip", "Loop", true);
  const tile = linkButton(p, /Loop/);
  await tile.locator("img").waitFor({ timeout: 11000 });
  assert.equal(calls.length, 2);
  await tile.hover();
  await tile.locator("video[data-playing]").waitFor();
  assert(await tile.locator("video").evaluate((v) => v.muted && !v.paused));
  await p.emulateMedia({ reducedMotion: "reduce" });
  await tile.locator("video[data-playing]").waitFor({ state: "detached" });
  await tile.click();
  const player = p.locator("dialog video");
  await player.waitFor();
  await p.waitForFunction(
    () => document.querySelector("dialog video")?.readyState >= 2,
  );
  assert(await player.evaluate((v) => v.controls && v.muted && v.paused));
  await player.evaluate((v) => v.play());
  await player.focus();
  await p.keyboard.press("ArrowRight");
  await player.waitFor();
  const file = p.locator("dialog input[type=file]");
  const upload = () =>
    file.setInputFiles({
      name: "study.png",
      mimeType: "image/png",
      buffer: png,
    });
  await file.setInputFiles({
    name: "invalid.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await p.locator("dialog [role=alert]").waitFor();
  await upload();
  await btn("Replace cover").waitFor();
  await p.reload();
  await tile.locator("img").waitFor();
  await tile.click();
  await btn("Replace cover").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ colorScheme: "dark" });
  assert(
    await p.locator("dialog").evaluate((d) => d.scrollWidth <= d.clientWidth),
  );
  await p.screenshot({ path: "docs/custom-cover.png" });
  await btn("Remove cover").click();
  await btn("Upload cover").waitFor();
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1280, height: 820 });
  await save("https://example.org/race", "Pending", true);
  await linkButton(p, /Pending/).click();
  await upload();
  await btn("Replace cover").waitFor();
  gate.resolve();
  await p.keyboard.press("Escape");
  await save("https://x.com/artist/status/111", "Private", false);
  await save("https://example.org/other", "Other", false);
  await btn("Settings").click();
  await p.screenshot({ path: "docs/missing-covers.png" });
  await btn("Refresh missing covers").click();
  await p.getByText("Added 1 cover.").waitFor();
  assert.deepEqual(
    calls.map((u) => new URL(u).pathname),
    ["/clip", "/clip", "/race", "/other"],
  );
  await p.getByRole("checkbox", { name: /Include X posts/ }).check();
  await btn("Refresh missing covers").click();
  await p.getByText("Added 1 cover.").waitFor();
  assert.equal(calls.at(-1), "https://x.com/artist/status/111");
  await p.keyboard.press("Escape");
  await linkButton(p, /Pending/).click();
  await btn("Replace cover").waitFor();
  await p.keyboard.press("Escape");
  await save("https://example.org/batch1", "Batch one");
  await save("https://example.org/batch2", "Batch two");
  await btn("Settings").click();
  await btn("Refresh missing covers").click();
  await btn("Stop refresh").click();
  batch.resolve();
  await p.getByText("Stopped after 1 of 2.").waitFor();
  assert.equal(calls.filter((url) => url.includes("/batch")).length, 1);
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  const post = "https://x.com/artist/status/111";
  await p.evaluate(async (url) => {
    const db = await new Promise((resolve) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => resolve(req.result);
    });
    await new Promise((resolve) => {
      const tx = db.transaction("keyval", "readwrite");
      const store = tx.objectStore("keyval");
      const req = store.get("preview:v1:" + url);
      req.onsuccess = () =>
        store.put({ image: req.result.image, site: "X" }, "preview:v1:" + url);
      tx.oncomplete = resolve;
    });
    db.close();
  }, post);
  await p.reload();
  const old = linkButton(p, /Private/);
  await old.locator("img").waitFor();
  const before = calls.length;
  await old.click();
  await btn("Refresh preview").waitFor();
  assert.equal(calls.length, before);
  await p.keyboard.press("Escape");
  await p.evaluate(() => localStorage.setItem("fetch-x-previews", "true"));
  await p.route("**/api/preview", (route) => {
    const body = route.request().postDataJSON();
    if (body.video)
      return route.fulfill({ json: { src: "/api/preview?play=abc" } });
    if (body.url === post)
      return route.fulfill({
        json: { stream: "https://video.twimg.com/demo.mp4", site: "X" },
      });
    return route.fallback();
  });
  await p.route("**/api/preview?play=abc", (route) =>
    route.fulfill({
      body: Buffer.from(clip.split(",")[1], "base64"),
      contentType: "video/webm",
    }),
  );
  await old.click();
  await p.waitForFunction(
    () => document.querySelector("dialog video")?.currentTime > 0,
  );
  assert(await player.evaluate((v) => v.muted && v.controls));
  await p.keyboard.press("Escape");
  await old.hover();
  await old.locator("video[data-playing]").waitFor();
  await p.mouse.move(0, 0);
  await old.locator("video[data-playing]").waitFor({ state: "detached" });
  for (const [name, href] of [
    ["Instagram", "https://www.instagram.com/reel/Example/"],
    ["Pinterest", "https://www.pinterest.com/pin/1234/"],
    ["Reddit", "https://www.reddit.com/r/design/comments/abc/"],
  ]) {
    await p.route("**/api/preview", (route) =>
      route.request().postDataJSON().url === href
        ? route.fulfill({
            json: { stream: "https://cdn.example.org/demo.mp4" },
          })
        : route.fallback(),
    );
    await save(href, name + " video", true);
    const card = linkButton(p, new RegExp(name + " video"));
    await card.locator("video").waitFor({ state: "attached" });
    await card.hover();
    await card.locator("video[data-playing]").waitFor();
    await card.click();
    await p.waitForFunction(
      () => document.querySelector("dialog video")?.currentTime > 0,
    );
    await p.keyboard.press("Escape");
  }
  let loads = 0;
  await p.route("https://www.youtube-nocookie.com/**", (route) => {
    loads++;
    return route.fulfill({ contentType: "text/html", body: "<p>Fixture</p>" });
  });
  await save("https://youtu.be/abcdefghijk", "Hosted player");
  await linkButton(p, /Hosted player/).click();
  assert.equal(loads, 0);
  await btn("Load YouTube player").click();
  await p.frameLocator("dialog iframe").getByText("Fixture").waitFor();
  assert.equal(loads, 1);
  await btn("Close player").click();
  assert.equal(await p.locator("dialog iframe").count(), 0);
  await p.keyboard.press("Escape");
  const bytes = await sharp(
    Buffer.concat([Buffer.alloc(30000, 12), Buffer.alloc(30000, 124)]),
    { raw: { width: 100, height: 200, channels: 3, pageHeight: 100 } },
  )
    .gif({ delay: [150, 150], loop: 0 })
    .toBuffer();
  const still = await sharp(bytes).webp().toBuffer();
  await p.route("**/api/preview", (route) =>
    route.fulfill({
      json: {
        image: {
          width: 100,
          height: 100,
          animation: "data:image/gif;base64," + bytes.toString("base64"),
          src: "data:image/webp;base64," + still.toString("base64"),
        },
      },
    }),
  );
  await save("https://example.org/animated.gif", "Animated study", true);
  const gif = linkButton(p, /Animated study/);
  await gif.locator(".animated-cover").waitFor({ state: "attached" });
  await gif.hover();
  await gif.locator(".animated-cover").waitFor();
  await gif.click();
  await btn("Pause animation").click();
  await btn("Play animation").click();
  await p.locator("dialog img[src^='data:image/gif']").waitFor();
  assert.deepEqual(errors, []);
  await p.close();
}
