// The React component, in a real React page running in strict mode, which mounts everything twice.
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { build } from "esbuild";

const heading = page => page.getByRole("heading");
const shown = page => page.evaluate(() => word.current.letters.map(l => l.textContent).join(""));
const states = page => page.evaluate(() => word.current.letters.map(l => l.dataset.state));
let app, problems;

test.beforeAll(async () => {
  const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL("react.app.jsx", import.meta.url))], bundle: true, write: false, format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error" });
  app = outputFiles[0].text;
});
async function open(page, html = "") {
  await page.route("**/app.js", route => route.fulfill({ contentType: "text/javascript", body: app }));
  await page.route("**/react.html", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><title>React</title><link rel="icon" href="data:,">
    <link rel="stylesheet" href="/dist/boing.css"><style>h1 { font-size: 80px; }</style><div id="root">${html}</div><script type="module" src="/app.js"></script>` }));
  await page.goto("/react.html");
  await page.waitForFunction(() => window.word?.current);
}
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("pageerror", e => problems.push(e.message));
  page.on("console", m => m.type() === "error" && problems.push(m.text()));
  await page.emulateMedia({ reducedMotion: "no-preference" });
});
test.afterEach(() => expect(problems).toEqual([]));

for (const [name, html] of [["draws the word once", ""], ["takes over a page made on a server", `<h1><span class="boing">Hello</span></h1>`]]) {
  test(name, async ({ page }) => {
    await open(page, html);
    expect(await shown(page)).toBe("HELLO");
    await expect(page.locator(".slot")).toHaveCount(5);
    await expect(heading(page)).toHaveAccessibleName("Hello");
  });
}

test("changing the text morphs it, in the same letters", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.before = [...word.current.letters]; set({ text: "Hells" }); });
  await expect.poll(() => states(page)).toEqual(["open", "open", "open", "open", "in"]);
  expect(await page.evaluate(() => word.current.letters.every((l, i) => l === before[i] && l.isConnected))).toBe(true);
  await page.evaluate(() => set({ text: ["Good", "bye ", 2] }));
  await expect.poll(() => shown(page)).toBe("GOODBYE 2");
  await expect(heading(page)).toHaveAccessibleName("Goodbye 2");
});

test("props reach the word, and other changes leave it alone", async ({ page }) => {
  await open(page);
  const now = () => page.evaluate(() => [word.current.idle, word.current.still, word.current.el.className, word.current.el.id]);
  await page.evaluate(() => { window.first = word.current; set({ idle: true, still: true, className: "big", id: "hi", label: "Hello, you" }); });
  await expect.poll(now).toEqual([true, true, "boing big", "hi"]);
  await expect(heading(page)).toHaveAccessibleName("Hello, you");
  await page.evaluate(() => set({ idle: false, still: "auto", label: undefined, text: "Party" }));
  await expect.poll(now).toEqual([false, false, "boing big", "hi"]);
  await expect(heading(page)).toHaveAccessibleName("Party");
  expect(await page.evaluate(() => word.current === first)).toBe(true);
});

test("the ref runs the word", async ({ page }) => {
  await open(page);
  await page.evaluate(() => word.current.exit());
  expect(await states(page)).toEqual(Array(5).fill("out"));
  await page.evaluate(() => word.current.enter());
  expect(await states(page)).toEqual(Array(5).fill("in"));
});

test("it can change tag, leave and come back", async ({ page }) => {
  await open(page);
  await page.evaluate(() => set({ text: "World" }));
  await page.evaluate(() => set({ as: "em" }));
  await expect.poll(() => page.evaluate(() => word.current.el.tagName)).toBe("EM");
  expect(await shown(page)).toBe("WORLD");
  await page.evaluate(() => { window.gone = word.current; set({ show: false }); });
  await expect(page.locator(".boing")).toHaveCount(0);
  expect(await page.evaluate(() => [word.current, gone.letters.length])).toEqual([null, 0]);
  await page.evaluate(() => set({ show: true, text: "Back" }));
  await expect.poll(() => page.evaluate(() => word.current?.word)).toBe("BACK");
});

test("text Boing can't draw, or none at all, isn't an error", async ({ page }) => {
  await open(page);
  await page.evaluate(() => set({ text: "Cafø" }));
  await expect(page.locator(".boing .plain")).toHaveText("CAFØ");
  await page.evaluate(() => set({ text: null }));
  await expect(page.locator(".boing")).toHaveText("");
  await page.evaluate(() => set({ text: "Tea" }));
  await expect.poll(() => shown(page)).toBe("TEA");
});
