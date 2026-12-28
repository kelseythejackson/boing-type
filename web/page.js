const $ = id => document.getElementById(id);
const WORDS = ["BOING", "GO ON", "JUMPY", "QUICK", "WALTZ", "FEVER", "SHADY", "BOXER", "13579", "24680", "WHAT?!", "(R&B)", '"IT\'S"', "#1-2+3", "A/B:C;", "YES.,"];   // every character appears at least once
let at = 0, out = false, current = WORDS[0];

const fit = () => $("word").parentNode.style.setProperty("--fit", Boing.width(current));
fit();
const word = new Boing($("word"), current);
word.idle = true;

const next = () => WORDS[(at + 1) % WORDS.length];
function label() {
  $("toggle").textContent = out ? "Enter" : "Exit";
  $("morph").textContent = `Morph to ${next()}`;
  $("word-text").textContent = current;
}
$("toggle").onclick = () => { out = !out; out ? word.exit() : word.enter(); label(); };
function change(to) { current = to; out = false; word.morph(to); fit(); label(); }
$("morph").onclick = () => { at = (at + 1) % WORDS.length; change(WORDS[at]); };
$("own").oninput = e => {
  explain($("note"), cannotDraw(e.target.value));
  e.target.value = [...e.target.value.replace(/\s+/g, " ").toUpperCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/–/g, "-")].filter(c => Object.hasOwn(Boing.ADV, c)).join("");
};
$("own-form").onsubmit = e => { e.preventDefault(); $("note").textContent = ""; const text = $("own").value.trim(); if (text) return change(text); $("note").textContent = "Type something first."; $("own").focus(); };
const isOn = id => $(id).getAttribute("aria-checked") === "true", flip = id => $(id).setAttribute("aria-checked", !isOn(id));
$("idle").onclick = () => { flip("idle"); word.idle = isOn("idle"); };

// Pointer response, at most once per frame
let point = null, queued = false;
function respond(p) {
  point = p;
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; word.react(isOn("follow") && !word.still ? point : null); });
}
const stage = $("stage");
stage.onpointermove = stage.onpointerdown = e => respond({ x: e.clientX, y: e.clientY });
stage.onpointerleave = stage.onpointercancel = () => respond(null);
$("follow").onclick = () => { flip("follow"); respond(null); };

// Motion switch follows the system setting until the visitor chooses
const chooseMotion = watchMotion(on => {
  $("motion").setAttribute("aria-checked", on);
  document.documentElement.classList.toggle("still", !on);
  word.still = !on;
  $("idle").disabled = $("follow").disabled = !on;
  respond(null);
});
$("motion").onclick = () => chooseMotion(word.still);

// Axis bench
function axes() {
  const p = $("pill").value, s = $("sqsh").value;
  const css = `"PILL" ${p}, "SQSH" ${s}`;
  $("pill-out").value = p; $("sqsh-out").value = s;
  $("alphabet").style.fontVariationSettings = css;
  $("css").textContent = `font-variation-settings:\n  ${css};`;
}
$("pill").oninput = $("sqsh").oninput = axes;
$("reset").onclick = () => { $("pill").value = $("sqsh").value = 0; axes(); };
axes();

$("rows").innerHTML = [[160, "BOING"], [64, "HAMSTER"], [32, "OQCG EFPR UVYW"], [32, "O0 I1 Z2 S5 G6 B8"]].map(([px, text]) => `<tr><th scope="row">${px} px</th>${
  [0, 100, -100].map(s => `<td><span class="specimen" style='font-size:${px}px;font-variation-settings:"SQSH" ${s}'>${text}</span></td>`).join("")}</tr>`).join("");

// Frame rate, averaged over each second
let frames = 0, since = performance.now();
requestAnimationFrame(function tick(t) {
  frames++;
  if (t - since >= 1000) {
    $("fps").textContent = `${Math.round(frames * 1000 / (t - since))} fps`;
    frames = 0; since = t;
  }
  requestAnimationFrame(tick);
});
