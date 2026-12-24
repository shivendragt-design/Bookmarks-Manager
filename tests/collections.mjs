import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
export async function checkCollections(browser, base) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 920 },
    reducedMotion: "reduce",
  });
  ctx.setDefaultTimeout(4500);
  const errors = [];
  ctx.on("weberror", (e) => errors.push(e.error().message));
  const p = await ctx.newPage();
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const menu = (name) => p.getByRole("menuitem", { name, exact: true });
  const input = p.getByLabel("Collection name");
  const heading = (name) =>
    p.getByRole("heading", { name, exact: true }).waitFor();
  await p.goto(new URL("/", base).href);
  await btn("New collection in Collections").click();
  await input.fill("Books");
  await btn("Create collection").click();
  await p.locator("dialog").getByRole("alert").waitFor();
  await input.fill("Ideas");
  await btn("Star").click();
  await btn("Create collection").click();
  await heading("Ideas");
  const url = p.url();
  await btn("Add bookmark").click();
  await p
    .getByLabel("URL", { exact: true })
    .fill("https://example.org/my-link");
  await p.getByLabel("Title (optional)").fill("Saved link");
  await btn("Save").click();
  await linkButton(p, "Saved link").waitFor();
  await btn("Ideas").click({ button: "right" });
  await menu("Rename or change icon").click();
  await input.fill("Studio");
  await p.locator("dialog").screenshot({ path: "docs/collection-editor.png" });
  await btn("Save changes").click();
  await heading("Studio");
  assert.equal(p.url(), url);
  await btn("Studio").dragTo(btn("Books"));
  await btn("Wishlist").click();
  await p.reload();
  await heading("Studio");
  await linkButton(p, "Saved link").waitFor();
  assert.equal(await btn("Shoes").count(), 0);
  assert.ok(await btn("Studio").locator("svg").count());
  const order = await p.locator(".collection-row .f-nav").allTextContents();
  assert.ok(order.indexOf("Studio") < order.indexOf("Books"));
  await btn("Studio").focus();
  await p.keyboard.press("Shift+F10");
  await menu("Move down").click();
  const reordered = await p.locator(".collection-row .f-nav").allTextContents();
  assert.ok(reordered.indexOf("Books") < reordered.indexOf("Studio"));
  await linkButton(p, "Saved link").dragTo(btn("Tools"));
  await btn("Undo").click();
  await linkButton(p, "Saved link").waitFor();
  await btn("Manage Studio").click();
  await menu("Delete collection").click();
  await btn("Delete collection").click();
  await heading("All Bookmarks");
  await linkButton(p, "Saved link").waitFor();
  await btn("Undo").click();
  await btn("Studio").click();
  await linkButton(p, "Saved link").waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await p.emulateMedia({ colorScheme: "dark" });
  await btn("Open navigation").click();
  await btn("Manage Studio").click();
  await menu("Rename or change icon").click();
  await input.fill("Mobile");
  await btn("Save changes").click();
  await heading("Mobile");
  assert.deepEqual(errors, []);
  await ctx.close();
}
