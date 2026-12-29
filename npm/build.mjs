// Makes dist/ for the npm package from the files in web/, which stay the only copy to edit.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const at = path => new URL(`../${path}`, import.meta.url);
const read = path => readFileSync(at(path), "utf8");

const { version } = JSON.parse(read("package.json"));
for (const page of ["web/index.html", "web/hosting.html", "web/test.html"]) {
  const shown = read(page).match(/class="tag">Boing ([\d.]+)</)?.[1];
  if (shown !== version) throw new Error(`package.json says ${version}, but ${page} says ${shown}. Make them match.`);
}
for (const page of ["README.md", "web/index.html", "web/hosting.html"]) {
  const pinned = [...read(page).matchAll(/npm\/boing-type@([\d.]+)\//g)].map(m => m[1]);
  if (!pinned.length || pinned.some(v => v !== version)) throw new Error(`package.json says ${version}, but the CDN address in ${page} says ${[...new Set(pinned)].join(", ") || "nothing"}. Make them match.`);
}

rmSync(at("dist"), { recursive: true, force: true });
mkdirSync(at("dist"));

// web/boing.js is a plain script, so the package version only needs an export.
writeFileSync(at("dist/boing.js"), `${read("web/boing.js").trimEnd()}\n\nexport { Boing };\n`);

// So does the element, which also has to say where Boing comes from.
writeFileSync(at("dist/boing-text.js"), `import { Boing } from "./boing.js";\n${read("web/boing-text.js").trimEnd()}\n\nexport { BoingText };\n`);

// Bundlers add their own cache code to the font's address, so ours comes off.
const css = read("web/boing.css");
const plain = css.replace(/(Boing-VF\.woff2)\?v=\w+/, "$1");
if (plain === css) throw new Error("The font's address wasn't found in web/boing.css.");
writeFileSync(at("dist/boing.css"), plain);

copyFileSync(at("web/Boing-VF.woff2"), at("dist/Boing-VF.woff2"));
for (const name of ["boing.d.ts", "boing-text.d.ts", "react.js", "react.d.ts"]) copyFileSync(at(`npm/${name}`), at(`dist/${name}`));
console.log(`dist/ is ready: boing-type ${version}`);
