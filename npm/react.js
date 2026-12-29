"use client";
/*! Boing | Copyright (c) 2026 Kelsey Jackson | MIT license | https://github.com/kelseythejackson/boing-type */
import { Children, createElement, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Boing } from "./boing.js";

// Before the browser paints, so the plain text never flashes. A server has nothing to paint, and older Reacts warn there.
const useBeforePaint = typeof document === "undefined" ? useEffect : useLayoutEffect;

const read = children => Children.toArray(children).map(part => {
  if (typeof part === "object") throw new TypeError("BoingText takes text only, such as <BoingText>Hello</BoingText>, but got an element inside it.");
  return part;
}).join("").replace(/\s+/g, " ").trim();

export const BoingText = forwardRef(function BoingText({ as = "span", children, className, idle = false, still = "auto", start, label, ...rest }, ref) {
  const text = read(children);
  const [first] = useState(text);      // React keeps rendering the first word, so it never touches the letters
  const el = useRef(null), word = useRef(null), shown = useRef(text);

  useBeforePaint(() => {
    const made = word.current = new Boing(el.current, text, { idle, still, start, fallback: true });
    shown.current = text;
    return () => { made.destroy(); word.current = null; };
  }, [as]);
  useImperativeHandle(ref, () => word.current, [as]);
  useBeforePaint(() => {
    if (shown.current !== text) { shown.current = text; word.current.morph(text); }
    word.current.label = label ?? text;      // after morph, which sets it to the word
  }, [as, text, label]);
  useBeforePaint(() => { word.current.idle = idle; }, [as, idle]);
  useBeforePaint(() => { word.current.still = still; }, [as, still]);

  return createElement(as, { ...rest, ref: el, className: className ? `boing ${className}` : "boing" }, first);
});
