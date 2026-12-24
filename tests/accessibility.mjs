import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export async function checkAccess(browser, base) {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4000);
  await p.goto(new URL("/", base).href);
  await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const key = (k) => p.keyboard.press(k);
  async function audit(view) {
    const failures = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes.length,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    );
    assert.deepEqual(
      failures,
      [],
      view + " accessibility violations " + JSON.stringify(failures),
    );
  }
  const focused = async (el) =>
    assert(await el.evaluate((node) => node === document.activeElement));
  await audit("grid");
  await key("Tab");
  await focused(btn("Skip to bookmarks"));
  await key("Enter");
  await focused(btn("Kōro Coffee"));
  await key("Space");
  await p.locator("dialog").waitFor();
  assert.equal(
    await p
      .locator("dialog")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await key("Escape");
  await focused(btn("Kōro Coffee"));
  await key("Control+k");
  await audit("search");
  await key("Escape");
  await btn("Add bookmark").click();
  await audit("capture");
  await key("Escape");
  await btn("Tools").click();
  await btn("Add bookmark").click();
  await p.getByLabel("URL", { exact: true }).fill("https://example.org/test");
  await p.getByLabel("Title (optional)").fill("Saved tool");
  await btn("Save").click();
  await p.locator(".result").waitFor();
  await audit("saved link");
  await btn("Design Inspiration").click();
  await btn("Settings").click();
  await audit("settings");
  await p
    .getByRole("checkbox", { name: "Enable single-key shortcuts" })
    .uncheck();
  await key("Escape");
  await p.reload();
  await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  await p.waitForFunction(
    () =>
      !document
        .querySelector('[aria-label="Add bookmark"]')
        .hasAttribute("aria-keyshortcuts"),
  );
  await key("n");
  await key("/");
  assert.equal(await p.locator("dialog,input[type=search]").count(), 0);
  await key("Control+k");
  await p.getByRole("searchbox").waitFor();
  await key("Escape");
  await p.emulateMedia({ colorScheme: "dark" });
  await p.setViewportSize({ width: 375, height: 812 });
  await audit("mobile");
  await btn("List view").focus();
  await key("Enter");
  await focused(btn("Grid view"));
  await audit("mobile list");
  await key("Enter");
  await focused(btn("List view"));
  await btn("Kōro Coffee").click();
  await audit("viewer");
  await key("z");
  await key("i");
  assert.equal(await p.locator("[data-zoom],.art-info").count(), 0);
  await btn("Details").click();
  await audit("viewer details");
  await p.locator(".preview-strip").focus();
  await key("ArrowRight");
  await p
    .getByRole("heading", { name: "Forma Architecture", level: 2 })
    .waitFor();
  await key("Escape");
  await btn("Open navigation").click();
  await btn("Close navigation").waitFor();
  await audit("drawer");
  await btn("Close navigation").click();
  await p.locator(".drawer").waitFor({ state: "detached" });
  await p.emulateMedia({
    forcedColors: "active",
    reducedMotion: "no-preference",
  });
  await btn("Add bookmark").focus();
  await key("Enter");
  await p.locator("dialog").waitFor();
  assert.equal(
    await p.locator("dialog").evaluate((el) => el.getAnimations().length),
    0,
  );
  assert(
    await p
      .getByLabel("URL", { exact: true })
      .evaluate((el) => getComputedStyle(el).outlineStyle !== "none"),
  );
  await p.close();
}
