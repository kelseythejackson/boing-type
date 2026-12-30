// The built package, in a page with nothing else on it.
import { expect, test } from "@playwright/test";

const heading = page => page.getByRole("heading");
const shown = page => page.evaluate(() => word.letters.map(l => l.textContent).join(""));
// Makes `word` in the page. The element already says "Hello".
const make = (page, ...args) => page.evaluate(args => { window.word = new Boing(document.getElementById("word"), ...args); }, args);
// Jumps every running, finite animation to its end
const settle = page => page.evaluate(async () => {
  const all = word.el.getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().endTime !== Infinity);
  all.forEach(a => a.finish());
  await Promise.all(all.map(a => a.finished));
});
const axes = (page, i = 0) => page.evaluate(i => {
  const text = getComputedStyle(word.letters[i]).fontVariationSettings;
  return { pill: +text.match(/["']PILL["'] ([-\d.e]+)/)?.[1], squash: +text.match(/["']SQSH["'] ([-\d.e]+)/)?.[1] };
}, i);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/test/blank.html");
  await page.waitForFunction(() => window.Boing);
  await page.evaluate(() => document.fonts.load("80px Boing"));
});

test.describe("text", () => {
  test("starts from the text in the page", async ({ page }) => {
    await make(page);
    expect(await shown(page)).toBe("HELLO");
  });

  test("is read once, as written, and follows the word", async ({ page }) => {
    await make(page);
    await expect(heading(page)).toHaveAccessibleName("Hello");
    await page.evaluate(() => word.morph("Party time"));
    await expect(heading(page)).toHaveAccessibleName("Party time");
    await page.evaluate(() => { word.label = "Party time, everyone"; });
    await expect(heading(page)).toHaveAccessibleName("Party time, everyone");
  });

  test("the earlier markup, with its own hidden copy, is still read once", async ({ page }) => {
    await page.evaluate(() => {
      document.querySelector("h1").innerHTML = '<span style="position: absolute; clip-path: inset(50%)">Hello</span><span class="boing" id="word" aria-hidden="true"></span>';
    });
    await make(page, "HELLO");
    await expect(heading(page)).toHaveAccessibleName("Hello");
  });

  test("a character the font lacks is an error, and leaves the page alone", async ({ page }) => {
    await expect(make(page, "1=1")).rejects.toThrow(/can't show "="/);
    await expect(page.locator("#word")).toHaveText("Hello");
  });

  test("with fallback, it shows as still text", async ({ page }) => {
    await make(page, "Cafø = open", { fallback: true });
    await expect(page.locator("#word .plain")).toHaveText("CAFØ = OPEN");
    await expect(heading(page)).toHaveAccessibleName("Cafø = open");
    await page.evaluate(() => word.morph("Sale"));
    expect(await shown(page)).toBe("SALE");
    await expect(page.locator("#word .plain")).toHaveCount(0);
  });
});

test("accented letters work like the letters under them", async ({ page }) => {
  await make(page, "¿Qué tal, señor?", { start: "open" });
  expect(await page.evaluate(() => word.letters.map(l => l.textContent).join(""))).toBe("¿QUÉ TAL, SEÑOR?");
  await expect(heading(page)).toHaveAccessibleName("¿Qué tal, señor?");
  expect(await page.evaluate(() => [Boing.width("ÀVÉ") === Boing.width("AVE"), Boing.width("e\u0301") === Boing.width("É")])).toEqual([true, true]);
  await page.evaluate(() => word.exit());
  await settle(page);
  expect((await axes(page)).pill).toBe(100);
});

test("every pair of characters is spaced as the font spaces it", async ({ page, browserName }) => {
  // The script carries its own copy of the widths and kerning. Compare it with the browser setting the same text.
  const off = await page.evaluate(() => {
    const chars = Object.keys(Boing.ADV).filter(c => c !== " "), box = document.createElement("div");
    box.style.cssText = "font: 400 1000px Boing; font-kerning: normal; white-space: pre; position: absolute; visibility: hidden";
    const pairs = chars.flatMap(a => chars.map(b => {
      const el = document.createElement("span");
      el.style.position = "absolute"; el.textContent = a + b; box.append(el);
      return [a + b, el];
    }));
    document.body.append(box);
    const differs = (el, em) => Math.abs(el.getBoundingClientRect().width - em * 1000) > 1;
    return pairs.filter(([text, el]) => differs(el, Boing.width(text)))
      .map(([text, el]) => ({ text, unkerned: !differs(el, Boing.ADV[text[0]] + Boing.ADV[text[1]]) }));
  });
  // WebKit leaves out some kerning in plain text: after - and ?, before (, between a mark and € or £,
  // and between a mark and an accented letter, ¿ or ¡.
  // Boing keeps it. Anything other than missing kerning is still a failure.
  const quirk = ({ text, unkerned }) => browserName === "webkit" && unkerned && (/^[-?]|\($/.test(text) || /[€£]/.test(text) || /^[^A-Z0-9À-ÿ][À-ÿ¡¿]$/.test(text));
  expect(off.filter(pair => !quirk(pair)).map(pair => pair.text)).toEqual([]);
});

test("a drawn word is as wide as Boing.width says", async ({ page }) => {
  for (const text of ["WAVY", "TO. LA", "A-B/C", "(R&B)", "1974!?", "50% $9 €8 £7", "@ME*"]) {
    await make(page, text, { still: true });
    const [drawn, said] = await page.evaluate(text => [word.el.getBoundingClientRect().width / 80, Boing.width(text)], text);
    expect(Math.abs(drawn - said), text).toBeLessThan(.01);
  }
});

test.describe("motion", () => {
  test("the entrance moves both axes, then rests", async ({ page }) => {
    await make(page);
    // Hold the first letter partway: a browser that can't animate the axes would jump between the ends
    await page.evaluate(() => { const [a] = word.letters[0].getAnimations(); a.pause(); a.currentTime = 135; });
    const mid = await axes(page);
    expect(mid.pill).toBeGreaterThan(5);
    expect(mid.pill).toBeLessThan(95);
    await settle(page);
    expect(await axes(page)).toEqual({ pill: 0, squash: 0 });
  });

  test("exit closes the letters into pills, and enter opens them", async ({ page }) => {
    await make(page);
    await page.evaluate(() => word.exit());
    await settle(page);
    expect(await axes(page)).toEqual({ pill: 100, squash: 60 });
    await page.evaluate(() => word.enter());
    await settle(page);
    expect(await axes(page)).toEqual({ pill: 0, squash: 0 });
  });

  test("start can skip the entrance or wait as pills", async ({ page }) => {
    await make(page, { start: "open" });
    expect(await axes(page)).toEqual({ pill: 0, squash: 0 });
    await make(page, { start: "closed" });
    expect(await axes(page)).toEqual({ pill: 100, squash: 60 });
    await page.evaluate(() => word.enter());
    await settle(page);
    expect(await axes(page)).toEqual({ pill: 0, squash: 0 });
  });

  test("idle can be turned on and off", async ({ page }) => {
    await make(page, { start: "open", idle: true });
    const names = () => page.evaluate(() => word.letters[0].getAnimations().map(a => a.animationName));
    expect(await names()).toContain("boing-idle");
    await page.evaluate(() => { word.idle = false; });
    expect(await names()).not.toContain("boing-idle");
  });

  test("the letter near the pointer squashes most, then lets go", async ({ page }) => {
    await make(page, { start: "open" });
    await page.evaluate(() => {
      const r = word.letters[1].getBoundingClientRect();
      word.react({ x: r.left + r.width / 2, y: r.top + r.height * .55 });
    });
    await expect.poll(async () => (await axes(page, 1)).squash).toBeGreaterThan(60);
    expect((await axes(page, 4)).squash).toBe(0);
    await page.evaluate(() => word.react(null));
    await expect.poll(async () => (await axes(page, 1)).squash).toBe(0);
  });

  test("many pointer moves in one frame count as one", async ({ page }) => {
    await make(page, { start: "open" });
    expect(await page.evaluate(async () => {
      let measured = 0;
      const slot = word.letters[1].parentNode, measure = slot.getBoundingClientRect.bind(slot), r = measure();
      slot.getBoundingClientRect = () => { measured++; return measure(); };
      for (let i = 0; i < 50; i++) word.react({ x: 0, y: -5000 });
      word.react({ x: r.left + r.width / 2, y: r.top + r.height * .55 });      // the last one wins
      await new Promise(requestAnimationFrame);
      return [measured, +word.letters[1].style.getPropertyValue("--react") > 60];
    })).toEqual([1, true]);
  });

  test("a word can rest in another shape", async ({ page }) => {
    await page.evaluate(() => { const { style } = document.getElementById("word"); style.setProperty("--rest-squash", 30); style.setProperty("--rest-pill", 20); });
    await make(page);
    await settle(page);
    expect(await axes(page)).toEqual({ pill: 20, squash: 30 });
    await page.evaluate(() => word.exit());
    await settle(page);
    expect((await axes(page)).pill).toBe(100);
  });

  test("it pauses off screen", async ({ page }) => {
    await make(page, { start: "open", idle: true });
    const state = () => page.evaluate(() => getComputedStyle(word.letters[0]).animationPlayState);
    await expect.poll(state).toBe("running");
    await page.evaluate(() => { document.querySelector("h1").style.marginTop = "5000px"; });
    await expect.poll(state).toBe("paused");
    await page.evaluate(() => word.el.scrollIntoView());
    await expect.poll(state).toBe("running");
  });
});

test.describe("morph", () => {
  for (const [name, to] of [["same length", "World"], ["longer", "Hello!"], ["shorter", "Hi"], ["a letter to a space", "HE LO"]]) {
    test(name, async ({ page }) => {
      await make(page, { start: "open" });
      await page.evaluate(to => word.morph(to), to);
      expect(await shown(page)).toBe(to.toUpperCase());
      await settle(page);
      expect(await axes(page)).toEqual({ pill: 0, squash: 0 });
    });
  }

  test("letters that already match stay put", async ({ page }) => {
    await make(page, { start: "open" });
    const states = await page.evaluate(() => { word.morph("Hells"); return word.letters.map(l => l.dataset.state); });
    expect(states).toEqual(["open", "open", "open", "open", "out"]);
  });

  test("the last of several quick changes wins", async ({ page }) => {
    await make(page, { start: "open" });
    await page.evaluate(() => Promise.all(["World", "Hi", "There", "Party!"].map(w => word.morph(w))));
    expect(await shown(page)).toBe("PARTY!");
    await expect(heading(page)).toHaveAccessibleName("Party!");
  });

  test("a word it can't show leaves the old one", async ({ page }) => {
    await make(page);
    await expect(page.evaluate(() => word.morph("ø"))).rejects.toThrow(/can't show/);
    expect(await shown(page)).toBe("HELLO");
  });
});

test.describe("less motion", () => {
  test("it follows the device, live", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await make(page, { idle: true });
    const moving = () => page.evaluate(() => word.el.getAnimations({ subtree: true }).length > 0);
    expect(await page.evaluate(() => word.still)).toBe(true);
    expect(await moving()).toBe(false);
    await page.evaluate(() => word.morph("Party"));
    expect(await shown(page)).toBe("PARTY");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect.poll(() => page.evaluate(() => word.still)).toBe(false);
    expect(await moving()).toBe(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => page.evaluate(() => word.still)).toBe(true);
    expect(await moving()).toBe(false);
  });

  test("a word's own setting beats the page's, and the page's beats the device's", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await make(page);
    expect(await page.evaluate(() => {
      const seen = [], look = () => seen.push(word.still);
      Boing.still = false; look();
      word.still = true; look();
      word.still = "auto"; look();
      Boing.still = "auto"; look();
      return seen;
    })).toEqual([false, true, false, true]);
  });

  test("turning motion off halfway lands on the new word", async ({ page }) => {
    await make(page, { fallback: true });
    for (const to of ["World", "Goodbye", "1=1"]) {
      await page.evaluate(to => { word.still = false; word.morph(to); word.still = true; }, to);
      const text = await page.evaluate(() => word.letters.map(l => l.textContent).join("") || word.el.querySelector(".plain").textContent);
      expect(text).toBe(to.toUpperCase());
    }
  });
});

test.describe("cleaning up", () => {
  test("destroy puts plain text back, even halfway through a change", async ({ page }) => {
    await make(page, { idle: true });
    const html = await page.evaluate(async () => {
      const change = word.morph("Goodbye");
      word.destroy();
      await change;
      word.idle = true; word.still = true; word.enter(); word.exit(); word.react({ x: 0, y: 0 }); word.destroy();
      await word.morph("Again");
      return word.el.outerHTML;
    });
    expect(html).toBe('<span class="boing" id="word">Goodbye</span>');
  });

  test("a second Boing on one element replaces the first", async ({ page }) => {
    await make(page);
    await make(page);
    await expect(page.locator("#word .slot")).toHaveCount(5);
    await expect(heading(page)).toHaveAccessibleName("Hello");
  });
});
