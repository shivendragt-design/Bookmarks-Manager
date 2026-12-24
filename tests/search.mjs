import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
export async function checkSearch(browser, base) {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      "links",
      JSON.stringify([
        {
          title: "Studio notes",
          url: "https://www.example.org/studio",
          kind: "Web",
          collection: "Books",
        },
        {
          title: "Studio notes two",
          url: "https://second.example.org/studio",
          kind: "Web",
          collection: "Books",
        },
        {
          title: "Studio journal",
          url: "https://example.org/journal",
          kind: "Web",
          collection: "Tools",
        },
      ]),
    ),
  );
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const input = p.getByRole("searchbox");
  const key = (k) => p.keyboard.press(k);
  async function select(name, option) {
    await p.getByRole("combobox", { name }).click();
    await p.getByRole("option", { name: option, exact: true }).click();
  }
  await p.goto(new URL("/", base).href);
  await btn("Design Inspiration").click();
  await p.evaluate(() => window.scrollTo(0, 375));
  await key("Control+k");
  await input.fill('"koro coffee"');
  await btn("Kōro Coffee").waitFor();
  await key("Enter");
  await p.locator("dialog").waitFor();
  await key("Escape");
  await p.locator("dialog").waitFor({ state: "detached" });
  assert.equal(await input.inputValue(), '"koro coffee"');
  await input.press("ArrowDown");
  assert(
    await btn("Kōro Coffee").evaluate((e) => e === document.activeElement),
  );
  await key("Escape");
  await p.waitForFunction(() => window.scrollY === 375);
  await btn("Tools").click();
  await key("/");
  await input.fill("notes");
  await btn("Search entire library").click();
  await linkButton(p, "Studio notes two").waitFor();
  await input.fill("studio");
  await select("Filter by source", "example.org");
  await select("Filter by collection", "Books");
  assert.equal(await p.locator(".result").count(), 1);
  await linkButton(p, "Studio notes").waitFor();
  await btn("Reset").click();
  assert.equal(await input.inputValue(), "studio");
  assert.equal(await p.locator(".result").count(), 3);
  await input.fill("design inspiration");
  await p.mouse.move(0, 0);
  await p.screenshot({ path: "docs/search-library.png" });
  await p.setViewportSize({ width: 320, height: 690 });
  await p.emulateMedia({ colorScheme: "dark" });
  await select("Filter by source", "Built-in artwork");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: "docs/search-mobile.png" });
  await select("Search scope", "Tools");
  assert.equal(await input.inputValue(), "design inspiration");
  await btn("Clear filters").click();
  assert.equal(await input.inputValue(), "");
  await key("Escape");
  await linkButton(p, "Studio journal").waitFor();
  assert.deepEqual(errors, []);
  await p.close();
}
