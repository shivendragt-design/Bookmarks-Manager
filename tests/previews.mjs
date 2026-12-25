import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";

export async function checkPreviews(browser, base) {
  const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  tab.setDefaultTimeout(5000);
  const errors = [];
  tab.on("pageerror", (e) => errors.push(e.message));
  await tab.goto(new URL("/?collection=books", base).href);
  const blocked = await tab.evaluate(
    async () =>
      (
        await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: "http://localhost/" }),
        })
      ).status,
  );
  assert.equal(blocked, 422);
  const { data, info } = await sharp("public/art/0.webp")
    .resize(600)
    .webp()
    .toBuffer({ resolveWithObject: true });
  const metadata = {
    title: "Print & Paper",
    site: "Folio Journal",
    author: "Mira",
    description: "Ink on metallic paper.",
    image: {
      src: "data:image/webp;base64," + data.toString("base64"),
      width: info.width,
      height: info.height,
    },
  };
  const calls = [];
  const gate = Promise.withResolvers();
  await tab.route("**/api/preview", async (route) => {
    calls.push(route.request().postDataJSON().url);
    if (calls.length === 1) await gate.promise;
    if (calls.length === 2)
      return route.fulfill({ json: { title: "Missing cover" } });
    return route.fulfill({ json: metadata });
  });
  const btn = (name) => tab.getByRole("button", { name, exact: true });
  const option = tab.getByRole("checkbox");
  await btn("Add bookmark").click();
  assert.equal(await option.isChecked(), false);
  await tab
    .getByLabel("URL", { exact: true })
    .fill("https://example.org/print#section");
  await option.check();
  await btn("Save").click();
  const tile = tab.locator(".f-tile");
  await tile.waitFor();
  const before = await tile.boundingBox();
  const mark = tile.locator(".monogram");
  assert.equal(await mark.textContent(), "E");
  const origin = await mark.boundingBox();
  assert(origin.y + origin.height > before.y + before.height - 22);
  gate.resolve();
  await linkButton(tab, metadata.title).waitFor();
  await tile.locator("img").evaluate((img) => img.decode());
  assert.deepEqual(await tile.boundingBox(), before);
  assert.equal(await mark.textContent(), "E");
  assert.deepEqual(await mark.boundingBox(), origin);
  assert(await mark.isVisible());
  assert.equal(await mark.evaluate((el) => getComputedStyle(el).opacity), "1");
  assert.deepEqual(calls, ["https://example.org/print"]);
  await tab.reload();
  await linkButton(tab, metadata.title).click();
  await tab.getByText("Folio Journal · Mira").waitFor();
  assert.equal(
    await tab.locator("dialog a").getAttribute("href"),
    "https://example.org/print#section",
  );
  await tab.locator("dialog img").evaluate((img) => img.decode());
  await tab.waitForFunction(
    () => !document.querySelector("dialog").getAnimations().length,
  );
  await tab.screenshot({ path: "docs/link-desktop.png" });
  const cover = await tab.locator("dialog img").boundingBox();
  const panel = await tab.locator(".preview-info").boundingBox();
  assert(cover.x + cover.width <= panel.x + 1);
  await tab.keyboard.press("i");
  assert.equal(await tab.locator(".preview-info").count(), 0);
  await tab.keyboard.press("i");
  await btn("Refresh preview").click();
  await btn("Retry preview").waitFor();
  assert.equal(await tab.locator("dialog img").count(), 1);
  await btn("Retry preview").click();
  await btn("Refresh preview").waitFor();
  await tab.keyboard.press("Escape");
  await btn("Search").click();
  await tab.getByRole("searchbox").fill("mira ink");
  await linkButton(tab, metadata.title).waitFor();
  await btn("Close search").click();
  await btn("List view").click();
  await tab.locator(".row-thumb img").waitFor();
  await btn("Add bookmark").click();
  assert(await option.isChecked());
  await option.uncheck();
  await tab
    .getByLabel("URL", { exact: true })
    .fill("https://example.org/manual");
  await tab.getByLabel("Title (optional)").fill("Packaging study");
  await btn("Save").click();
  await tab
    .getByRole("button", { name: /^Packaging study example.org/ })
    .click();
  assert.equal(calls.length, 3);
  assert.equal(await btn("Zoom in").count(), 0);
  await btn("Fetch preview").click();
  await btn("Refresh preview").waitFor();
  await tab.setViewportSize({ width: 390, height: 844 });
  await tab.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await tab
    .locator(".slide[aria-hidden=false] img")
    .evaluate((img) => img.decode());
  await tab
    .locator(".slide[aria-hidden=false]")
    .getByText("Packaging study")
    .waitFor();
  assert(
    await tab
      .locator("dialog")
      .evaluate((el) => el.scrollWidth === el.clientWidth),
  );
  const action = await btn("Refresh preview").boundingBox();
  const stage = await tab.locator(".preview-strip").boundingBox();
  assert(action.y + action.height <= stage.y + stage.height);
  await tab.locator(".notice").waitFor({ state: "detached", timeout: 6500 });
  await tab.screenshot({ path: "docs/link-preview.png" });
  await tab.keyboard.press("ArrowRight");
  await tab
    .locator(".slide[aria-hidden=false]")
    .getByText(metadata.title, { exact: true })
    .waitFor();
  await tab.keyboard.press("Escape");
  assert.equal(calls.length, 4);
  await btn("Add bookmark").click();
  const input = tab.getByLabel("URL", { exact: true });
  await input.fill("https://x.com/example/status/123");
  await tab.getByText(/FxTwitter/).waitFor();
  assert.equal(await option.isChecked(), false);
  await option.check();
  await btn("Save").click();
  await tab.waitForFunction(
    () => localStorage.getItem("fetch-x-previews") === "true",
  );
  assert.equal(
    await tab.evaluate(() => localStorage.getItem("fetch-previews")),
    "false",
  );
  await btn("Add bookmark").click();
  await input.fill("https://twitter.com/example/status/124");
  assert(await option.isChecked());
  await input.fill("https://example.com/");
  assert.equal(await option.isChecked(), false);
  await tab.keyboard.press("Escape");
  assert.equal(calls.length, 5);
  assert.deepEqual(errors, []);
  await tab.close();
}
