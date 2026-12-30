// Gathers what a GitHub release offers: node npm/release-files.mjs boing-type-0.12.0.tgz
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const tgz = process.argv[2];
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!tgz || basename(tgz) !== `boing-type-${version}.tgz`) throw new Error(`Expected boing-type-${version}.tgz, got ${tgz}.`);
const hash = (path, kind, as) => createHash(kind).update(readFileSync(path)).digest(as);

rmSync("release", { recursive: true, force: true });
mkdirSync("release/Boing", { recursive: true });

// The zip is for self-hosting, so it takes web/: the ?v= code in that boing.css matches the guide's preload line
for (const name of ["Boing-VF.woff2", "Boing-VF.ttf", "boing.css", "boing.js", "boing-text.js"]) copyFileSync(`web/${name}`, `release/Boing/${name}`);
for (const name of ["OFL.txt", "LICENSE-MIT.txt"]) copyFileSync(name, `release/Boing/${name}`);
execFileSync("zip", ["-qrX", "Boing.zip", "Boing"], { cwd: "release" });
rmSync("release/Boing", { recursive: true });

for (const name of ["Boing-VF.ttf", "Boing-VF.woff2"]) copyFileSync(`web/${name}`, `release/${name}`);
copyFileSync(tgz, `release/${basename(tgz)}`);

// Codes for integrity="", keyed by each file's address on jsDelivr
const sri = Object.fromEntries(["boing.css", "boing.js", "boing-text.js"].map(name =>
  [`https://cdn.jsdelivr.net/npm/boing-type@${version}/dist/${name}`, `sha384-${hash(`dist/${name}`, "sha384", "base64")}`]));
writeFileSync("release/integrity.json", `${JSON.stringify(sri, null, 2)}\n`);

const files = readdirSync("release").sort();
writeFileSync("release/SHA256SUMS", files.map(name => `${hash(`release/${name}`, "sha256", "hex")}  ${name}\n`).join(""));
console.log([...files, "SHA256SUMS"].join("\n"));
