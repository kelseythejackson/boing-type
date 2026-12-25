/*! Boing | Copyright (c) 2026 Kelsey Jackson | MIT license | https://github.com/kelseythejackson/boing-type */
/* Boing runtime: splits a word into letters and runs enter, exit, morph and pointer response. */
class Boing {
  // Advance widths in em. build.sh rewrites this line from the font.
  static ADV = { B: 0.692, O: 0.754, I: 0.304, N: 0.732, G: 0.734, A: 0.766, C: 0.704, D: 0.744, E: 0.624, F: 0.605, H: 0.732, J: 0.62, K: 0.736, L: 0.59, M: 0.896, P: 0.675, Q: 0.762, R: 0.71, S: 0.668, T: 0.654, U: 0.728, V: 0.746, W: 1.052, X: 0.74, Y: 0.726, Z: 0.652, 0: 0.668, 1: 0.433, 2: 0.648, 3: 0.662, 4: 0.718, 5: 0.657, 6: 0.682, 7: 0.634, 8: 0.682, 9: 0.682 };
  // Kerning in thousandths of an em. Splitting a word turns off the font's own, so it is repeated here.
  static KERN = { A: { A: -38, B: -16, C: -44, D: -14, E: -14, F: -12, G: -46, H: -16, I: -20, J: -46, L: -12, M: -18, N: -16, O: -48, P: -12, Q: -50, R: -12, S: -60, T: -104, U: -30, V: -94, W: -88, X: -48, Y: -116, Z: -24, 0: -44, 1: -106, 2: -22, 3: -38, 4: -44, 5: -36, 6: -46, 7: -98, 8: -40, 9: -56 }, B: { A: -46, J: -32, S: -16, T: -56, V: -48, W: -42, X: -52, Y: -70, Z: -20, 1: -62, 2: -20, 3: -26, 4: -18, 5: -12, 7: -54, 9: -12 }, C: { A: -66, C: -36, G: -38, J: -46, O: -38, Q: -42, S: -42, T: -34, U: -22, V: -60, W: -54, X: -70, Y: -68, Z: -36, 0: -36, 1: -48, 2: -34, 3: -40, 4: -32, 5: -40, 6: -38, 7: -36, 8: -30, 9: -34 }, D: { A: -60, J: -46, S: -24, T: -34, V: -56, W: -48, X: -60, Y: -64, Z: -28, 1: -48, 2: -28, 3: -46, 4: -14, 5: -20, 7: -34, 9: -20 }, E: { A: -30, C: -20, G: -22, J: -32, O: -24, Q: -26, S: -36, T: -22, V: -38, W: -34, X: -42, Y: -44, Z: -16, 0: -20, 1: -50, 2: -14, 3: -26, 4: -24, 5: -24, 6: -22, 7: -22, 8: -16, 9: -34 }, F: { A: -92, B: -12, C: -34, G: -32, H: -12, I: -16, J: -92, M: -14, N: -12, O: -32, Q: -36, S: -32, U: -22, V: -28, W: -24, X: -40, Y: -34, Z: -14, 0: -36, 1: -38, 2: -42, 3: -36, 4: -60, 5: -52, 6: -42, 8: -34, 9: -28 }, G: { A: -48, J: -20, S: -18, T: -42, V: -52, W: -44, X: -54, Y: -74, Z: -12, 1: -56, 3: -14, 5: -14, 7: -42, 9: -14 }, H: { A: -16, J: -26, T: -16, V: -14, X: -16, Y: -36, 1: -26, 7: -16 }, I: { A: -20, J: -30, T: -22, V: -18, X: -20, Y: -40, 1: -30, 7: -22 }, J: { A: -22, J: -28, T: -12, V: -20, W: -12, X: -22, Y: -34, 1: -30, 4: -12, 7: -12 }, K: { A: -58, B: -32, C: -60, D: -28, E: -28, F: -26, G: -62, H: -32, I: -34, J: -74, K: -24, L: -26, M: -34, N: -32, O: -62, P: -26, Q: -66, R: -26, S: -76, T: -64, U: -46, V: -80, W: -76, X: -68, Y: -88, Z: -44, 0: -60, 1: -102, 2: -42, 3: -72, 4: -84, 5: -68, 6: -62, 7: -64, 8: -54, 9: -72 }, L: { A: -28, B: -24, C: -54, D: -20, E: -20, F: -18, G: -54, H: -24, I: -28, J: -28, K: -16, L: -18, M: -22, N: -24, O: -54, P: -18, Q: -58, R: -18, S: -46, T: -118, U: -44, V: -108, W: -102, X: -40, Y: -130, Z: -14, 0: -54, 1: -120, 2: -12, 3: -24, 4: -22, 5: -22, 6: -44, 7: -114, 8: -24, 9: -50 }, M: { A: -18, J: -28, T: -12, V: -16, X: -18, Y: -36, 1: -28, 7: -12 }, N: { A: -16, J: -26, T: -16, V: -14, X: -16, Y: -36, 1: -26, 7: -16 }, O: { A: -48, J: -32, T: -22, V: -44, W: -36, X: -46, Y: -54, Z: -14, 1: -36, 2: -16, 3: -32, 7: -22 }, P: { A: -78, C: -12, J: -80, Q: -14, S: -22, T: -24, U: -12, V: -40, W: -34, X: -52, Y: -48, Z: -28, 0: -16, 1: -30, 2: -30, 3: -36, 4: -38, 5: -38, 6: -22, 7: -24, 8: -20, 9: -14 }, Q: { A: -24, J: -36, T: -26, V: -34, W: -26, X: -34, Y: -54, 1: -40, 3: -20, 7: -26 }, R: { A: -54, J: -66, O: -12, Q: -14, S: -24, T: -44, V: -58, W: -52, X: -60, Y: -70, Z: -28, 1: -52, 2: -30, 3: -46, 4: -52, 5: -22, 7: -46, 9: -20 }, S: { A: -50, J: -30, Q: -14, S: -24, T: -36, V: -58, W: -52, X: -60, Y: -68, Z: -22, 1: -50, 2: -20, 3: -24, 4: -14, 5: -20, 7: -36, 9: -20 }, T: { A: -104, B: -16, C: -22, E: -12, G: -22, H: -16, I: -20, J: -114, M: -12, N: -16, O: -22, Q: -26, S: -22, U: -14, V: -20, W: -14, X: -30, Y: -26, 0: -24, 1: -30, 2: -30, 3: -26, 4: -82, 5: -46, 6: -34, 8: -32, 9: -16 }, U: { A: -30, J: -38, T: -14, V: -28, W: -22, X: -30, Y: -38, 1: -34, 3: -16, 4: -14, 7: -14 }, V: { A: -94, B: -14, C: -42, G: -44, H: -14, I: -18, J: -104, M: -16, N: -14, O: -44, Q: -48, S: -44, T: -20, U: -28, V: -36, W: -32, X: -48, Y: -44, Z: -24, 0: -42, 1: -56, 2: -52, 3: -50, 4: -84, 5: -54, 6: -44, 7: -20, 8: -36, 9: -36 }, W: { A: -88, C: -36, G: -36, J: -96, O: -36, Q: -40, S: -36, T: -14, U: -22, V: -32, W: -24, X: -40, Y: -38, Z: -18, 0: -36, 1: -50, 2: -46, 3: -42, 4: -78, 5: -48, 6: -38, 7: -14, 8: -30, 9: -30 }, X: { A: -48, B: -16, C: -44, D: -12, E: -12, G: -46, H: -16, I: -20, J: -64, M: -18, N: -16, O: -46, Q: -50, S: -54, T: -30, U: -30, V: -48, W: -40, X: -58, Y: -54, Z: -36, 0: -44, 1: -66, 2: -34, 3: -62, 4: -76, 5: -56, 6: -46, 7: -32, 8: -38, 9: -46 }, Y: { A: -116, B: -36, C: -54, D: -32, E: -32, F: -30, G: -54, H: -36, I: -40, J: -126, K: -28, L: -30, M: -36, N: -36, O: -54, P: -30, Q: -58, R: -30, S: -50, T: -26, U: -38, V: -44, W: -38, X: -54, Y: -50, Z: -30, 0: -56, 1: -64, 2: -58, 3: -60, 4: -106, 5: -68, 6: -64, 7: -26, 8: -58, 9: -42 }, Z: { A: -24, C: -12, G: -14, J: -24, O: -14, Q: -18, S: -22, V: -24, W: -18, X: -36, Y: -30, 0: -12, 1: -26, 3: -18, 4: -16, 5: -18, 6: -14, 9: -14 }, 0: { A: -44, J: -36, T: -24, V: -42, W: -36, X: -44, Y: -56, Z: -12, 1: -38, 2: -12, 3: -30, 7: -26 }, 1: { A: -14, J: -24, T: -16, V: -12, X: -14, Y: -34, 1: -24, 7: -16 }, 2: { A: -22, J: -22, Q: -12, S: -22, T: -38, V: -56, W: -48, X: -34, Y: -62, 1: -44, 3: -16, 4: -14, 5: -16, 7: -38, 9: -20 }, 3: { A: -40, J: -22, T: -38, V: -38, W: -32, X: -40, Y: -60, 1: -52, 3: -16, 7: -40 }, 4: { A: -44, J: -20, S: -32, T: -86, U: -12, V: -76, W: -70, X: -76, Y: -98, 1: -88, 3: -14, 5: -14, 7: -82, 9: -38 }, 5: { A: -50, J: -22, Q: -12, S: -22, T: -48, V: -56, W: -50, X: -58, Y: -72, Z: -16, 1: -68, 2: -14, 3: -20, 5: -18, 7: -48, 9: -18 }, 6: { A: -46, J: -22, S: -20, T: -42, V: -54, W: -48, X: -56, Y: -76, Z: -14, 1: -58, 2: -12, 3: -18, 5: -18, 7: -42, 9: -16 }, 7: { A: -80, C: -24, G: -24, J: -88, O: -24, Q: -28, S: -22, U: -14, V: -20, W: -14, X: -32, Y: -26, 0: -26, 1: -28, 2: -30, 3: -26, 4: -70, 5: -40, 6: -30, 8: -22, 9: -16 }, 8: { A: -40, J: -22, T: -32, V: -36, W: -30, X: -38, Y: -58, 1: -48, 3: -16, 7: -32 }, 9: { A: -46, J: -46, T: -20, V: -42, W: -34, X: -46, Y: -50, Z: -14, 1: -32, 2: -14, 3: -32, 4: -16, 7: -22 } };

