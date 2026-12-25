import { chromium } from "playwright";

// The browser only sees an intercepted document at a synthetic origin.
// Never navigate it to a user URL or let it resolve page dependencies.
let busy = false;
export async function snapshot(html: Buffer) {
  if (busy) return;
  busy = true;
  try {
    const browser = await chromium.launch({
      chromiumSandbox: true,
      timeout: 2500,
    });
    try {
      const page = await browser.newPage({
        viewport: { width: 1200, height: 800 },
        javaScriptEnabled: false,
        serviceWorkers: "block",
        offline: true,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(1800);
      const origin = "https://preview.invalid/";
      let served = false;
      await page.route("**/*", (route) => {
        const req = route.request();
        if (served || req.url() !== origin || req.resourceType() !== "document")
          return route.abort();
        served = true;
        return route.fulfill({
          body: html,
          contentType: "text/html; charset=utf-8",
          headers: {
            "Content-Security-Policy":
              "sandbox; default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src data:",
            "X-DNS-Prefetch-Control": "off",
          },
        });
      });
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      const text = (await page.locator("body").innerText()).trim();
      if (
        text.length < 30 ||
        /enable javascript|access denied|verify you are human|checking your browser/i.test(
          text,
        )
      )
        return;
      return await page.screenshot({ animations: "disabled", timeout: 1600 });
    } finally {
      await browser.close();
    }
  } finally {
    busy = false;
  }
}
