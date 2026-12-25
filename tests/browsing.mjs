import assert from "node:assert/strict";

export async function checkBrowsing(browser, base) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const pin = async () => {
    await p.evaluate(() => scrollTo(0, 480));
    await p.locator(".f-bar[data-pinned]").waitFor();
    assert(Math.abs((await p.locator(".f-bar").boundingBox()).y) <= 1);
  };
  await p.goto(new URL("/", base).href);
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  );
  assert.equal((await btn("Home").boundingBox()).height, 28);
  await p.locator(".nav-scroll[data-below]").waitFor();
  await p
    .locator(".nav-scroll")
    .evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await p.locator(".nav-scroll[data-above]:not([data-below])").waitFor();
  await p.locator(".nav-scroll").evaluate((el) => el.scrollTo(0, 0));
  await btn("Kōro Coffee").click();
  await btn("Close").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  await btn("Chair Studies").hover();
  await p.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".card-more")).opacity === "0",
  );
  const first = p.locator(".result").first();
  assert.equal(
    await first
      .locator(".f-caption")
      .evaluate((el) => getComputedStyle(el).opacity),
    "0",
  );
  await p.mouse.move(800, 20);
  await p.keyboard.press("Tab");
  await p.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".card-more")).opacity === "1",
  );
  await pin();
  await p.mouse.move(120, 20);
  await p.screenshot({ path: "docs/sticky-toolbar.png" });
  await btn("Search bookmarks").click();
  await p.getByRole("searchbox").waitFor();
  await p.keyboard.press("Escape");
  await p.waitForFunction(
    () =>
      scrollY === 480 &&
      document.activeElement?.classList.contains("toolbar-search"),
  );
  await btn("Branding").click();
  await p.waitForFunction(() => scrollY === 0);
  assert.equal(await p.locator(".result").count(), 5);
  await btn("All").click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await pin();
  await btn("Search bookmarks").click();
  await p.getByRole("searchbox").waitFor();
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => scrollY === 480);
  assert(await p.evaluate(() => document.body.scrollWidth === innerWidth));
  await p.addInitScript(() =>
    localStorage.setItem(
      "links",
      JSON.stringify([
        {
          title: "Editorial type studies",
          kind: "Web",
          collection: "Design Inspiration",
          url: "https://pinterest.com/pin/607704543515748849",
        },
        {
          title: "Motion studies",
          kind: "Web",
          collection: "Design Inspiration",
          url: "https://instagram.com/reel/samples",
        },
      ]),
    ),
  );
  await p.reload();
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator(".monogram").first().waitFor();
  await p.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  );
  await p.screenshot({ path: "docs/mobile-sources.png" });
  assert(
    await p
      .locator(".link-source > span:last-child")
      .first()
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  assert.deepEqual(errors, []);
  await p.close();
}
