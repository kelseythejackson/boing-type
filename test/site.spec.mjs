// The three pages of the website, and the sample code they hand out.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const PAGES = ["index.html", "hosting.html", "test.html", "playground.html"];

// Fails the test on any script error or missing file
test.beforeEach(({ page }) => {
  page.problems = [];
  page.on("pageerror", e => page.problems.push(`error: ${e.message}`));
  page.on("console", m => m.type() === "error" && page.problems.push(`console: ${m.text()}`));
  page.on("response", r => r.status() >= 400 && page.problems.push(`${r.status()}: ${r.url()}`));
});
test.afterEach(({ page }) => expect(page.problems).toEqual([]));

for (const name of PAGES) {
  test(`${name} loads, and its Motion switch works`, async ({ page }) => {
    await page.goto(`/web/${name}`);
    await expect(page.locator("#word .letter").first()).toBeVisible();
    expect(await page.evaluate(async () => (await document.fonts.load("80px Boing")).length)).toBe(1);
    const motion = page.getByRole("switch", { name: "Motion" });
    await expect(motion).toHaveAttribute("aria-checked", "true");
    await motion.click();
    await expect(motion).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("#word")).toHaveAttribute("data-still", "");
  });

  for (const width of [375, 320]) {
    test(`${name} fits a ${width} px phone`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`/web/${name}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}

test("typing a word shows it, and names what Boing can't draw", async ({ page }) => {
  await page.goto("/web/index.html");
  await page.getByLabel("Your text").pressSequentially("Hi=!");
  await expect(page.locator("#note")).toContainText("=");
  await expect.poll(() => page.evaluate(() => say.letters.map(l => l.textContent).join(""))).toBe("HI!");
});

test("every code tab, and Copy, fit on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/web/index.html");
  const row = page.getByRole("tablist"), copy = page.locator(".code .copy");
  for (const tab of await page.getByRole("tab").all()) {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await page.mouse.move(0, 0);      // a hovered button swells past its edges, so measure it at rest
    const past = async (inner, outer) => {
      const [a, b] = await Promise.all([inner.boundingBox(), outer.boundingBox()]);
      return a.x + a.width - (b.x + b.width);
    };
    await expect.poll(() => past(tab, row)).toBeLessThanOrEqual(1);
    await expect.poll(() => past(copy, page.locator(".code-bar"))).toBeLessThanOrEqual(0);
  }
});

for (const [name, selector] of [["index.html", "#sample-cdn"], ["hosting.html", '[data-snippet="cdn"]']]) {
  test(`the CDN sample on ${name} works when pasted into a page`, async ({ page }) => {
    // This version may not be on npm yet, so the CDN's address is answered from dist/
    const types = { css: "text/css", js: "text/javascript", woff2: "font/woff2" };
    await page.route("https://cdn.jsdelivr.net/npm/boing-type@*/**", route => {
      const file = new URL(route.request().url()).pathname.split("/dist/")[1];
      return route.fulfill({ body: readFileSync(new URL(`../dist/${file}`, import.meta.url)), contentType: types[file.split(".").pop()], headers: { "Access-Control-Allow-Origin": "*" } });
    });
    await page.goto(`/web/${name}`);
    const sample = await page.locator(selector).evaluate(el => el.textContent);
    await page.route("**/pasted.html", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><title>Pasted</title><link rel="icon" href="data:,">${sample}` }));
    await page.goto("/pasted.html");
    await expect(page.locator("#hello .letter")).toHaveCount(5);
    await expect(page.getByRole("heading")).toHaveAccessibleName("Hello");
    expect(await page.evaluate(async () => (await document.fonts.load("80px Boing")).length)).toBe(1);
  });
}

test("the element sample on hosting.html works with the files it names", async ({ page }) => {
  await page.goto("/web/hosting.html");
  const sample = await page.locator('[data-snippet="element"]').evaluate(el => el.textContent);
  await page.route("**/pasted.html", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><title>Pasted</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/web/boing.css">${sample.replaceAll("/boing/", "/web/")}` }));
  await page.goto("/pasted.html");
  await expect(page.locator("boing-text .letter")).toHaveCount(5);
  await expect(page.getByRole("heading")).toHaveAccessibleName("Hello");
});
