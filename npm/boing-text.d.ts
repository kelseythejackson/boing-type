import type { Boing } from "./boing.js";

/**
 * The `<boing-text>` element. Importing this file defines it.
 * Change its text, or its `word`, and the letters morph. Text Boing can't fully draw shows as still text.
 */
export declare class BoingText extends HTMLElement {
  /** The word as written. Setting it morphs to the new one. */
  get word(): string;
  set word(text: string | number);
  /** What screen readers get. Follows the word unless you set it; set `null` to follow it again. */
  get label(): string;
  set label(text: string | null);
  /** The gentle squash loop. */
  get idle(): boolean;
  set idle(on: boolean);
  /** The motion setting: `true` stops it, `false` keeps it on, and `"auto"` follows `Boing.still`. */
  get still(): boolean | "auto";
  set still(on: boolean | "auto");
  /** How the word first appears. Read once, when the element enters the page. */
  get start(): "enter" | "open" | "closed";
  set start(how: "enter" | "open" | "closed");
  /** The Boing drawing this element, for `enter()`, `exit()`, `react()` and the rest. Null while it's out of the page. */
  get boing(): Boing | null;
}

declare global {
  interface HTMLElementTagNameMap { "boing-text": BoingText }
}
