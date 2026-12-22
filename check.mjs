import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1366, height: 960 },
  colorScheme: "light",
});
page.setDefaultTimeout(4000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const btn = (name) => page.getByRole("button", { name, exact: true });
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
await page.evaluate(async () => {
  await Promise.all(
    [...document.images].map((img) => {
      img.loading = "eager";
      return img.decode();
    }),
  );
});
assert.equal(await page.locator(".f-tile img").count(), 27);
assert(
  await page.evaluate(() =>
    [...document.fonts].some(
      (f) => f.family === "Allo" && f.status === "loaded",
    ),
  ),
);
await shot("light");
console.log(
  await page.evaluate(() => [
    document.fonts.check("14px Allo"),
    document.body.innerText.slice(0, 70),
    document.body.scrollWidth,
  ]),
);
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
await page.getByLabel("Sort", { exact: true }).selectOption("Oldest");
await btn("List view").click();
assert.equal(
  await page.locator(".f-row").first().getAttribute("aria-label"),
  "Bureau Portfolio",
);
await btn("Grid view").click();
await btn("All").click();
await btn("Search").click();
await page.getByRole("searchbox").fill("Chrome");
assert.equal(await page.locator(".f-tile").count(), 1);
await btn("Close search").click();
await page.getByLabel("Sort", { exact: true }).selectOption("Recent");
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
for (const width of [768, 683, 390, 360, 320, 195, 160]) {
  await page.setViewportSize({ width, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  if (width === 390) await shot("mobile");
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
  await page.getByLabel("URL").fill(url);
  await btn("Save").click();
  if (url === "bad") await page.locator("#error").waitFor();
}
await btn("Inbox").click();
assert.equal(await page.locator(".f-tile").count(), 1);
await page.reload();
await btn("Inbox").click();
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
await touch.goto(page.url());
await touch.locator(".f-tile").first().tap();
await touch.getByRole("button", { name: "Next", exact: true }).tap();
await touch.getByRole("heading", { name: "Forma Architecture" }).waitFor();
await touch.getByRole("button", { name: "Close", exact: true }).tap();
await decodeImages(touch);
await touch.screenshot({ path: "docs/mobile-dark.png" });
await browser.close();
