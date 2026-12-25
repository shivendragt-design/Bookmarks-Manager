import { checkVisuals } from "./tests/visuals.mjs";
import { checkBrowsing } from "./tests/browsing.mjs";
import { linkButton } from "./tests/link-button.mjs";
import { checkAccess } from "./tests/accessibility.mjs";
import { checkGestures } from "./tests/gestures.mjs";
import { checkSearch } from "./tests/search.mjs";
import { checkCollections } from "./tests/collections.mjs";
import { checkCapture } from "./tests/capture.mjs";
import { checkPopups } from "./tests/popups.mjs";
import { checkViewer } from "./tests/viewer.mjs";
import { checkCards } from "./tests/cards.mjs";
import { checkPreviews } from "./tests/previews.mjs";
import {
  checkDestinations,
  checkShortcuts,
  checkTouch,
  checkPasteAndLabels,
} from "./tests/interactions.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch();
// Both desktop tabs need the same storage and an explicitly shared context.
const context = await browser.newContext({
  viewport: { width: 1366, height: 960 },
  colorScheme: "light",
});
context.setDefaultTimeout(4000);
const page = await context.newPage();
const errors = [];
context.on("weberror", (event) => errors.push(event.error().message));
const btn = (name) => page.getByRole("button", { name, exact: true });
async function openInbox() {
  await btn("Open navigation").click();
  await btn("Inbox").click();
  await page.getByRole("heading", { name: "Inbox", exact: true }).waitFor();
}
async function choose(label, option) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
}
const press = (k) => page.keyboard.press(k);
const decodeImages = async (tab) =>
  tab.evaluate(async () => {
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = "eager";
        return img.decode();
      }),
    );
  });
const shot = async (name) => {
  await decodeImages(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: "docs/" + name + ".png" });
};
await page.goto(process.env.APP_URL || "http://127.0.0.1:3000");
await decodeImages(page);
await page.evaluate(() => document.fonts.ready);
assert.equal(await page.locator(".f-tile img").count(), 27);
assert(
  await page.evaluate(() =>
    [...document.fonts].some(
      (f) => f.family === "Allo" && f.status === "loaded",
    ),
  ),
);
await shot("light");
assert.equal(
  (await page.locator("h1").boundingBox()).x,
  (await page.locator(".f-tile").first().boundingBox()).x,
);
assert.equal(
  await page.locator("h1").evaluate((el) => getComputedStyle(el).fontSize),
  "16px",
);
assert.equal(
  await page.locator('.f-rail [aria-label="Collections"] .f-nav svg').count(),
  0,
);
await btn("Hide sidebar").focus();
await press("Enter");
await page.waitForFunction(
  () => document.activeElement?.ariaLabel === "Show sidebar",
);
await press("Enter");
await page.waitForFunction(
  () => document.activeElement?.ariaLabel === "Hide sidebar",
);
console.log(
  await page.evaluate(() => [
    document.fonts.check("14px Allo"),
    document.body.innerText.slice(0, 70),
    document.body.scrollWidth,
  ]),
);
await checkShortcuts(page);
await btn("Settings").click();
await btn("Dark").click();
await press("Escape");
await page.reload();
await shot("dark");
assert.equal(
  await page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  ),
  "rgb(17, 17, 18)",
);
await btn("Web").click();
assert.equal(await page.locator(".f-tile").count(), 5);
await choose("Sort", "Oldest");
await btn("List view").click();
assert.equal(
  await page.locator(".f-row .row-name .f-label").first().innerText(),
  "Bureau Portfolio",
);
await btn("Grid view").click();
await btn("All").click();
await btn("Search").click();
await page.getByRole("searchbox").fill("Chrome");
assert.equal(await page.locator(".f-tile").count(), 1);
await btn("Close search").click();
await choose("Sort", "Recent");
const tile = page.locator(".f-tile").nth(4);
await tile.focus();
const y = await page.evaluate(() => scrollY);
await press("Enter");
await press("ArrowRight");
await page.getByRole("heading", { name: "Mello Soda" }).waitFor();
await press("ArrowLeft");
await press("Escape");
await page.locator("dialog").waitFor({ state: "detached" });
assert(await tile.evaluate((el) => el === document.activeElement));
assert.equal(await page.evaluate(() => scrollY), y);
await btn("Settings").click();
await btn("System").click();
await press("Escape");
await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
await page.reload();
for (const width of [
  1024, 961, 960, 912, 820, 768, 683, 390, 360, 320, 195, 160,
]) {
  await page.setViewportSize({ width, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  assert.equal(await btn("Open navigation").isVisible(), width <= 960);
  if (width === 820) {
    await shot("tablet");
    await btn("Open navigation").click();
    await btn("Close navigation").click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
  }
  if (width === 390) {
    await shot("mobile");
    const formats = page.locator(".formats");
    await page.locator(".formats[data-right]:not([data-left])").waitFor();
    assert.equal((await btn("All").boundingBox()).height, 44);
    await formats.evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await page.locator(".formats[data-left]:not([data-right])").waitFor();
    await btn("Motion").click();
    assert.equal(await btn("Motion").getAttribute("aria-pressed"), "true");
    await btn("All").click();
  }
  assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  console.log(
    width,
    await page.evaluate(() => [
      document.body.scrollWidth,
      getComputedStyle(document.documentElement).backgroundColor,
    ]),
  );
}
await page.setViewportSize({ width: 390, height: 844 });
for (const url of ["bad", "https://example.org", "https://example.org"]) {
  if (url !== "https://example.org" || !(await page.locator("dialog").count()))
    await btn("Add bookmark").click();
  await choose("Collection", "Inbox");
  await page.getByLabel("URL", { exact: true }).fill(url);
  await btn("Save").click();
  if (url === "bad") await page.locator("#error").waitFor();
  else await page.locator("dialog").waitFor({ state: "detached" });
}
await openInbox();
assert.equal(await page.locator(".f-tile").count(), 1);
await page.reload();
await page.getByRole("heading", { name: "Inbox", exact: true }).waitFor();
await btn("example.org").waitFor();
await page.emulateMedia({ colorScheme: "dark" });
await page.waitForFunction(
  () =>
    getComputedStyle(document.documentElement).backgroundColor ===
    "rgb(17, 17, 18)",
);
assert.deepEqual(errors, []);
const touch = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
});
touch.on("pageerror", (e) => errors.push(e.message));
await touch.goto(new URL("/", page.url()).href);
await touch.locator(".f-tile").first().tap();
await touch.getByRole("button", { name: "Next", exact: true }).tap();
await touch.getByRole("heading", { name: "Forma Architecture" }).waitFor();
await touch.getByRole("button", { name: "Close", exact: true }).tap();
await touch.locator("dialog").waitFor({ state: "detached" });
await decodeImages(touch);
await touch.screenshot({ path: "docs/mobile-dark.png" });
touch.setDefaultTimeout(4000);
await checkTouch(touch);
await checkPasteAndLabels(touch);
// Use two pages on the same origin so storage events run across real tabs.
const second = await context.newPage();
await second.goto(page.url());
const secondButton = (name) =>
  second.getByRole("button", { name, exact: true });
