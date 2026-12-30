// <boing-text>, in a page with nothing else on it.
import { expect, test } from "@playwright/test";

const heading = page => page.getByRole("heading");
const shown = page => page.evaluate(() => el.boing.letters.map(l => l.textContent).join(""));
const states = page => page.evaluate(() => el.boing.letters.map(l => l.dataset.state));
// Loads a page holding this markup. The element's script comes after it, unless `early` puts a plain script first.
async function open(page, markup, { early = false } = {}) {
  const script = early
    ? `<script src="/web/boing.js"></script><script src="/web/boing-text.js"></script>`
    : `<script type="module">import { Boing } from "/dist/boing.js"; import "/dist/boing-text.js"; window.Boing = Boing;</script>`;
  await page.route("**/element.html", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><title>Element</title><link rel="icon" href="data:,">
    <link rel="stylesheet" href="/dist/boing.css"><style>h1 { font-size: 80px; }</style>${early ? script : ""}<h1>${markup}</h1>${early ? "" : script}` }));
  await page.goto("/element.html");
  await page.evaluate(async () => { window.el = document.querySelector("boing-text"); await document.fonts.load("80px Boing"); });
}

let problems;
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("pageerror", e => problems.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
});
test.afterEach(() => expect(problems).toEqual([]));

for (const early of [false, true]) {
  test(`draws the text inside it, with the script ${early ? "before" : "after"} it`, async ({ page }) => {
    await open(page, "<boing-text>\n  Hello\n  you </boing-text>", { early });
    expect(await shown(page)).toBe("HELLO YOU");
    await expect(heading(page)).toHaveAccessibleName("Hello you");
    const [drawn, said] = await page.evaluate(() => { el.still = true; return [el.getBoundingClientRect().width / 80, el.boing.constructor.width("HELLO YOU")]; });
    expect(Math.abs(drawn - said)).toBeLessThan(.01);
  });
}

test("takes its options from attributes", async ({ page }) => {
  await open(page, `<boing-text word="Party" label="Party time" idle still="false" start="closed">Hello</boing-text>`);
  expect(await shown(page)).toBe("PARTY");
  expect(await states(page)).toEqual(Array(5).fill("closed"));
  await expect(heading(page)).toHaveAccessibleName("Party time");
  const read = () => page.evaluate(() => { Boing.still = true; return [el.boing.idle, el.boing.still, el.still]; });
  expect(await read()).toEqual([true, false, false]);
  await page.evaluate(() => { el.removeAttribute("idle"); el.setAttribute("still", ""); el.removeAttribute("label"); });
  expect(await read()).toEqual([false, true, true]);
  await expect(heading(page)).toHaveAccessibleName("Party");
  await page.evaluate(() => { Boing.still = false; el.removeAttribute("still"); });
  expect(await page.evaluate(() => [el.boing.still, el.still])).toEqual([false, "auto"]);
});

for (const [name, change] of [
  ["its text", to => { el.textContent = to; }],
  ["its word", to => { el.word = to; }],
  ["the word attribute", to => { el.setAttribute("word", to); }]
]) {
  test(`changing ${name} morphs it`, async ({ page }) => {
    await open(page, `<boing-text start="open">Hello</boing-text>`);
    await page.evaluate(() => { window.before = [...el.boing.letters]; });
    await page.evaluate(change, "Hells");
    // The four letters that match stay as they are; only the last one closes
    expect(await states(page)).toEqual(["open", "open", "open", "open", "out"]);
    expect(await page.evaluate(() => el.boing.letters.every((l, i) => l === before[i] && l.isConnected))).toBe(true);
    await expect.poll(() => shown(page)).toBe("HELLS");
    await expect(heading(page)).toHaveAccessibleName("Hells");
    await page.evaluate(change, "Goodbye");
    await expect.poll(() => shown(page)).toBe("GOODBYE");
    await expect(heading(page)).toHaveAccessibleName("Goodbye");
    expect(await page.evaluate(() => el.word)).toBe("Goodbye");
  });
}

test("changing its text to the same word keeps the letters", async ({ page }) => {
  await open(page, "<boing-text>Hello</boing-text>");
  await page.evaluate(() => { el.textContent = "Hello"; });
  expect(await states(page)).toEqual(Array(5).fill("open"));
  await expect(page.locator("boing-text .slot")).toHaveCount(5);
  await expect(heading(page)).toHaveAccessibleName("Hello");
});

test("the last of several quick changes wins", async ({ page }) => {
  await open(page, "<boing-text>Hello</boing-text>");
  await page.evaluate(async () => {
    for (const to of ["World", "Hi", "There"]) { el.textContent = to; await null; el.word = `${to}!`; }
    el.textContent = "Party";
  });
  await expect.poll(() => shown(page)).toBe("PARTY");
  await expect(heading(page)).toHaveAccessibleName("Party");
  await expect(page.locator("boing-text .slot")).toHaveCount(5);
});

test("text Boing can't draw, or none at all, isn't an error", async ({ page }) => {
  await open(page, "<boing-text>Cafø</boing-text>");
  await expect(page.locator("boing-text .plain")).toHaveText("CAFØ");
  await page.evaluate(() => { el.textContent = ""; });
  await expect(page.locator("boing-text")).toHaveText("");
  await page.evaluate(() => { el.textContent = "Tea"; });
  await expect.poll(() => shown(page)).toBe("TEA");
  await page.evaluate(() => { el.textContent = "Olø"; });
  await expect(page.locator("boing-text .plain")).toHaveText("OLØ");
  await page.evaluate(() => { el.textContent = "Olø"; });
  await expect(page.locator("boing-text .plain")).toHaveText("OLØ");
  await expect(heading(page)).toHaveAccessibleName("Olø");
});

test("moving it keeps the letters; taking it out cleans up", async ({ page }) => {
  await open(page, `<boing-text label="Hi there">Hello</boing-text>`);
  expect(await page.evaluate(async () => {
    const first = el.boing;
    document.body.append(el);
    await null;
    const kept = el.boing === first;
    el.remove();
    await null;
    const out = [el.boing, el.innerHTML, el.word];
    el.word = "Party";
    document.querySelector("h1").append(el);
    return [kept, ...out, el.boing !== first];
  })).toEqual([true, null, "Hello", "Hello", true]);
  expect(await shown(page)).toBe("PARTY");
  await expect(heading(page)).toHaveAccessibleName("Hi there");
});

test("one made in script, and a copy of a running one, both work", async ({ page }) => {
  await open(page, "<boing-text>Hello</boing-text>");
  expect(await page.evaluate(() => {
    const made = document.createElement("boing-text");
    made.word = "Made"; made.idle = true;
    const copy = el.cloneNode(true);
    document.body.append(made, copy);
    return [made, copy].map(e => [e.boing.word, e.boing.idle, e.word, e.querySelectorAll(".label").length]);
  })).toEqual([["MADE", true, "Made", 1], ["HELLO", false, "Hello", 1]]);
});
