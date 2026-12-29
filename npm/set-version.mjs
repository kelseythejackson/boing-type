// Gets every file ready for a release: npm run set-version 0.12.0
// Everything is checked before anything is written, so a mistake leaves the project as it was.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = path => new URL(`../${path}`, import.meta.url);
const files = new Map();      // path -> its new contents
const read = path => files.get(path) ?? readFileSync(at(path), "utf8");
function stop(why) { console.error(`${why}\nNothing was changed.`); process.exit(1); }
// Replaces every match, and insists on how many there are, so a file that has changed shape isn't half updated
function swap(path, pattern, to, count) {
  let n = 0;
  const text = read(path).replace(pattern, (...found) => { n++; return to(...found); });
  if (count ? n !== count : !n) stop(`${path} should have ${count ?? "at least one"} of ${pattern}, but has ${n}.`);
  files.set(path, text);
}

const next = process.argv[2]?.replace(/^v/, "");
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(next)) stop("Give the new version as three numbers, such as: npm run set-version 0.12.0");
const now = JSON.parse(read("package.json")).version;
const [a, b] = [next, now].map(v => v.split(".").map(Number)), i = a.findIndex((n, i) => n !== b[i]);
if (i >= 0 && a[i] < b[i]) stop(`${next} is lower than ${now}, the version now.`);      // the same version is fine: it finishes a half-made change

// The changelog's top entry becomes this release. Running it again on another day corrects the date.
const today = new Date(), date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map(n => String(n).padStart(2, "0")).join("-");
const [top] = read("CHANGELOG.md").match(/^## .*$/m) ?? [""];
if (top !== "## Unreleased" && !top.startsWith(`## ${next} (`)) stop(`CHANGELOG.md needs a "## Unreleased" entry at the top that says what changed. The top entry now is "${top}".`);
const entry = read("CHANGELOG.md").split(/^## .*$/m)[1];
if (!/^- /m.test(entry)) stop("The top entry in CHANGELOG.md doesn't list any changes yet.");
swap("CHANGELOG.md", top, () => `## ${next} (${date})`, 1);

swap("package.json", /^(  "version": ")[^"]+/m, (_, before) => before + next, 1);
swap("package-lock.json", /^(\{\n  "name": "boing-type",\n  "version": ")[^"]+("[\s\S]*?\n    "": \{\n      "name": "boing-type",\n      "version": ")[^"]+/, (_, one, two) => one + next + two + next, 1);
for (const page of readdirSync(at("web/")).filter(f => f.endsWith(".html")).map(f => `web/${f}`)) swap(page, /(class="tag">Boing )[\d.]+/g, (_, before) => before + next, 1);
for (const page of ["README.md", "web/index.html", "web/hosting.html"]) swap(page, /(npm\/boing-type@)[\d.]+(?=\/)/g, (_, before) => before + next);

const changed = [...files].filter(([path, text]) => text !== readFileSync(at(path), "utf8"));
for (const [path, text] of changed) writeFileSync(at(path), text);
console.log(changed.length ? `Set ${next} in:\n${changed.map(([path]) => `  ${path}`).join("\n")}` : `Everything already says ${next}.`);
if (!entry.includes("**Updating:**")) console.log(`\nStill to do: end the ${next} entry in CHANGELOG.md with an **Updating:** note.`);

// The build checks that every version matches, and refreshes the ?v= codes
process.exit(spawnSync(process.execPath, [fileURLToPath(at("npm/build.mjs"))], { stdio: "inherit" }).status ?? 1);
