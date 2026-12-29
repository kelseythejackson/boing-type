// Imports the package by name, as a user would. Node has no page, so this also covers server rendering.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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
  assert.throws(() => Boing.width("Hi é"), { name: "RangeError", message: /"é"/ });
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
