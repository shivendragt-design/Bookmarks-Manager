import assert from "node:assert/strict";
export async function checkGestures(browser, base) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y }],
    });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const dialog = p.locator("dialog.viewer");
  const settled = () =>
    p.waitForFunction(() => {
      const d = document.querySelector("dialog.viewer");
      return d && !d.hasAttribute("data-pulling") && !d.getAnimations().length;
    });
  const open = async () => {
    await btn("Kōro Coffee").tap();
    await settled();
  };
  const pull = async (distance, cancel = false) => {
    await touch("touchStart", 190, 300);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", 190, 300 + (distance * i) / 8);
    await p.waitForFunction(
      (d) =>
        Math.abs(
          document.querySelector("dialog").getBoundingClientRect().top - d,
        ) < 4,
      distance,
    );
    const y = await dialog.evaluate((d) => d.getBoundingClientRect().top);
    assert(
      Math.abs(y - distance) < 4,
      "Tracks finger at " + distance + ", got " + y,
    );
    await touch(cancel ? "touchCancel" : "touchEnd");
  };
  await p.goto(new URL("/", base).href);
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  );
  await open();
  const double = async () => {
    await p.touchscreen.tap(120, 410);
    await p.touchscreen.tap(120, 410);
  };
  await double();
  await btn("Fit image").waitFor();
  const stage = p.locator(".media-stage[data-zoom]");
  assert(
    await stage.evaluate(
      (el) => el.scrollLeft < (el.scrollWidth - el.clientWidth) / 2,
    ),
  );
  await touch("touchStart", 190, 220);
  await touch("touchMove", 190, 550);
  await touch("touchEnd");
  assert(await stage.isVisible());
  await double();
  await btn("Zoom in").waitFor();
  await pull(36);
  await settled();
  await pull(290, true);
  await settled();
  await pull(320);
  await dialog.waitFor({ state: "detached" });
  assert.equal(await p.evaluate(() => scrollY), 0);
  await p.touchscreen.tap(8, 310);
  assert.equal(await p.locator(".drawer,dialog").count(), 0);
  await touch("touchStart", 8, 310);
  for (let x = 24; x <= 310; x += 20) await touch("touchMove", x, 310);
  await touch("touchEnd");
  await btn("Close navigation").waitFor();
  await p.waitForFunction(
    () => !document.querySelector(".drawer").getAnimations().length,
  );
  await btn("Close navigation").tap();
  await p.locator(".drawer").waitFor({ state: "detached" });
  await p.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await open();
  await pull(32);
  await settled();
  await pull(310);
  await dialog.waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  await p.close();
}
