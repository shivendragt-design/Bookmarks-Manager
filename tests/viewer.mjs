import assert from "node:assert/strict";

export async function checkViewer(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(new URL("/", base).href);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const key = (k) => page.keyboard.press(k);
  const active = page.locator('.slide[aria-hidden="false"]');
  const image = active.locator("img");
  const frame = active.locator(".media-stage");
  const decode = () => image.evaluate((img) => img.decode());
  const source = btn("Kōro Coffee");
  await source.focus();
  await key("Space");
  await decode();
  const original = await image.boundingBox();
  const next = await btn("Next").boundingBox();
  const assertFit = async () => {
    const bounds = await frame.boundingBox(),
      box = await image.boundingBox();
    assert(
      box.width > 100 &&
        box.height > 100 &&
        box.width <= bounds.width + 1 &&
        box.height <= bounds.height + 1,
    );
    assert(
      await image.evaluate(
        (el) =>
          Math.abs(el.width / el.height - el.naturalWidth / el.naturalHeight) <
          0.02,
      ),
    );
  };
  await assertFit();
  await page.screenshot({ path: "docs/viewer.png" });
  await key("z");
  await btn("Fit image").waitFor();
  assert(
    Math.abs((await image.boundingBox()).height - 2 * original.height) < 2,
  );
  const offset = () => frame.evaluate((el) => el.scrollTop);
  const center = await offset();
  assert(center > 0);
  await key("Shift+ArrowDown");
  assert((await offset()) > center);
  await page.mouse.move(680, 380);
  await page.mouse.down();
  await page.mouse.move(680, 510, { steps: 6 });
  await page.mouse.up();
  assert((await offset()) < center);
  await key("ArrowRight");
  await btn("Zoom in").waitFor();
  await decode();
  await assertFit();
  await key("i");
  await active.getByText("1440 × 810 px").waitFor();
  await assertFit();
  assert.deepEqual(await btn("Next").boundingBox(), next);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: "docs/viewer-dark.png" });
  await btn("Zoom in").click();
  assert.equal(await active.locator(".art-info").count(), 0);
  await btn("Fit image").click();
  await active.locator(".art-info").waitFor();
  await btn("Details").click();
  assert.equal(await active.locator(".art-info").count(), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => {
    const strip = document.querySelector(".preview-strip");
    return (
      strip.clientWidth <= 390 &&
      Math.abs(strip.scrollLeft - strip.clientWidth) < 1
    );
  });
  await page.getByRole("heading", { name: "Forma Architecture" }).waitFor();
  await image.waitFor({ state: "visible" });
  await decode();
  await assertFit();
  await key("Escape");
  assert(await source.evaluate((el) => el === document.activeElement));
  await btn("Liquid Chrome").click();
  await btn("Details").click();
  await active.getByText("Motion still").waitFor();
  await decode();
  await assertFit();
  await page.screenshot({ path: "docs/viewer-mobile.png" });
  await key("Escape");
  assert.deepEqual(errors, []);
  await page.close();
}
