import assert from "node:assert/strict";

export async function checkPopups(browser, base) {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    colorScheme: "light",
  });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const picker = (name) => p.getByRole("combobox", { name, exact: true });
  const option = (name) => p.getByRole("option", { name, exact: true });
  const key = (k) => p.keyboard.press(k);
  const list = p.getByRole("listbox");
  const closed = () => list.waitFor({ state: "hidden" });
  async function checkBounds() {
    await list.waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".picker-popup")?.getAnimations().length,
    );
    const rect = await list.boundingBox();
    assert(
      rect.y >= 0 &&
        rect.height >= 44 &&
        rect.y + rect.height <= p.viewportSize().height,
    );
    assert(rect.x >= 0 && rect.x + rect.width <= p.viewportSize().width);
  }
  await p.goto(new URL("/", base).href);
  await p.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  );
  await picker("Sort").click();
  await checkBounds();
  await p.screenshot({
    path: "docs/sort-menu.png",
    clip: { x: 790, y: 0, width: 490, height: 300 },
  });
  await p.waitForFunction(() => document.activeElement.closest(".picker-list"));
  await key("End");
  assert(await option("A–Z").evaluate((el) => el === document.activeElement));
  await key("Enter");
  await closed();
  assert.equal(await picker("Sort").innerText(), "A–Z");
  await btn("Search").click();
  assert.equal(
    await p
      .locator(".search-box")
      .evaluate((el) => getComputedStyle(el).outlineStyle),
    "none",
  );
  const box = p.locator(".search-box");
  assert(
    await box.evaluate((el) =>
      getComputedStyle(el).boxShadow.includes("rgb(228, 228, 226)"),
    ),
  );
  assert(
    await picker("Search scope").evaluate(
      (el) => getComputedStyle(el, "::before").inset === "4px",
    ),
  );
  await key("Shift+Tab");
  assert(
    await picker("Search scope").evaluate(
      (el) =>
        el === document.activeElement &&
        getComputedStyle(el).outlineWidth === "1px",
    ),
  );
  await picker("Search scope").click();
  await checkBounds();
  await key("Escape");
  await closed();
  assert(await p.getByRole("searchbox").isVisible());
  await picker("Search scope").click();
  await option("Entire library").click();
  await closed();
  await p.waitForFunction(() => document.activeElement?.type === "search");
  assert.equal(await picker("Search scope").innerText(), "All");
  await key("Escape");
  await p.setViewportSize({ width: 360, height: 640 });
  await p.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await btn("Add bookmark").click();
  const field = p.getByLabel("URL", { exact: true });
  assert(
    await field.evaluate(
      (el) =>
        el === document.activeElement &&
        getComputedStyle(el).outlineStyle === "none" &&
        getComputedStyle(el).borderColor === getComputedStyle(el).color,
    ),
  );
  await field.fill("https://example.org/new");
  await picker("Collection").click();
  await checkBounds();
  await p.screenshot({ path: "docs/collection-menu.png" });
  await key("Escape");
  await closed();
  assert.equal(await field.inputValue(), "https://example.org/new");
  await picker("Collection").click();
  await checkBounds();
  await p.waitForFunction(() => document.activeElement.closest(".picker-list"));
  await key("End");
  assert(
    await option("Accessories").evaluate((el) => el === document.activeElement),
  );
  await key("Enter");
  await closed();
  assert.equal(await picker("Collection").innerText(), "Accessories");
  await btn("Save").click();
  await p.getByText("Saved to Accessories", { exact: true }).waitFor();
  await p.screenshot({
    path: "docs/notification.png",
    clip: { x: 0, y: 410, width: 360, height: 230 },
  });
  await btn("Dismiss notification").click();
  await p.locator(".notice").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  await p.close();
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  mobile.setDefaultTimeout(4500);
  await mobile.goto(new URL("/", base).href);
  await mobile.getByRole("combobox", { name: "Sort" }).tap();
  await mobile.getByRole("option", { name: "Oldest" }).tap();
  assert.equal(
    await mobile.locator(".f-tile").first().getAttribute("aria-label"),
    "Ink Cellars",
  );
  await mobile.getByRole("button", { name: "Add bookmark" }).tap();
  await mobile.getByRole("combobox", { name: "Collection" }).tap();
  const inbox = mobile.getByRole("option", { name: "Inbox", exact: true });
  await inbox.waitFor();
  await mobile.waitForFunction(
    () =>
      !document.querySelector(".picker-popup")?.getAnimations().length &&
      !document.querySelector("dialog").getAnimations().length,
  );
  assert((await inbox.boundingBox()).height >= 44);
  await inbox.tap();
  await mobile
    .getByLabel("URL", { exact: true })
    .fill("https://example.org/mobile");
  await mobile.getByRole("button", { name: "Save", exact: true }).tap();
  await mobile.getByText("Saved to Inbox").waitFor();
  await mobile.locator(".notice").waitFor({ state: "detached", timeout: 6000 });
  await mobile.close();
}
