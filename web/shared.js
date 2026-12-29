/* Small helpers for the site's pages; Boing itself doesn't need them. */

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

/* Adds letters to the end of a word without closing the rest, as when typing. Returns false if that isn't what changed. */
function addLetters(boing, text) {
  const old = boing.word, next = text.toUpperCase();
  if (next.length <= old.length || !next.startsWith(old) || boing.letters.length !== old.length) return false;
  [...next.slice(old.length)].forEach((ch, i) => {
    const slot = document.createElement("span"), l = document.createElement("span");
    slot.className = "slot"; slot.setAttribute("aria-hidden", "true");
    l.className = "letter"; l.textContent = ch; l.dataset.state = "in"; l.toggleAttribute("data-gap", ch === " ");
    slot.style.setProperty("--adv", Boing.ADV[ch]); slot.style.setProperty("--kern", Boing.kern(next[old.length + i - 1], ch)); l.style.setProperty("--i", i);
    slot.append(l); boing.el.append(slot); boing.letters.push(l);
  });
  boing.word = next; boing.label = text;
  return true;
}

/* Code tabs and copy buttons. Without this script every sample shows, one after another. */
function codePanel() {
  const $ = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll(".code [role=tab]")], copyCode = document.querySelector(".code .copy");
  function openTab(tab) {
    tabs.forEach(t => {
      t.setAttribute("aria-selected", t === tab); t.tabIndex = t === tab ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = t !== tab;
    });
    const row = tab.parentNode, gap = tab.getBoundingClientRect().right - row.getBoundingClientRect().right;
    if (gap > 0 || tab === tabs[0]) row.scrollLeft = gap > 0 ? Math.ceil(row.scrollLeft + gap) : 0;      // on narrow phones, show the whole tab
    copyCode.dataset.copyFrom = tab.id.replace("tab", "sample");
    copyCode.setAttribute("aria-label", `Copy ${tab.textContent}`);
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => openTab(tab);
    tab.onkeydown = e => {
      const to = { ArrowRight: tabs[(i + 1) % tabs.length], ArrowLeft: tabs.at(i - 1), Home: tabs[0], End: tabs.at(-1) }[e.key];
      if (to) { e.preventDefault(); openTab(to); to.focus(); }
    };
  });
  openTab(tabs[0]);
  document.querySelector(".code-bar").hidden = false;

  document.querySelectorAll("[data-copy], [data-copy-from]").forEach(b => {
    const label = b.innerHTML; let back;      // the label is read once, so a second press can't mistake "Copied" for it
    b.onclick = async () => {
      b.style.minWidth = b.offsetWidth + "px"; let msg = "Copied";
      try { await navigator.clipboard.writeText(b.dataset.copy ?? $(b.dataset.copyFrom).textContent); } catch { msg = "Couldn’t copy"; }
      $("status").textContent = msg;
      if (b === copyCode) b.innerHTML = withIcon(msg === "Copied" ? "done" : "fail", msg);
      else b.textContent = msg;
      clearTimeout(back); back = setTimeout(() => { b.innerHTML = label; b.style.minWidth = ""; }, 1400);
    };
  });
}
