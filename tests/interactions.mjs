import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
const button = (tab, name) => tab.getByRole("button", { name, exact: true });
const focused = async (locator) =>
  assert(await locator.evaluate((el) => el === document.activeElement));
const closed = (tab) => tab.locator("dialog").waitFor({ state: "detached" });

async function swipe(tab, from, to, y) {
  const cdp = await tab.context().newCDPSession(tab);
  try {
    for (let i = 0; i <= 12; i++) {
      const type = i === 0 ? "touchStart" : i === 12 ? "touchEnd" : "touchMove";
      const touchPoints =
        i === 12 ? [] : [{ x: Math.round(from + ((to - from) * i) / 11), y }];
      await cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    }
  } finally {
    await cdp.detach();
  }
}

export async function checkShortcuts(page) {
  const btn = (name) => button(page, name);
  const key = (k) => page.keyboard.press(k);
  const first = page.locator(".f-tile").first();
  const search = page.getByRole("searchbox");
  await btn("Search").hover();
  await page.getByRole("tooltip").filter({ hasText: "Search" }).waitFor();
  await page.mouse.move(0, 0);
  await key("Control+b");
  await btn("Show sidebar").waitFor();
  await key("Meta+b");
  await btn("Hide sidebar").waitFor();
  await key("/");
  await search.waitFor();
  await focused(search);
  await search.fill("kōro coffee");
  assert.equal(await page.locator(".f-tile").count(), 1);
  await key("/");
  assert.equal(await search.inputValue(), "kōro coffee/");
  await key("Escape");
  await page.waitForFunction(
    () => document.activeElement?.ariaLabel === "Search",
  );
  await first.focus();
  await key("Space");
  await page.locator("dialog").waitFor();
  const next = btn("Next");
  const anchor = await next.boundingBox();
  await key("ArrowRight");
  await page.getByRole("heading", { name: "Forma Architecture" }).waitFor();
  assert.deepEqual(await next.boundingBox(), anchor);
  await key("Escape");
  await closed(page);
  await focused(first);
  await btn("Tools").click();
  await key("/");
  await search.fill("chrome");
  assert.equal(await page.locator(".f-tile").count(), 0);
  await key("Meta+k");
  await btn("Liquid Chrome").waitFor();
  assert.equal(
    await page.getByRole("combobox", { name: "Search scope" }).innerText(),
    "All",
  );
  await key("Escape");
  await page.getByRole("heading", { name: "Tools", exact: true }).waitFor();
  await btn("Design Inspiration").click();
}

export async function checkTouch(touch) {
  const btn = (name) => button(touch, name);
  const first = touch.locator(".f-tile").first();
  await touch.setViewportSize({ width: 320, height: 568 });
  const start = (await first.boundingBox()).y;
  assert(start < 160);
  await btn("Search").tap();
  await touch.getByRole("searchbox").waitFor();
  assert.equal((await first.boundingBox()).y, start);
  await btn("Close search").tap();
  await first.tap();
  await touch.waitForFunction(
    () => !document.querySelector("dialog").getAnimations().length,
  );
  const rect = await btn("Next").boundingBox();
  assert(rect.width >= 44 && rect.height >= 44);
  const nextTap = () =>
    touch.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await nextTap();
  await touch.getByRole("heading", { name: "Forma Architecture" }).waitFor();
  assert.deepEqual(await btn("Next").boundingBox(), rect);
  await nextTap();
  await touch.getByRole("heading", { name: "Lunar Cat" }).waitFor();
  await btn("Zoom in").tap();
  const stage = touch.locator(".media-stage[data-zoom]");
  const center = await stage.evaluate((el) => el.scrollLeft);
  await swipe(touch, 220, 90, 280);
  await touch.waitForFunction(
    (start) =>
      document.querySelector(".media-stage[data-zoom]")?.scrollLeft > start,
    center,
  );
  assert(await touch.getByRole("heading", { name: "Lunar Cat" }).isVisible());
  await btn("Fit image").tap();
  await swipe(touch, 260, 50, 280);
  await touch
    .getByRole("heading", { name: "Liquid Chrome" })
    .waitFor({ timeout: 3000 });
  await btn("Close").tap();
  await closed(touch);
  await btn("Open navigation").tap();
  await btn("Home").waitFor();
  await touch.waitForFunction(
    () => !document.querySelector(".drawer").getAnimations().length,
  );
  await swipe(touch, 228, 16, 35);
  await touch.locator(".drawer").waitFor({ state: "detached", timeout: 3000 });
  await btn("Open navigation").tap();
  await btn("Settings").tap();
  await btn("System").waitFor({ timeout: 2500 });
  await btn("Close").tap();
  await closed(touch);
  await btn("Open navigation").tap();
  await btn("Inbox").tap();
  await touch.getByRole("heading", { name: "Inbox", exact: true }).waitFor();
  await touch.locator(".drawer").waitFor({ state: "detached" });
}

