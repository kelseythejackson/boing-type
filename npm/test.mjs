// Imports the package by name, as a user would. Node has no page, so this also covers server rendering.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Boing } from "boing-type";
import "boing-type/element";
import { BoingText } from "boing-type/react";

const file = path => fileURLToPath(import.meta.resolve(path));

test("measures words, with kerning", () => {
  assert.equal(Boing.width("wavy"), Boing.width("WAVY"));
  assert.ok(Boing.width("AV") < Boing.width("A") + Boing.width("V"));
  assert.equal(Boing.width(42), Boing.width("42"));
});

test("names characters it can't show", () => {
  assert.throws(() => Boing.width("1=1"), { name: "RangeError", message: /"="/ });
  assert.throws(() => Boing.width("Hi ø"), { name: "RangeError", message: /"ø"/ });
});

test("takes punctuation", () => {
  for (const mark of `.,:;'"-+/()#!?&%$€£@*`) assert.ok(Boing.width(mark) > 0, mark);
  assert.ok(Boing.width("T.") < Boing.width("T") + Boing.width("."));
  assert.equal(Boing.width("it’s"), Boing.width("IT'S"));
  assert.equal(Boing.width("“Hi”"), Boing.width('"HI"'));
});

test("takes spaces", () => {
  assert.ok(Boing.ADV[" "] > 0);
  const parts = Boing.width("HI") + Boing.ADV[" "] + Boing.width("THERE");
  assert.ok(Math.abs(Boing.width("HI THERE") - parts) < 1e-9);      // sums of decimals can differ in the last digit
  assert.equal(Boing.width("GO\nON"), Boing.width("GO ON"));
});

test("importing touches nothing in the page", () => {
  assert.equal(Boing.still, false);
});

test("React sends the plain word from a server", () => {
  const html = renderToString(createElement(BoingText, { as: "b", id: "hi", className: "big", idle: true }, "Hello ", 5));
  assert.equal(html, '<b id="hi" class="boing big">Hello 5</b>');
  assert.throws(() => renderToString(createElement(BoingText, null, createElement("i"))), /text only/);
});

test("the stylesheet's font is in the package", () => {
  const url = readFileSync(file("boing-type/boing.css"), "utf8").match(/url\("(.+?)"\)/)[1];
  assert.ok(existsSync(file(`boing-type/${url}`)), url);
});

test("types list the same members as the class", () => {
  const types = readFileSync(new URL("../dist/boing.d.ts", import.meta.url), "utf8");
  const typed = re => new Set([...types.matchAll(re)].map(m => m[1]));
  const own = (o, skip) => new Set(Object.getOwnPropertyNames(o).filter(n => !skip.includes(n)));
  assert.deepEqual([...own(Boing, ["length", "name", "prototype"])].sort(), [...typed(/^  static (?:readonly |[gs]et )?(\w+)/gm)].sort());
  assert.deepEqual([...own(Boing.prototype, ["constructor"])].sort(), [...typed(/^  (?:[gs]et )?(?!constructor|static|readonly)(\w+)\(/gm)].sort());
});

test("set-version updates every file, or none", t => {
  const root = fileURLToPath(new URL("..", import.meta.url)), copy = mkdtempSync(join(tmpdir(), "boing-version-"));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  const files = ["package.json", "package-lock.json", "README.md", "CHANGELOG.md", "web/index.html", "web/hosting.html", "web/test.html", "web/playground.html"];
  for (const path of ["npm", "web", ...files.slice(0, 4)]) cpSync(join(root, path), join(copy, path), { recursive: true });
  const read = path => readFileSync(join(copy, path), "utf8"), all = () => files.map(read).join("\n");
  const run = version => spawnSync(process.execPath, [join(copy, "npm/set-version.mjs"), ...version ? [version] : []], { encoding: "utf8" });
  const log = entry => writeFileSync(join(copy, "CHANGELOG.md"), `# Changelog\n\n${entry}## 0.1.0 (2020-01-01)\n\n- Old.\n`);
  const refuses = (version, why) => { const before = all(), { status, stderr } = run(version); assert.equal(status, 1); assert.match(stderr, why); assert.equal(all(), before); };

  log("");
  refuses("99.0.0", /needs a "## Unreleased" entry/);
  log("## Unreleased\n\n");
  refuses("99.0.0", /doesn't list any changes/);
  log("## Unreleased\n\n- New.\n\n");
  for (const version of [undefined, "99", "99.0", "99.0.0-beta", "next"]) refuses(version, /three numbers/);
  refuses("0.0.1", /lower than/);

  const { status, stdout, stderr } = run("99.0.0");      // ends with the build, which fails if any version differs
  assert.equal(status, 0, stderr);
  assert.match(stdout, /Updating/);
  assert.match(read("CHANGELOG.md"), /^## 99\.0\.0 \(\d{4}-\d\d-\d\d\)$/m);
  assert.match(read("CHANGELOG.md"), /## 0\.1\.0 \(2020-01-01\)/);
  const lock = JSON.parse(read("package-lock.json"));
  assert.deepEqual([lock.version, lock.packages[""].version, JSON.parse(read("package.json")).version], ["99.0.0", "99.0.0", "99.0.0"]);
  assert.equal(lock.packages["node_modules/react"].version, JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")).packages["node_modules/react"].version);
  const done = all();
  assert.match(run("99.0.0").stdout, /already says/);
  assert.equal(all(), done);
});
