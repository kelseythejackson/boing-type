/* Small helpers for all three pages; Boing itself doesn't need them. */

/* Remembers the Motion switch from page to page. Follows the device until the visitor picks something else. */
function watchMotion(apply) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const saved = () => { try { return localStorage.getItem("boing-motion"); } catch { return null; } };
  let now = null;
  const set = on => { if (on !== now) apply(now = on); };
  const follow = () => set(saved() ? saved() === "on" : !reduce.matches);
  follow();
  reduce.addEventListener("change", follow);
  addEventListener("pageshow", follow);      // the back button can restore a page from before the choice changed
  return on => {
    set(on);
    try {      // choosing what the device already uses goes back to following it
      on === !reduce.matches ? localStorage.removeItem("boing-motion") : localStorage.setItem("boing-motion", on ? "on" : "off");
    } catch {}
  };
}

// Names the characters in some text that Boing can't draw, or returns "" when it can draw them all
function cannotDraw(text) {
  const plain = text.normalize("NFC").toUpperCase().replace(/[‘’“”–]/g, "");
  const odd = [...new Set(plain)].filter(c => !Object.hasOwn(Boing.ADV, c) && !/[\p{M}\p{Cf}\s]/u.test(c));
  return odd.length ? `Boing doesn’t have ${odd.length > 1 ? `${odd.slice(0, -1).join(", ")} or ${odd.at(-1)}` : odd[0]} yet.` : "";
}
// Shows a note, and leaves it up for a moment after typing goes well again so there is time to read it
function explain(el, text) {
  clearTimeout(el.wait);
  if (text) el.textContent = text;
  else el.wait = setTimeout(() => el.textContent = "", 4000);
}

// What a copy button says, with its icon
const ICONS = {
  copy: '<rect x="9" y="3" width="12" height="13" rx="3"/><path d="M5 8a2 2 0 0 0-2 2v8a3 3 0 0 0 3 3h7a2 2 0 0 0 2-2"/>',
  done: '<path d="M4 13l5 5L20 6"/>',
  fail: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const withIcon = (icon, text) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg><span>${text}</span>`;