  constructor(el, word) {
    if (!(el instanceof Element)) {
      throw new TypeError(`Boing needs an element to draw in, but got ${el}. Check the id, and that this runs after the HTML is in the page.`);
    }
    this.el = el;
    this.word = Boing.#clean(word);
    this.run = 0;               // cancels older changes when a new action starts
    this.#build();
    new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting)).observe(el);
  }

  // Every word comes through here: lowercase becomes capitals, numbers become text, and anything the font lacks is an error.
  static #clean(text) {
    if (Number.isFinite(text)) text = String(text);
    if (typeof text !== "string" || !text) throw new TypeError(`Boing needs a word, but got ${text === "" ? "an empty string" : text}.`);
    const bad = [...new Set(text)].filter(ch => ![...ch.toUpperCase()].every(c => Object.hasOwn(Boing.ADV, c)));
    if (bad.length) {
      const list = bad.map(ch => (/\s/.test(ch) ? "spaces" : `"${ch}"`)).join(", ");
      throw new RangeError(`Boing can't show ${list} in "${text}". Use A to Z and 0 to 9, one word at a time.`);
    }
    return text.toUpperCase();
  }

  /** Width of a word in em, for fitting it to a space. */
  static width(word) {
    word = Boing.#clean(word);
    return [...word].reduce((sum, ch, i) => sum + Boing.ADV[ch] + Boing.kern(word[i - 1], ch), 0);
  }
  static kern(a, b) { return (Boing.KERN[a]?.[b] ?? 0) / 1000; }

  #build() {
    this.el.replaceChildren();
    this.letters = [...this.word].map((ch, i) => {
      const slot = document.createElement("span");
      const letter = document.createElement("span");
      slot.className = "slot";
      letter.className = "letter";
      letter.style.setProperty("--i", i);
      letter.dataset.state = "in";
      slot.append(letter);
      this.el.append(slot);
      this.#set(letter, ch);
      return letter;
    });
    this.#space();
  }

  #set(letter, ch) {
    letter.textContent = ch;
    letter.parentNode.style.setProperty("--adv", Boing.ADV[ch]);
  }
  // Kern each letter against whichever neighbor is showing right now, even mid-morph.
  #space() {
    this.letters.forEach((l, i) =>
      l.parentNode.style.setProperty("--kern", Boing.kern(this.letters[i - 1]?.textContent, l.textContent)));
  }
  get still() { return this.el.hasAttribute("data-still"); }
  set still(on) {
    this.el.toggleAttribute("data-still", on);
    if (on) this.#finish();
  }
  set idle(on) { this.el.toggleAttribute("data-idle", on); }

  // Settle on the target word at once, whatever was in flight.
  #finish() {
    this.run++;
    if (this.letters.length !== this.word.length) return this.#build();
    this.letters.forEach((l, i) => { if (l.textContent !== this.word[i]) this.#set(l, this.word[i]); });
    this.#space();
  }
  enter() { this.#finish(); this.letters.forEach(l => l.dataset.state = "in"); }
  exit()  { this.#finish(); this.letters.forEach(l => l.dataset.state = "out"); }

  #leave(l) {
    if (l.dataset.state === "out") return;
    l.dataset.state = "out";
    return l.getAnimations().find(a => a.animationName === "boing-exit")?.finished.catch(() => {});
  }

  /**
   * Changes to another word, A-Z and 0-9 only. At the same length, each letter morphs in place and
   * letters that already match stay put. Otherwise the whole word closes and a new one opens.
   */
  async morph(word) {
    word = Boing.#clean(word);     // before anything moves, so a bad word leaves the old one alone
    this.#finish();
    const run = this.run;
    this.word = word;
    if (word.length !== this.letters.length) {
      if (!this.still) await Promise.all(this.letters.map(l => this.#leave(l)));
      if (run === this.run) this.#build();
      return;
    }
    if (this.still) { this.enter(); return; }
    await Promise.all(this.letters.map(async (l, i) => {
      if (l.textContent === word[i] && l.dataset.state === "in") return;
      await this.#leave(l);
      if (run !== this.run) return;
      this.#set(l, word[i]);
      this.#space();
      l.dataset.state = "in";
    }));
  }

  /** Squashes letters near a point. Pass null to release them. */
  react(point, strength = 70) {
    const reach = parseFloat(getComputedStyle(this.el).fontSize) * .9;
    // Read every position first, then write, so the browser lays out once.
    const near = this.letters.map(l => {
      if (!point) return 0;
      const r = l.parentNode.getBoundingClientRect();
      const d = Math.hypot(point.x - (r.left + r.width / 2), (point.y - (r.top + r.height * .55)) * .6);
      return Math.max(0, 1 - d / reach) ** 1.3;
    });
    this.letters.forEach((l, i) => l.style.setProperty("--react", (near[i] * strength).toFixed(1)));
  }
}
