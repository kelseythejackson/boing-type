const $ = id => document.getElementById(id);
const VERSION = document.querySelector(".tag").textContent.match(/[\d.]+/)[0];      // the code asks the CDN for this one
const CDN = `https://cdn.jsdelivr.net/npm/boing-type@${VERSION}/dist/`;
const RANGES = ["squash", "pill", "enter", "exit", "stagger", "loop"], COLORS = ["letters", "background"], SWITCHES = ["idle", "pointer"];
const PAIRS = [["#d92408", "#ffbfe1", "Red on pink"], ["#1f2fd0", "#86caff", "Blue on sky"], ["#08744a", "#ffce1f", "Green on yellow"], ["#ffce1f", "#d92408", "Yellow on red"],
  ["#2b0f3a", "#a4efc6", "Plum on mint"], ["#ffbfe1", "#1f2fd0", "Pink on blue"], ["#d92408", "#fff8f2", "Red on cream"]];
const SHOWN = { squash: v => v, pill: v => v, enter: v => `${v} ms`, exit: v => `${v} ms`, stagger: v => `${v} ms`, loop: v => `${(+v).toFixed(1)} s` };
const START = "Boing";      // shows while the box is empty

const isOn = id => $(id).getAttribute("aria-checked") === "true", turn = (id, on) => $(id).setAttribute("aria-checked", on);
// Keeps the case as typed, for screen readers, and drops what Boing can't draw
const tidy = text => [...text.normalize("NFC").replace(/\s+/g, " ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/–/g, "-")].filter(c => Object.hasOwn(Boing.ADV, c.toUpperCase())).join("").trimStart().slice(0, $("text").maxLength);
const text = () => $("text").value.trim() || START;
const changed = id => $(id).value !== $(id).defaultValue;

/* Links: only what differs from the start goes in the address, and anything odd in one is ignored */
function address() {
  const url = new URL(location.href);
  url.search = url.hash = "";
  if ($("text").value.trim()) url.searchParams.set("word", $("text").value.trim());
  for (const id of RANGES) if (changed(id)) url.searchParams.set(id, $(id).value);
  for (const id of COLORS) if (changed(id)) url.searchParams.set(id, $(id).value.slice(1));
  for (const id of SWITCHES) if (!isOn(id)) url.searchParams.set(id, "off");
  return url.href;
}
function load() {
  const link = new URLSearchParams(location.search), typed = (link.get("word") ?? "").slice(0, 200);
  $("text").value = tidy(typed);
  $("note").textContent = cannotDraw(typed);
  for (const id of RANGES) {
    const value = link.get(id);
    $(id).value = value?.trim() && Number.isFinite(+value) ? value : $(id).defaultValue;      // the slider keeps it within its ends
  }
  for (const id of COLORS) $(id).value = /^[\da-f]{6}$/i.test(link.get(id)) ? `#${link.get(id).toLowerCase()}` : $(id).defaultValue;
  for (const id of SWITCHES) turn(id, link.get(id) !== "off");
}
let saving;
function save() {      // browsers limit how often a page may change its address
  clearTimeout(saving);
  saving = setTimeout(() => history.replaceState(null, "", address()), 300);
}

/* Code. Made of [kind, text] pieces, so a word from a link is only ever text */
const wide = () => `min(6rem, ${Math.floor(90 / Boing.width(text()))}vw)`;      // large, but never wider than a phone
const escaped = () => text().replaceAll("&", "&amp;");
const settings = () => [
  ...["enter", "exit", "stagger"].filter(changed).map(id => [`--${id}`, `${$(id).value}ms`]),
  ...(changed("loop") ? [["--loop", `${$("loop").value}s`]] : []),
  ...["squash", "pill"].filter(changed).map(id => [`--rest-${id}`, $(id).value])
];
const open = (name, ...attributes) => [["p", "<"], ["t", name], ...attributes.flatMap(([key, value]) => value === undefined ? [["", " "], ["a", key]] : [["", " "], ["a", key], ["p", "="], ["s", `"${value}"`]]), ["p", ">"]];
const close = name => [["p", "</"], ["t", name], ["p", ">"]];
const css = pairs => pairs.map(([key, value]) => `${key}: ${value}`).join("; ");
const object = pairs => [["", "{{ "], ...pairs.flatMap(([key, value], i) => [["", `${i ? ", " : ""}${key.startsWith("--") ? `"${key}"` : key}: `], ["s", /^-?\d+$/.test(value) ? value : `"${value}"`]]), ["", " }}"]];
const CODE = {
  html() {
    const own = settings();
    return [
      ...open("link", ["rel", "stylesheet"], ["href", `${CDN}boing.css`]), ["", "\n"],
      ...open("script", ["type", "module"], ["src", `${CDN}boing-text.js`]), ...close("script"), ["", "\n\n"],
      ...open("h1", ["style", css([["font-size", wide()], ["color", $("letters").value], ["background", $("background").value]])]), ["", "\n  "],
      ...open("boing-text", ...(isOn("idle") ? [["idle"]] : []), ...(own.length ? [["style", css(own)]] : [])), ["", escaped()], ...close("boing-text"), ["", "\n"], ...close("h1"),
      ...(isOn("pointer") ? [["", "\n\n"], ...open("script"), ["", "\n  "], ["k", "const"], ["", " word = document."], ["t", "querySelector"], ["", "("], ["s", '"boing-text"'], ["", ");\n  word.onpointermove = e => word.boing?."], ["t", "react"], ["", "({ x: e.clientX, y: e.clientY });\n  word.onpointerleave = () => word.boing?."], ["t", "react"], ["", "("], ["k", "null"], ["", ");\n"], ...close("script")] : [])
    ];
  },
  react() {
    const own = settings(), props = [];
    const prop = (...pieces) => props.push([["", "\n        "], ...pieces]);
    if (isOn("idle")) prop(["a", "idle"]);
    if (own.length) prop(["a", "style"], ["p", "="], ...object(own));
    if (isOn("pointer")) {
      prop(["a", "ref"], ["p", "="], ["", "{word}"]);
      prop(["a", "onPointerMove"], ["p", "="], ["", "{e => word.current."], ["t", "react"], ["", "({ x: e.clientX, y: e.clientY })}"]);
      prop(["a", "onPointerLeave"], ["p", "="], ["", "{() => word.current."], ["t", "react"], ["", "("], ["k", "null"], ["", ")}"]);
    }
    const inline = props.length < 2;      // one setting fits beside the name
    return [
      ...(isOn("pointer") ? [["k", "import"], ["", " { useRef } "], ["k", "from"], ["", " "], ["s", '"react"'], ["", ";\n"]] : []),
      ["k", "import"], ["", " "], ["s", '"boing-type/boing.css"'], ["", ";\n"], ["k", "import"], ["", " { BoingText } "], ["k", "from"], ["", " "], ["s", '"boing-type/react"'], ["", ";\n\n"],
      ["k", "export function"], ["", " "], ["t", "Headline"], ["", "() {\n"], ...(isOn("pointer") ? [["", "  "], ["k", "const"], ["", " word = "], ["t", "useRef"], ["", "("], ["k", "null"], ["", ");\n"]] : []),
      ["", "  "], ["k", "return"], ["", " (\n    "], ["p", "<"], ["t", "h1"], ["", " "], ["a", "style"], ["p", "="], ...object([["fontSize", wide()], ["color", $("letters").value], ["background", $("background").value]]), ["p", ">"],
      ["", "\n      "], ["p", "<"], ["t", "BoingText"], ...props.flatMap(p => inline ? [["", " "], ...p.slice(1)] : p), ...(inline ? [] : [["", "\n      "]]), ["p", ">"], ["", escaped()], ...close("BoingText"),
      ["", "\n    "], ...close("h1"), ["", "\n  );\n}"]
    ];
  },
  still() {
    const shape = ["squash", "pill"].some(changed) ? [["font-variation-settings", `'PILL' ${$("pill").value}, 'SQSH' ${$("squash").value}`]] : [];
    return [
      ...open("link", ["rel", "stylesheet"], ["href", `${CDN}boing.css`]), ["", "\n\n"],
      ...open("h1", ["style", css([["font", `400 ${wide()}/1.1 Boing, sans-serif`], ...shape, ["color", $("letters").value], ["background", $("background").value]])]), ["", escaped()], ...close("h1")
    ];
  }
};
function write() {
  for (const [name, make] of Object.entries(CODE)) $(`sample-${name}`).replaceChildren(...make().map(([kind, piece]) => {
    if (!kind) return piece;
    const span = document.createElement("span");
    span.className = kind; span.textContent = piece;
    return span;
  }));
  $("link").dataset.copy = address();
}

/* Preview */
$("pairs").innerHTML = PAIRS.map(([fg, bg, name], i) => `<button type="button" data-pair="${i}" aria-label="${name}" style="--fg:${fg};--bg:${bg}">B</button>`).join("");
load();
const word = new Boing($("word"), text());

// How far apart two colors are, from 1 (the same) to 21 (black on white), as accessibility guidelines measure it
function contrast(a, b) {
  const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + .05) / (low + .05);
}
function show() {
  const [fg, bg] = COLORS.map(id => $(id).value), { style } = word.el;
  $("stage").style.cssText = `color: ${fg}; background: ${bg}`;
  style.setProperty("--fit", Math.max(1.6, Boing.width(text())));
  $("stage").classList.toggle("accents", /[\u0300-\u0308]/.test(text().normalize("NFD")));      // accents above need headroom, even stretched
  for (const id of ["enter", "exit", "stagger"]) style.setProperty(`--${id}`, `${$(id).value}ms`);
  style.setProperty("--loop", `${$("loop").value}s`);
  for (const id of ["squash", "pill"]) style.setProperty(`--rest-${id}`, $(id).value);
  word.idle = isOn("idle");
  if (!isOn("pointer")) word.react(null);
  for (const id of RANGES) { document.querySelector(`output[for=${id}]`).textContent = SHOWN[id]($(id).value); $(id).setAttribute("aria-valuetext", SHOWN[id]($(id).value)); }
  for (const b of $("pairs").children) { const [f, k] = PAIRS[b.dataset.pair]; b.setAttribute("aria-pressed", f === fg && k === bg); }
  $("contrast").textContent = contrast(fg, bg) < 3 ? "These two colors are hard to read together. Try making one much lighter or darker." : "";
  write();
}
let telling;
function say() {
  if (word.label === text()) return;
  if (!addLetters(word, text())) word.morph(text());
  clearTimeout(telling); telling = setTimeout(() => $("status").textContent = `The word is now ${text()}`, 700);
}
let playing = 0;
function replay() {
  if (word.still) return;
  const run = ++playing;
  word.exit();
  setTimeout(() => { if (run === playing) word.enter(); }, +$("exit").value + $("stagger").value * (word.letters.length - 1) + 150);
}
const update = () => { show(); save(); };

$("tools").onsubmit = e => e.preventDefault();
$("text").oninput = e => {
  if (e.isComposing) return;
  explain($("note"), cannotDraw(e.target.value));
  const box = e.target, value = tidy(box.value);
  if (value !== box.value) {      // changing it moves the cursor to the end, so put that back
    const after = box.value.length - box.selectionEnd;
    box.value = value;
    box.setSelectionRange(value.length - after, value.length - after);
  }
  say(); update();
};
for (const id of [...RANGES, ...COLORS]) $(id).oninput = update;
for (const id of ["enter", "exit", "stagger"]) $(id).onchange = replay;      // let go of a timing slider to see it
for (const id of SWITCHES) $(id).onclick = () => { turn(id, !isOn(id)); update(); };
$("pairs").onclick = e => { const pair = PAIRS[e.target.dataset.pair]; if (pair) { COLORS.forEach((id, i) => $(id).value = pair[i]); update(); } };
$("replay").onclick = replay;
$("reset").onclick = () => {      // a new step in the history, so the Back button undoes it
  clearTimeout(saving);
  history.replaceState(null, "", address()); history.pushState(null, "", location.pathname);
  load(); say(); show();
  $("status").textContent = "Back to the start. Your browser’s Back button undoes this.";
};
addEventListener("popstate", () => { clearTimeout(saving); load(); say(); show(); });

const stage = $("stage");
stage.onpointermove = stage.onpointerdown = e => { if (isOn("pointer")) word.react({ x: e.clientX, y: e.clientY }); };
stage.onpointerleave = stage.onpointercancel = () => word.react(null);

const chooseMotion = watchMotion(on => {
  turn("motion", on);
  document.documentElement.classList.toggle("still", !on);
  word.still = !on;
  $("replay").disabled = !on; $("paused").hidden = on;
});
$("motion").onclick = () => chooseMotion(word.still);
codePanel();
show();