await secondButton("Inbox").click();
await secondButton("example.org").waitFor();
await btn("example.org").click();
await secondButton("Add bookmark").click();
const urlField = second.getByLabel("URL", { exact: true });
await second.waitForFunction(() => document.activeElement?.name === "url");
await urlField.fill("https://example.org/new");
await second.getByLabel("Title (optional)").fill("Second tab");
await second.evaluate(() => {
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key.startsWith("bookmarks:")) {
      Storage.prototype.setItem = write;
      throw new DOMException("Full", "QuotaExceededError");
    }
    write.call(this, key, value);
  };
});
await secondButton("Save").click();
await second.getByText(/Free up browser storage/).waitFor();
assert.equal(await urlField.inputValue(), "https://example.org/new");
assert.equal(
  await second.getByLabel("Title (optional)").inputValue(),
  "Second tab",
);
assert.equal(await second.locator(".f-tile").count(), 1);
await secondButton("Retry save").click();
await page
  .locator(".f-tile", { hasText: "Second tab" })
  .waitFor({ state: "attached" });
assert.equal(await page.locator("dialog h2").textContent(), "example.org");
await btn("Close").click();
await second.evaluate(() => localStorage.setItem("links", "{damaged"));
const recovery = page.waitForEvent("download");
await btn("Download recovery data").click();
const download = await recovery;
assert.equal(download.suggestedFilename(), "bookmark-recovery.json");
assert.deepEqual(JSON.parse(await readFile(await download.path(), "utf8")), {
  links: "{damaged",
});
await page.reload();
await page.getByRole("heading", { name: "Inbox", exact: true }).waitFor();
await linkButton(page, "Second tab").waitFor();
assert.equal(await page.locator(".f-tile").count(), 2);
assert.equal(
  await page.evaluate(() => localStorage.getItem("links")),
  "{damaged",
);
assert.deepEqual(errors, []);
await checkDestinations(context, page.url());
assert.deepEqual(errors, []);
await checkBrowsing(browser, page.url());
await checkAccess(browser, page.url());
await checkGestures(browser, page.url());
await checkSearch(browser, page.url());
await checkCollections(browser, page.url());
await checkCapture(browser, page.url());
await checkPopups(browser, page.url());
await checkViewer(browser, page.url());
await checkCards(browser, page.url());
await checkPreviews(browser, page.url());
await checkVisuals(browser, page.url());
await context.close();
await browser.close();
console.log(
  "Chromium checks passed, including navigation, filing, two-tab sync, retry and recovery.",
);
