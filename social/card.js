/* Shared by the three share cards. Each card calls play(seconds, draw); draw(t) sets the whole picture for time t,
   so render.mjs can step through it frame by frame and the last frame always meets the first. */
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/* Height of a capital in thousandths of an em at a given SQSH, and the other way round. Measured from the font. */
const tall = s => s > 0 ? 700 - 2.38 * s : 700 - 1.82 * s;
const squashFor = h => clamp(h < 700 ? (700 - h) / 2.38 : (700 - h) / 1.82, -100, 100);

/* Sets a line of Boing letter by letter. y is the baseline. Returns [{ el, x, w }], x being the letter's center. */
function line(parent, text, size, cx, y, color) {
  let x = cx - Boing.width(text) * size / 2;
  return [...text].map((ch, i) => {
    x += Boing.kern(text[i - 1], ch) * size;
    const w = Boing.ADV[ch] * size, el = document.createElement("span");
    el.className = "g"; el.textContent = ch;
    el.style.cssText = `left:${x}px;top:${y - .94 * size}px;width:${w}px;font-size:${size}px;${color ? `color:${color}` : ""}`;
    parent.append(el); x += w;
    return { el, x: x - w / 2, w };
  });
}
const shape = (el, sqsh, pill = 0) =>
  el.style.fontVariationSettings = `"PILL" ${clamp(pill, 0, 100).toFixed(2)}, "SQSH" ${clamp(sqsh, -100, 100).toFixed(2)}`;

function play(seconds, draw) {
  window.card = { seconds, draw };
  window.ready = document.fonts.load('100px "Boing"').then(() => draw(0));
  if (new URLSearchParams(location.search).has("render") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  window.ready.then(() => requestAnimationFrame(function go(ms) { draw(ms / 1000 % seconds); requestAnimationFrame(go); }));
}
