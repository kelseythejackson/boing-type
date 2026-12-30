// The playground: its controls, the code it hands out, and its links.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { build } from "esbuild";

const SET = "?word=R%26B%20%2450!&squash=30&pill=20&stagger=90&loop=4&letters=1f2fd0&background=86caff";
const letters = page => page.evaluate(() => word.letters.map(l => l.textContent).join(""));
const code = (page, name) => page.locator(`#sample-${name}`).evaluate(el => el.textContent);
const blue = "rgb(31, 47, 208)", sky = "rgb(134, 202, 255)";
let problems;

test.beforeEach(({ page }) => { problems = []; page.on("pageerror", e => problems.push(e.message)); });
test.afterEach(() => expect(problems).toEqual([]));

// Opens some markup as its own page. The CDN's address is answered from dist/, since this version may not be on npm yet
async function paste(page, html) {
  const types = { css: "text/css", js: "text/javascript", woff2: "font/woff2" };
  await page.route("https://cdn.jsdelivr.net/npm/boing-type@*/**", route => {
    const file = new URL(route.request().url()).pathname.split("/dist/")[1];
    return route.fulfill({ body: readFileSync(new URL(`../dist/${file}`, import.meta.url)), contentType: types[file.split(".").pop()], headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.route("**/pasted.html", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><title>Pasted</title><link rel="icon" href="data:,">${html}` }));
  await page.goto("/pasted.html");
}
async function matchesSettings(page) {
  await expect(page.locator(".letter")).toHaveCount(8);
  const h1 = page.getByRole("heading");
  await expect(h1).toHaveAccessibleName("R&B $50!");
  await expect(h1).toHaveCSS("color", blue);
  await expect(h1).toHaveCSS("background-color", sky);
  const style = await page.locator(".letter").first().evaluate(l => { const s = getComputedStyle(l); return ["--stagger", "--loop"].map(name => s.getPropertyValue(name).trim()); });
  expect(style).toEqual(["90ms", "4s"]);
  // Wide enough to hold the word at its largest, and never wider than a phone
  await page.setViewportSize({ width: 320, height: 600 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);      // the letters take a moment to resize
  const box = await page.locator(".letter").nth(2).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => page.locator(".letter").nth(2).evaluate(l => +l.style.getPropertyValue("--react"))).toBeGreaterThan(20);
}

test("the HTML works when pasted into a page", async ({ page }) => {
  await page.goto(`/web/playground.html${SET}`);
  await paste(page, await code(page, "html"));
  await matchesSettings(page);
});

test("the React code builds and works", async ({ page }) => {
  await page.goto(`/web/playground.html${SET}`);
  const jsx = (await code(page, "react")).replace('import "boing-type/boing.css";', "");      // the page links it instead
  const { outputFiles } = await build({ stdin: { contents: `${jsx}\nimport { createRoot } from "react-dom/client"; createRoot(document.getElementById("root")).render(<Headline />);`, loader: "jsx", resolveDir: fileURLToPath(new URL("..", import.meta.url)) },
    bundle: true, write: false, format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error" });
  await page.route("**/app.js", route => route.fulfill({ contentType: "text/javascript", body: outputFiles[0].text }));
  await paste(page, '<link rel="stylesheet" href="/dist/boing.css"><div id="root"></div><script type="module" src="/app.js"></script>');
  await matchesSettings(page);
});

test("the still code shows the same shape", async ({ page }) => {
  await page.goto(`/web/playground.html${SET}`);
  await paste(page, await code(page, "still"));
  const h1 = page.getByRole("heading");
  await expect(h1).toHaveText("R&B $50!");
  await expect(h1).toHaveCSS("color", blue);
  expect((await h1.evaluate(el => getComputedStyle(el).fontVariationSettings)).match(/-?[\d.]+/g).map(Number)).toEqual([20, 30]);
});

test("a link brings back the word and every setting", async ({ page }) => {
  await page.goto("/web/playground.html");
  await page.getByLabel("Your text").fill("Party on");
  await page.locator("#squash").fill("-40");
  await page.getByLabel("Closing").fill("500");
  await page.getByRole("button", { name: "Pink on blue" }).click();
  await page.getByRole("switch", { name: "Idle bounce" }).click();
  await expect(page).toHaveURL(/word=Party\+on&squash=-40&exit=500&letters=ffbfe1&background=1f2fd0&idle=off$/);
  const link = await page.locator("#link").getAttribute("data-copy"), before = await code(page, "html");
  expect(link).toBe(page.url());
  await page.goto("/web/index.html");
  await page.goto(link);
  expect(await letters(page)).toBe("PARTY ON");
  await expect(page.getByLabel("Your text")).toHaveValue("Party on");
  await expect(page.getByRole("button", { name: "Pink on blue" })).toHaveAttribute("aria-pressed", "true");
  expect(await code(page, "html")).toBe(before);
});

test("odd links are harmless", async ({ page }) => {
  await page.goto(`/web/playground.html?word=${encodeURIComponent('<img src=x onerror=alert(1)>ø')}&squash=9999&pill=abc&enter=&letters=red&background=%22%3E&idle=maybe`);
  expect(await letters(page)).toBe("IMG SRCX ONERRORALERT(1)".slice(0, 24));
  await expect(page.locator("#note")).toContainText("Boing doesn’t have");
  await expect(page.locator(".bench img")).toHaveCount(0);
  expect(await page.evaluate(() => ["squash", "pill", "enter", "letters", "background"].map(id => document.getElementById(id).value))).toEqual(["100", "0", "600", "#d92408", "#ffbfe1"]);
});

test("typing adds letters without closing the word", async ({ page }) => {
  await page.goto("/web/playground.html?word=Go");
  await page.evaluate(() => { window.first = word.letters[0]; });
  await page.getByLabel("Your text").evaluate(box => { box.focus(); box.setSelectionRange(2, 2); });
  await page.getByLabel("Your text").pressSequentially(" on=!");
  await expect.poll(() => letters(page)).toBe("GO ON!");
  expect(await page.evaluate(() => word.letters[0] === first && first.isConnected && word.label)).toBe("Go on!");
  await expect(page.locator("#note")).toContainText("=");
  await expect(page.locator("#word .slot")).toHaveCount(6);
  // A character it can't draw, typed in the middle, leaves the cursor there
  expect(await page.getByLabel("Your text").evaluate(box => { box.setRangeText("=", 2, 2, "end"); box.dispatchEvent(new Event("input")); return [box.value, box.selectionStart]; })).toEqual(["Go on!", 2]);
});

test("Start over can be undone with Back", async ({ page }) => {
  await page.goto(`/web/playground.html${SET}`);
  await page.getByRole("button", { name: "Start over" }).click();
  await expect.poll(() => letters(page)).toBe("BOING");
  expect(new URL(page.url()).search).toBe("");
  await page.goBack();
  await expect.poll(() => letters(page)).toBe("R&B $50!");
  await expect(page.locator("#pill")).toHaveValue("20");
});

test("Replay closes the word and opens it again", async ({ page }) => {
  await page.goto("/web/playground.html");
  const states = () => page.evaluate(() => [...new Set(word.letters.map(l => l.dataset.state))].join());
  await page.getByRole("button", { name: "Replay" }).click();
  expect(await states()).toBe("out");
  await expect.poll(states).toBe("in");
  await page.getByRole("switch", { name: "Motion" }).click();
  await expect(page.getByRole("button", { name: "Replay" })).toBeDisabled();
  await expect(page.locator("#paused")).toBeVisible();
});

test("colors that are hard to read together get a warning", async ({ page }) => {
  await page.goto("/web/playground.html?letters=ffbfe1&background=fff8f2");
  await expect(page.locator("#contrast")).toContainText("hard to read");
  for (const pair of await page.locator("#pairs button").all()) { await pair.click(); await expect(page.locator("#contrast")).toBeEmpty(); }
});