export async function checkPasteAndLabels(tab) {
  const btn = (name) => button(tab, name);
  const paste = (text) =>
    tab.evaluate((value) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", value);
      const event = new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      });
      document.activeElement.dispatchEvent(event);
      return event.defaultPrevented;
    }, text);
  assert.equal(await paste("some notes"), false);
  assert.equal(await paste("javascript:alert(1)"), false);
  const longTitle =
    "How to design motion that feels natural across native and web interfaces — a practical guide for designers and developers, with examples from gesture-driven controls";
  for (const id of ["CPWgNw1", "CPWgNw2", "CPWgNw3"]) {
    const url = "https://www.instagram.com/reel/" + id + "/";
    assert.equal(await paste(url), true);
    const field = tab.getByLabel("URL", { exact: true });
    assert.equal(await field.inputValue(), url);
    await focused(field);
    assert.equal(await paste("https://example.org/"), false);
    if (id === "CPWgNw3")
      await tab.getByLabel("Title (optional)").fill(longTitle);
    await btn("Save").tap();
    await closed(tab);
  }
  await linkButton(tab, "Reel · CPWgNw1").waitFor();
  await linkButton(tab, "Reel · CPWgNw2").waitFor();
  await linkButton(tab, longTitle).tap();
  await tab.locator("dialog").waitFor();
  assert.equal(
    await tab.locator("dialog").getByText(longTitle, { exact: true }).count(),
    1,
  );
  assert(
    await tab
      .locator(".viewer")
      .evaluate(
        (el) =>
          el.clientWidth === el.scrollWidth &&
          el.clientHeight === el.scrollHeight,
      ),
  );
  assert.equal(
    await tab.locator("dialog a").getAttribute("href"),
    "https://www.instagram.com/reel/CPWgNw3/",
  );
  await btn("Close").tap();
  await closed(tab);
}

export async function checkDestinations(context, url) {
  const tab = await context.newPage();
  await tab.setViewportSize({ width: 1366, height: 720 });
  const btn = (name) => button(tab, name);
  const heading = (name) =>
    tab.getByRole("heading", { name, level: 1, exact: true }).waitFor();
  await tab.goto(new URL("/?collection=tools", url).href);
  await heading("Tools");
  const settings = await btn("Settings").boundingBox();
  assert(settings.y + settings.height <= 720);
  await btn("Accessories").click();
  await heading("Accessories");
  assert.deepEqual(await btn("Settings").boundingBox(), settings);
  assert.equal(
    new URL(tab.url()).searchParams.get("collection"),
    "accessories",
  );
  await tab.goBack();
  await heading("Tools");
  await tab.goForward();
  await heading("Accessories");
  await tab.reload();
  await heading("Accessories");
  await btn("Add to Accessories").click();
  const collection = tab.getByRole("combobox", {
    name: "Collection",
    exact: true,
  });
  assert.equal(await collection.innerText(), "Accessories");
  await btn("Cancel").click();
  await closed(tab);
  await btn("Add bookmark").click();
  assert.equal(await collection.innerText(), "Accessories");
  await tab
    .getByLabel("URL", { exact: true })
    .fill("https://example.org/watch");
  await btn("Save").click();
  await linkButton(tab, "watch").waitFor();
  await btn("List view").click();
  await tab.locator(".row-thumb").waitFor();
  await btn("Design Inspiration").click();
  await heading("Design Inspiration");
  await tab.locator(".row-thumb img").first().waitFor();
  assert.equal(await tab.locator(".library-row").count(), 27);
  await tab.setViewportSize({ width: 320, height: 568 });
  assert.equal(await tab.evaluate(() => document.body.scrollWidth), 320);
  await tab.goto(new URL("/?collection=trash", url).href);
  await btn("Browse all bookmarks").click();
  await heading("All Bookmarks");
  await tab.goto(new URL("/?collection=unknown", url).href);
  await heading("Design Inspiration");
  await tab.close();
}
