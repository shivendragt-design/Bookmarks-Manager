import { linkButton } from "./link-button.mjs";
import assert from "node:assert/strict";
export async function checkCapture(browser, base) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 800 },
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(4500);
  const errors = [];
  context.on("weberror", (e) => errors.push(e.error().message));
  let requests = 0;
  await context.route("**/api/preview", (route) => {
    requests++;
    return route.fulfill({ status: 422 });
  });
  const p = await context.newPage();
  const btn = (name, tab = p) => tab.getByRole("button", { name, exact: true });
  const key = (k) => p.keyboard.press(k);
  const url = p.getByLabel("URL", { exact: true });
  const title = p.getByLabel("Title (optional)");
  const heading = (name) =>
    p.getByRole("heading", { name, exact: true }).waitFor();
  const close = () => p.locator("dialog").waitFor({ state: "detached" });
  async function choose(name) {
    await p.getByRole("combobox", { name: "Collection" }).click();
    await p.getByRole("option", { name, exact: true }).click();
  }
  async function action(name, option) {
    await linkButton(p, name).hover();
    await btn("Actions for " + name).click();
    await p.getByRole("menuitem", { name: option, exact: true }).click();
  }
  await p.goto(new URL("/?collection=books", base).href);
  await btn("Add to Books").waitFor();
  await key("n");
  await heading("Add bookmark");
  await url.fill("https://example.org/type-studies");
  assert.equal(await title.getAttribute("placeholder"), "type studies");
  await title.fill("Type Atlas");
  await key("Control+Enter");
  await close();
  await linkButton(p, "Type Atlas").waitFor();
  await btn("Edit").click();
  await heading("Edit bookmark");
  assert.equal(await title.inputValue(), "Type Atlas");
  await title.fill("Type Archive");
  await key("Escape");
  await close();
  await action("Type Atlas", "Edit bookmark");
  await heading("Edit bookmark");
  await url.fill("https://example.org/new");
  await title.fill("Type Archive");
  await p.locator("dialog").screenshot({ path: "docs/edit-bookmark.png" });
  await btn("Save changes").click();
  await close();
  await p.reload();
  await linkButton(p, "Type Archive").click();
  assert.equal(
    await p.locator("dialog a").getAttribute("href"),
    "https://example.org/new",
  );
  await btn("Edit bookmark").click();
  await title.fill("New edition");
  await key("Meta+Enter");
  await close();
  await linkButton(p, "New edition").waitFor();
  await key("n");
  await url.fill("https://EXAMPLE.org:443/new");
  await p.getByText(/Already in Books/).waitFor();
  await choose("Tools");
  await title.fill("Tools copy");
  await btn("Save").click();
  await close();
  await action("New edition", "Move to…");
  await heading("Move bookmark");
  await choose("Tools");
  assert(await btn("Move").isDisabled());
  await choose("Reading");
  await p.locator("dialog").screenshot({ path: "docs/move-bookmark.png" });
  await btn("Move").click();
  await close();
  await btn("Add to Books").waitFor();
  await btn("Reading").click();
  await linkButton(p, "New edition").waitFor();
  const other = await context.newPage();
  await other.goto(p.url());
  await linkButton(other, "New edition").waitFor();
  await action("New edition", "Edit bookmark");
  await title.fill("Stale draft");
  await linkButton(other, "New edition").click();
  await btn("Edit bookmark", other).click();
  await other.getByLabel("Title (optional)").fill("Latest edition");
  await btn("Save changes", other).click();
  await linkButton(other, "Latest edition").waitFor();
  await btn("Save changes").click();
  await p.getByText(/changed in another tab/).waitFor();
  assert.equal(await title.inputValue(), "Stale draft");
  await key("Escape");
  await close();
  await linkButton(p, "Latest edition").waitFor();
  await btn("Tools").click();
  await linkButton(p, "Tools copy").waitFor();
  await btn("List view").click();
  await p.setViewportSize({ width: 360, height: 640 });
  await p.emulateMedia({ colorScheme: "dark" });
  await btn("Actions for Tools copy").click();
  await p.getByRole("menuitem", { name: "Edit bookmark" }).click();
  await heading("Edit bookmark");
  await title.fill("Mobile edit");
  await btn("Save changes").click();
  await close();
  await p.getByRole("button", { name: /^Mobile edit / }).waitFor();
  assert.equal(requests, 0);
  assert.deepEqual(errors, []);
  await context.close();
}
