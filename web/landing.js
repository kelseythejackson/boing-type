const $ = id => document.getElementById(id);
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", CHARS = LETTERS + `.,:;'"-+/()%$€£@*#!?&`;      // the last three get wide keys
const tidy = text => [...text.replace(/\s+/g, " ").toUpperCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/–/g, "-")].filter(c => Object.hasOwn(Boing.ADV, c)).join("");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const still = () => word.still;
const word = new Boing($("word"), "BOING"), say = new Boing($("say"), "HELLO"), bye = new Boing($("bye"), "BOING");
word.idle = say.idle = bye.idle = true;

/* Letter pit: round bodies with a spring on the font's SQSH axis */
const hero = $("hero"), pit = $("pit");
const PAINT = [0, 1, 2, 3, 4, 5].map(i => `var(--p${i})`);      // colors live in landing.css, for day and night
let bodies = [], W, H, S, cap, mouse = null, raf = 0, quiet = 0, last = 0, n = 0;
function measure() {
  W = hero.clientWidth; H = hero.clientHeight; S = clamp(W * .085, 62, 128);
  const top = document.querySelector(".pitch").getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
  cap = clamp(Math.floor(W * Math.max(120, H - top) * (W < 760 ? .55 : .8) / (S * S * .6)), 16, 60);
  pit.style.fontSize = S + "px";
}
// Small marks sit high or low in their box: [radius, shift up], in em, so they tumble around their own middle
const SMALL = { ".": [.14, .26], ",": [.18, .3], ":": [.24, 0], ";": [.26, .08], "'": [.16, -.21], '"': [.22, -.21], "-": [.17, 0], "*": [.22, -.15] };
const POUR = LETTERS + "!?&#%$€£@";
const radius = ch => S * (SMALL[ch]?.[0] ?? clamp(Boing.ADV[ch] * .52, .3, .46));
function add(ch = POUR[Math.random() * POUR.length | 0], x = rnd(S, W - S), y = -S, vx = rnd(-120, 120), vy = 0) {
  const el = document.createElement("span");
  el.textContent = ch; el.style.color = PAINT[n++ % PAINT.length]; pit.append(el);
  const up = SMALL[ch]?.[1] ?? 0; el.style.padding = `${Math.max(0, -up) * 2}em 0 ${Math.max(0, up) * 2}em`;
  bodies.push({ el, x, y, vx, vy, a: rnd(-.6, .6), w: rnd(-2, 2), r: radius(ch), q: 0, qv: 0, shown: null });
  while (bodies.length > cap) bodies.shift().el.remove();
  wake();
}
// A hit along the letter's height squashes it; a hit from the side makes it tall.
function hit(b, nx, ny, speed) {
  if (speed < 90) return;
  const along = Math.abs(ny * Math.cos(b.a) - nx * Math.sin(b.a));
  b.qv += (along > .7 ? 1 : -1) * Math.min(speed, 1100) * 1.7;
}
function step(dt) {
  for (const b of bodies) {
    b.vy += 2300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    b.qv += (-420 * b.q - 13 * b.qv) * dt; b.q = clamp(b.q + b.qv * dt, -100, 100);
    if (b.x < b.r) { hit(b, 1, 0, -b.vx); b.x = b.r; b.vx = Math.abs(b.vx) * .5; }
    if (b.x > W - b.r) { hit(b, 1, 0, b.vx); b.x = W - b.r; b.vx = -Math.abs(b.vx) * .5; }
    if (b.y > H - b.r) { hit(b, 0, 1, b.vy); b.y = H - b.r; b.vy = b.vy > 110 ? -b.vy * .48 : 0; b.vx *= .985; b.w += (b.vx / b.r - b.w) * .12; }
    if (mouse) {
      const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy) || 1, reach = b.r + S * .42;
      if (d < reach) { const push = reach - d; b.vx += dx / d * push * 26 * dt * 10; b.vy += dy / d * push * 26 * dt * 10; b.qv += push * dt * 60; }
    }
  }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
    if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
    const d = Math.hypot(dx, dy) || .01; if (d >= min) continue;
    const nx = dx / d, ny = dy / d, fix = (min - d) * .42;
    a.x -= nx * fix; a.y -= ny * fix; b.x += nx * fix; b.y += ny * fix;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel < 0) {
      const k = -rel * (rel < -120 ? .68 : .5);
      a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; hit(a, nx, ny, -rel); hit(b, nx, ny, -rel);
    }
    a.vx *= .997; b.vx *= .997; a.w *= .985; b.w *= .985;
  }
}
function draw() {
  for (const b of bodies) {
    b.el.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) rotate(${b.a.toFixed(3)}rad)`;
    const q = Math.round(b.q / 3) * 3;
    if (q !== b.shown) b.el.style.fontVariationSettings = `"PILL" 0, "SQSH" ${b.shown = q}`;
  }
}
function frame(t) {
  const time = Math.min(.034, (t - last) / 1000 || .016); last = t;
  const steps = Math.ceil(time / .0085); for (let i = 0; i < steps; i++) step(time / steps);
  draw();
  const busy = bodies.some(b => Math.abs(b.vx) + Math.abs(b.vy) > 45 || Math.abs(b.q) > 3);
  quiet = busy || mouse ? 0 : quiet + 1;
  raf = quiet < 50 && onscreen ? requestAnimationFrame(frame) : 0;
}
let onscreen = true;
function wake() {
  quiet = 0;
  if (still()) { cancelAnimationFrame(raf); raf = 0; for (let i = 0; i < 500; i++) step(.0085); bodies.forEach(b => b.q = b.qv = 0); draw(); return; }
  if (!raf && onscreen) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
new IntersectionObserver(([e]) => { onscreen = e.isIntersecting; if (onscreen && bodies.length) wake(); }).observe(hero);
const at = e => { const r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
hero.onpointermove = e => { if (still()) return; word.react({ x: e.clientX, y: e.clientY }); if (e.pointerType === "mouse") { mouse = at(e); wake(); } };
hero.onpointerleave = () => { mouse = null; word.react(null); };
hero.onclick = e => {
  if (e.target.closest("a, button")) return;
  const p = at(e), i = word.letters.findIndex(l => l.parentNode.contains(e.target));
  if (i >= 0) return add(word.word[i], p.x, p.y, rnd(-260, 260), -500);
  for (const b of bodies) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < S * 2.6) { const f = 1 - d / (S * 2.6); b.vy -= 1500 * f + 200; b.vx += (b.x - p.x) * 5 * f; b.w += rnd(-8, 8); b.qv += 900 * f; } }
  wake();
};
addEventListener("keydown", e => {
  document.documentElement.classList.add("has-keys");   // phones show the typing switch once a keyboard is used
  if ($("shortcuts").getAttribute("aria-checked") !== "true" || e.metaKey || e.ctrlKey || e.altKey || !onscreen || e.target.matches("input") || e.key.length !== 1 || !tidy(e.key).trim()) return;      // the space bar still scrolls
  if (/['/]/.test(e.key)) e.preventDefault();       // Firefox opens its search bar on these
  add(tidy(e.key));
});
$("shortcuts").onclick = e => {
  const on = e.currentTarget.getAttribute("aria-checked") !== "true";
  e.currentTarget.setAttribute("aria-checked", on);
  $("hint").textContent = on ? "Press almost any key." : "Click the big letters.";
};
function pour(k) { for (let i = 0; i < k; i++) still() ? add() : setTimeout(add, i * 70); }
$("drop").onclick = () => pour(8);
let resize; addEventListener("resize", () => { clearTimeout(resize); resize = setTimeout(() => { const w = W; measure(); if (w !== W) bodies.forEach(b => { b.r = radius(b.el.textContent); b.x *= W / w; }); while (bodies.length > cap) bodies.shift().el.remove(); wake(); }, 150); });

/* Squeeze */
let sq = 0, pl = 0, drag = null, back = 0;
function show() { $("s").value = sq; $("p").value = pl; $("so").textContent = Math.round(sq); $("po").textContent = Math.round(pl);
  $("s").setAttribute("aria-valuetext", Math.round(sq) ? `${Math.abs(Math.round(sq))}% ${sq > 0 ? "squashed" : "stretched"}` : "Normal"); $("p").setAttribute("aria-valuetext", `${Math.round(pl)}%`); $("grab").style.fontVariationSettings = `"PILL" ${clamp(pl, 0, 100)}, "SQSH" ${clamp(sq, -100, 100)}`; }
$("s").oninput = $("p").oninput = () => { cancelAnimationFrame(back); sq = +$("s").value; pl = +$("p").value; show(); };
const g = $("grab");
g.onpointerdown = e => { cancelAnimationFrame(back); g.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, sq, pl }; };
g.onpointermove = e => { if (!drag) return; sq = clamp(drag.sq + (e.clientY - drag.y) * .7, -100, 100); pl = clamp(drag.pl + Math.abs(e.clientX - drag.x) * .35, 0, 100); show(); };
g.onpointerup = g.onpointercancel = () => {
  if (!drag) return; drag = null; let v = 0, t0 = performance.now();
  if (still()) { sq = pl = 0; return show(); }
  (function spring(t) { const dt = clamp((t - t0) / 1000, .001, .03); t0 = t; v += (-520 * sq - 9 * v) * dt; sq += v * dt; pl *= Math.exp(-9 * dt);
    if (Math.abs(sq) + Math.abs(v) / 20 + pl < .8) { sq = pl = 0; return show(); } show(); back = requestAnimationFrame(spring); })(t0);
};

show();

/* Type: added letters pop in one at a time, presets morph */
const fit = w => $("say").parentNode.style.setProperty("--fit", Math.max(2.4, w ? Boing.width(w) : 0));
fit("HELLO");
$("own").oninput = e => {
  explain($("note"), cannotDraw(e.target.value));
  const v = e.target.value = tidy(e.target.value).trimStart(), old = say.typed ?? "";
  say.typed = v; fit(v); tell(v || "HELLO", 700);
  if (!v) return say.morph("HELLO"), fit("HELLO");
  if (old && v.length === old.length + 1 && v.startsWith(old) && say.word === old && say.letters.length === old.length) {
    const slot = document.createElement("span"), l = document.createElement("span");
    slot.className = "slot"; l.className = "letter"; l.textContent = v.at(-1); l.dataset.state = "in"; l.toggleAttribute("data-gap", v.at(-1) === " ");
    slot.style.setProperty("--adv", Boing.ADV[v.at(-1)]); slot.style.setProperty("--kern", Boing.kern(old.at(-1), v.at(-1))); l.style.setProperty("--i", 0);
    slot.append(l); $("say").append(slot); say.letters.push(l); say.word = v;
  } else say.morph(v);
};
// A preset leaves your word in the box; going back to the box, or pressing Enter, shows it again
function mine() { const v = $("own").value; if (v && say.word !== v) { say.typed = v; say.morph(v); fit(v); tell(v); } }
$("own").onfocus = mine;
$("form").onsubmit = e => { e.preventDefault(); mine(); };
document.querySelectorAll("[data-word]").forEach(b => b.onclick = () => { $("note").textContent = ""; say.morph(b.dataset.word); fit(b.dataset.word); tell(b.dataset.word); });

/* Keys */
let audio, telling;
function tell(w, wait = 0) {
  $("say-text").textContent = w.toLowerCase();      // lowercase, so it is read as a word and not spelled out
  clearTimeout(telling); telling = setTimeout(() => $("status").textContent = `The word is now ${w.toLowerCase()}`, wait);
}
const SPOKEN = { ".": "period", ",": "comma", ":": "colon", ";": "semicolon", "'": "apostrophe", '"': "quotation mark", "-": "hyphen", "+": "plus", "/": "slash",
  "(": "left parenthesis", ")": "right parenthesis", "#": "number sign", "!": "exclamation point", "?": "question mark", "&": "ampersand",
  "%": "percent sign", "$": "dollar sign", "€": "euro sign", "£": "pound sign", "@": "at sign", "*": "asterisk" };
const TILES = [0, 1, 2, 3, 4, 5, 6].map(i => [`var(--b${i})`, `var(--f${i})`]);
$("board").innerHTML = [...CHARS].map((c, i) => { const [bg, fg] = TILES[(i * 3 + (i / 9 | 0)) % 7]; return `<button class="key"${SPOKEN[c] ? ` aria-label="${SPOKEN[c]}"` : ""} style="--bg:${bg};--fg:${fg}"><span>${c === "&" ? "&amp;" : c}</span></button>`; }).join("");
$("board").onclick = e => {
  const k = e.target.closest(".key"); if (!k) return;
  k.classList.remove("hit"); const s = k.firstChild; s.style.animation = "none"; s.offsetWidth; s.style.animation = ""; k.classList.add("hit");
  if ($("sound").getAttribute("aria-checked") !== "true") return;
  audio ??= new AudioContext(); const i = CHARS.indexOf(k.textContent) % 36, t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
  const f = 130 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + (i / 5 | 0) / 2.6);
  o.type = "triangle"; o.frequency.setValueAtTime(f * .6, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .07); o.frequency.exponentialRampToValueAtTime(f, t + .22);
  v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.22, t + .015); v.gain.exponentialRampToValueAtTime(.0001, t + .45);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .5);
};
$("board").addEventListener("animationend", e => e.target.parentNode.classList.remove("hit"));
$("sound").onclick = e => e.currentTarget.setAttribute("aria-checked", e.currentTarget.getAttribute("aria-checked") !== "true");

/* Footer word waits as pills, then opens */
bye.exit();
new IntersectionObserver(([e]) => e.isIntersecting ? bye.enter() : bye.exit(), { threshold: .5 }).observe($("bye"));

/* Sample code tabs. Without this script all three samples show, one after another. */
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

function setMotion(on) {
  $("motion").setAttribute("aria-checked", on); document.documentElement.classList.toggle("still", !on);
  [word, say, bye].forEach(b => b.still = !on); if (!on) { bye.enter(); mouse = null; word.react(null); }
}
const chooseMotion = watchMotion(on => { setMotion(on); if (bodies.length) wake(); });
$("motion").onclick = () => chooseMotion(still());
document.fonts.ready.then(() => { measure(); pour(Math.round(cap * .9)); });
