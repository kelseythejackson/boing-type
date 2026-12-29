// Never run, only type-checked: the package used the way its docs say, and a few mistakes that must be caught.
import { useRef } from "react";
import { Boing, type BoingOptions } from "boing-type";
import type { BoingText as BoingTextElement } from "boing-type/element";
import { BoingText } from "boing-type/react";

const options: BoingOptions = { idle: true, start: "closed" };
new Boing(document.body, "Hello", options).morph(5);

const el: BoingTextElement = document.createElement("boing-text");
el.word = "Hello";
el.still = "auto";
el.boing?.exit();
// @ts-expect-error: not a way to start
el.start = "later";

export function Page({ name }: { name: string }) {
  const word = useRef<Boing>(null);
  return <>
    <h1><BoingText ref={word} idle start="open" className="big" onClick={() => word.current?.exit()}>Hello {name}</BoingText></h1>
    <BoingText as="h2" still label="Five" style={{ fontSize: 80, "--stagger": "90ms", "--rest-squash": 30 }}>{5}</BoingText>
    {/* @ts-expect-error: idle is on or off */}
    <BoingText idle="yes">Hello</BoingText>
  </>;
}
