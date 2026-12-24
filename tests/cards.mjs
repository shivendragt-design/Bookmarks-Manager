import assert from "node:assert/strict";
import { build } from "esbuild";

export async function checkCards(browser, base) {
  const url = new URL("/", base).href;
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.goto(url);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const tile = btn("Kōro Coffee");
  const more = btn("Actions for Kōro Coffee");
  const menu = p.getByRole("menu");
  const key = (k) => p.keyboard.press(k);
  const closed = () => menu.waitFor({ state: "hidden" });
  await tile.hover();
  const before = await tile.boundingBox();
  await more.click();
  await menu.waitFor();
  await p.waitForTimeout(210);
  await p.screenshot({
    path: "docs/card-actions.png",
    clip: { x: 240, y: 0, width: 675, height: 525 },
  });
  assert.deepEqual(await tile.boundingBox(), before);
  await key("Escape");
  await closed();
  await p.waitForFunction(
    () => document.activeElement?.ariaLabel === "Actions for Kōro Coffee",
  );
  await key("Space");
  await menu.waitFor();
  await key("End");
  await key("Enter");
  await closed();
  assert.equal(
    await p.evaluate(() => navigator.clipboard.readText()),
    "Kōro Coffee",
  );
  await tile.click({ button: "right" });
  await p.getByRole("menuitem", { name: "Copy link" }).click();
  assert.equal(
    await p.evaluate(() => navigator.clipboard.readText()),
    new URL("/art/0.webp", url).href,
  );
  await p.locator(".card-menu").waitFor({ state: "detached" });
  await tile.focus();
  await key("Shift+F10");
  await menu.waitFor();
  assert.equal(
    await p
      .getByRole("menuitem", { name: "Open artwork" })
      .getAttribute("href"),
    "/art/0.webp",
  );
  await key("Escape");
  await closed();
  const source = p.getByRole("link", { name: "Open artwork for Kōro Coffee" });
  await tile.hover();
  const popup = p.waitForEvent("popup");
  await source.click();
  const opened = await popup;
  await opened.waitForLoadState();
  assert.equal(opened.url(), new URL("/art/0.webp", url).href);
  await opened.close();
  await btn("Settings").click();
  await btn("Compact").click();
  assert((await tile.boundingBox()).width < before.width);
  await key("Escape");
  await p.reload();
  assert((await tile.boundingBox()).width < before.width);
  await btn("Settings").click();
  await btn("Large").click();
  assert((await tile.boundingBox()).width > before.width);
  await btn("Standard").click();
  await key("Escape");
  await btn("List view").click();
  await p.getByRole("button", { name: /^Kōro Coffee Branding/ }).hover();
  await more.click();
  await menu.waitFor();
  await key("Escape");
  await closed();
  await btn("Grid view").click();
  await btn("Search").click();
  await tile.hover();
  await more.click();
  await menu.waitFor();
  await key("Escape");
  await closed();
  assert(await p.getByRole("searchbox").isVisible());
  await btn("Close search").click();
  await p.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new DOMException("Blocked", "NotAllowedError");
    };
  });
  await tile.hover();
  await more.click();
  await p.getByRole("menuitem", { name: "Copy title" }).click();
  await p.getByText("Couldn’t copy. Check clipboard access.").waitFor();
  await p.goto("about:blank");
  const bundle = await build({
    stdin: {
      contents: `
 import {createAgent} from "@ui-sdk/react/agent";
 import {createRoot} from "react-dom/client";
 import {Result} from "./src/library/Media";
 window.cardAgent=createAgent();
 createRoot(document.body).render(<Result item={{title:"Kōro Coffee",url:"https://example.org/",kind:"Web",collection:"Inbox"}} open={()=>{}} feedback={()=>{}} />)`,
      loader: "jsx",
      resolveDir: process.cwd(),
    },
    jsx: "automatic",
    define: { "process.env": "{}", "process.env.NODE_ENV": '"production"' },
    bundle: true,
    write: false,
  });
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  await more.waitFor();
  const items = await p.evaluate(() => window.cardAgent.snapshot());

  const action = items.find((item) => item.label === "Actions for Kōro Coffee");
  assert(action?.actions.includes("setOpen"));
  const result = await p.evaluate(
    (ref) =>
      window.cardAgent.act({
        steps: [{ ref, action: "setOpen", args: [true] }],
      }),
    action.ref,
  );
  assert(result.ok, result.error?.message);
  await menu.waitFor();
  assert.deepEqual(errors, []);
  await p.close();

  const t = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  t.setDefaultTimeout(4000);
  await t.goto(url);
  const first = t.locator(".f-tile").first();
  await first.waitFor();
  const cdp = await t.context().newCDPSession(t);
  await t.locator(".card-more").first().tap();
  await t.getByRole("menu").waitFor();
  await t.keyboard.press("Escape");
  await t.getByRole("menu").waitFor({ state: "hidden" });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 94, y: 205 }],
  });
  await t.waitForTimeout(800);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await t.getByRole("menu").waitFor();
  assert.equal(await t.locator("dialog").count(), 0);
  await t.close();
}
