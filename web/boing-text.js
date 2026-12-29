/*! Boing | Copyright (c) 2026 Kelsey Jackson | MIT license | https://github.com/kelseythejackson/boing-type */
/* <boing-text>Hello</boing-text>: a word that animates without any script of your own. Needs boing.js and boing.css. */
class BoingText extends (globalThis.HTMLElement ?? class {}) {      // a server has no HTMLElement
  static observedAttributes = ["word", "label", "idle", "still"];
  #boing = null;
  #text;            // the word as written; undefined until the first start
  #label;           // the hidden copy Boing keeps for screen readers
  #watch;

  /** The Boing drawing this element, for enter(), exit(), react() and the rest. Null while it's out of the page. */
  get boing() { return this.#boing; }

  get word() { return this.#text ?? this.getAttribute("word") ?? BoingText.#tidy(this.textContent); }
  set word(text) { this.setAttribute("word", text ?? ""); }
  get label() { return this.getAttribute("label") ?? this.word; }
  set label(text) { text == null ? this.removeAttribute("label") : this.setAttribute("label", text); }
  get idle() { return this.hasAttribute("idle"); }
  set idle(on) { this.toggleAttribute("idle", on === "" || !!on); }
  /** What was asked for: true, false or "auto". Whether motion is off right now is `boing.still`. */
  get still() { return { "": true, true: true, false: false }[this.getAttribute("still")] ?? "auto"; }
  set still(on) { this.setAttribute("still", on ?? "auto"); }
  get start() { return this.getAttribute("start") ?? "enter"; }
  set start(how) { this.setAttribute("start", how); }

  connectedCallback() {
    if (this.#boing) return;      // only moved within the page
    // While the page is still arriving, the text may not be here yet
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => this.#begin(), { once: true });
    else this.#begin();
  }
  disconnectedCallback() {
    // Moving an element removes it and adds it back at once, so wait to see if it returns
    queueMicrotask(() => { if (!this.isConnected) this.#end(); });
  }
  attributeChangedCallback(name) {
    if (name === "word" && this.#text !== undefined) return this.#change(this.getAttribute("word") ?? "");
    if (!this.#boing) return;
    if (name === "label") this.#boing.label = this.label;
    if (name === "idle") this.#boing.idle = this.idle;
    if (name === "still") this.#boing.still = this.still;
  }

  #begin() {
    if (this.#boing || !this.isConnected) return;
    // Settings a framework made before this script loaded sit on top of the real ones, so apply them again
    for (const name of ["word", "label", "idle", "still", "start"]) {
      if (Object.hasOwn(this, name)) { const value = this[name]; delete this[name]; this[name] = value; }
    }
    // The first time, the word attribute wins. A copy of a running element has our letters in it, so read its label.
    const copy = this.querySelector(":scope > .label");
    const word = this.#text === undefined ? this.getAttribute("word") : null;
    const text = BoingText.#tidy(word ?? (copy ?? this).textContent);
    const { idle, still, start } = this;
    this.#boing = new Boing(this, text, { idle, still, start, fallback: true });
    this.#text = text;
    this.#boing.label = this.label;
    this.#label = this.firstChild;
    this.#watch ??= new MutationObserver(() => this.#look());
    this.#watch.observe(this, { childList: true });
  }
  #end() {
    if (!this.#boing) return;
    this.#watch.disconnect();
    this.#boing.destroy();
    this.#boing = null;
    this.textContent = this.#text;      // the label may say something else
  }

  // Boing's own children are three kinds of span. Anything else came from the page, and is the new word.
  #look() {
    if (!this.#boing) return;
    const theirs = [...this.childNodes].filter(n => n.nodeType !== Node.COMMENT_NODE && !/^(label|slot|plain)$/.test(n.className));
    if (theirs.length || this.#label.parentNode !== this) this.#change(theirs.map(n => n.textContent).join(""));
  }
  #change(text) {
    text = BoingText.#tidy(text);
    const same = text === this.#text;
    this.#text = text;
    if (!this.#boing) { this.textContent = text; return; }
    if (this.#label.parentNode !== this || this.children.length !== this.childNodes.length) {
      // The page's text took the letters' place. Put them back, so they can morph into it.
      const { letters } = this.#boing;
      for (const l of letters) if (l.dataset.state === "in") l.dataset.state = "open";      // or they'd enter again
      this.replaceChildren(this.#label, ...letters.map(l => l.parentNode));
      if (same && !letters.length) this.#boing.morph(text);
    }
    if (!same) this.#boing.morph(text);
    this.#boing.label = this.label;
    this.#watch.takeRecords();
  }
  static #tidy(text) { return text.replace(/\s+/g, " ").trim(); }
}
if (globalThis.customElements && !customElements.get("boing-text")) customElements.define("boing-text", BoingText);
