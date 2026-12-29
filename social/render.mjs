/* Renders the cards to MP4, GIF and a still. Needs Google Chrome and ffmpeg.
   node social/render.mjs            all three
   node social/render.mjs 2-melt     just one
   node social/render.mjs dribbble-melt dribbble-cover     the Dribbble pieces, 4:3 at 3200 x 2400
                                     (also dribbble-frames, dribbble-glyphs and dribbble-axes)
   The Behance set is behance-cover and behance-1-melt to behance-7-trampoline; SPECS below lists them all
   CHROME=/path/to/chrome            if Chrome is somewhere else */
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const here = import.meta.dirname, out = join(here, "out"), FPS = 50;      // the GIF keeps every second frame
const names = process.argv.length > 2 ? process.argv.slice(2) : ["1-press", "2-melt", "3-trampoline"];
// Anything not listed here is a 1200 x 630 share card
const DRIBBBLE = { width: 1600, height: 1200, scale: 2 };
const BEHANCE_STILL = { ...DRIBBBLE, scale: 1.75, still: true }, BEHANCE_GIF = { gifOnly: true };
const SPECS = {
  "dribbble-melt": { ...DRIBBBLE, page: "2-melt.html?dribbble&render", gif: false },
  "dribbble-cover": { ...DRIBBBLE, still: true },
  "dribbble-frames": { ...DRIBBBLE, still: true },
  "dribbble-glyphs": { ...DRIBBBLE, still: true },
  "dribbble-axes": { ...DRIBBBLE, still: true },
  // Behance shows images 1400 wide, or 2800 opened up. The numbers are the order on the project page
  "behance-cover": { width: 808, height: 632, scale: 2, still: true },
  "behance-1-melt": { ...BEHANCE_GIF, width: 1600, height: 1200, scale: .875, page: "2-melt.html?dribbble&render" },
  "behance-2-frames": { ...BEHANCE_STILL, page: "dribbble-frames.html?render" },
  "behance-3-axes": { ...BEHANCE_STILL, page: "dribbble-axes.html?render" },
  "behance-4-press": { ...BEHANCE_GIF, scale: 1400 / 1200, page: "1-press.html?render" },
  "behance-5-glyphs": { ...BEHANCE_STILL, page: "dribbble-glyphs.html?render" },
  "behance-6-detail": { ...BEHANCE_STILL },
  "behance-7-trampoline": { ...BEHANCE_GIF, scale: 1400 / 1200, page: "3-trampoline.html?render" },
};
const chromePath = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const work = mkdtempSync(join(tmpdir(), "boing-cards-"));
mkdirSync(out, { recursive: true });

const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(work, "profile")}`,
  "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files", "--force-color-profile=srgb", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
try {
  const port = await new Promise((ok, no) => {
    let log = "";
    chrome.on("error", no); chrome.on("exit", () => no(new Error("Chrome closed early:\n" + log)));
    chrome.stderr.on("data", d => { log += d; const m = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); });
  });
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(ok => ws.onopen = ok);
  let id = 0; const waiting = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data), w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); } };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async expression => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  for (const name of names) {
    const { width = 1200, height = 630, scale = 1, page = name + ".html?render", gif = true, still = false, gifOnly = false } = SPECS[name] ?? {};
    const dir = join(work, name); mkdirSync(dir);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
    await send("Page.navigate", { url: `file://${encodeURI(here)}/${page}` });
    for (let i = 0; !await run(`location.href.endsWith('/${page}') && document.readyState === 'complete' && !!window.ready`); i++) {
      if (i > 100) throw new Error(`${name} did not load`);
      await new Promise(ok => setTimeout(ok, 50));
    }
    await run("window.ready");
    const frames = still ? 1 : Math.round(await run("window.card.seconds") * FPS);
    for (let f = 0; f < frames; f++) {
      await run(`window.card.draw(${f / FPS})`);
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(dir, String(f).padStart(4, "0") + ".png"), Buffer.from(data, "base64"));
    }
    const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "%04d.png"), ...a]);
    if (!gifOnly) copyFileSync(join(dir, "0000.png"), join(out, name + ".png"));
    if (still) { console.log(name, "still"); continue; }
    if (!gifOnly) ff("-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", join(out, name + ".mp4"));
    if (gif) ff("-vf", "fps=25,split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", "-loop", "0", join(out, name + ".gif"));
    if (process.env.SHEET) ff("-vf", "fps=12.5,scale=400:-1,tile=6x13:padding=4", "-frames:v", "1", join(process.env.SHEET, name + "-sheet.png"));
    console.log(name, frames, "frames");
  }
  ws.close();
} finally {
  await new Promise(ok => { if (chrome.exitCode !== null) return ok(); chrome.removeAllListeners("exit"); chrome.once("exit", ok); chrome.kill(); });
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit();      // a leftover Chrome pipe can otherwise keep the script open after everything is written
