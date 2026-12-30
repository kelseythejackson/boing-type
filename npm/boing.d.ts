export interface BoingOptions {
  /** Gentle, endless squash and stretch. Default false. */
  idle?: boolean;
  /** `true` turns motion off for this word, `false` keeps it on, and `"auto"` follows `Boing.still`. Default `"auto"`. */
  still?: boolean | "auto";
  /** `"enter"` plays the entrance, `"open"` shows the letters at once, `"closed"` waits as pills for `enter()`. Default `"enter"`. */
  start?: "enter" | "open" | "closed";
  /** What screen readers get, if it should differ from the word. */
  label?: string;
  /** Shows text the font can't fully draw as still text, with a console warning, instead of throwing. Use it for text you don't control. Default false. */
  fallback?: boolean;
}

/** A word or short line set in Boing, split into letters that can enter, exit, idle, morph and respond to a pointer. */
export declare class Boing {
  /**
   * Draws the text already in an element. Give the element the class `boing`.
   * A second Boing on the same element replaces the first.
   * @throws {TypeError} If the element is missing or has no text.
   * @throws {RangeError} If the font can't show a character. The message names it. See the `fallback` option.
   */
  constructor(el: Element, options?: BoingOptions);
  /**
   * Draws a word inside an element, replacing what's there.
   * @param word One line of text, using A to Z, 0 to 9, spaces, `À Á Â Ã Ä Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ù Ú Û Ü` and `. , : ; ' " - + / ( ) # ! ? ¡ ¿ & % $ € £ @ *`. Lowercase shows as capitals, and curly quotes as straight ones.
   */
  constructor(el: Element, word: string | number, options?: BoingOptions);

  /**
   * Motion for every word on the page that hasn't set its own. `true` stops it, `false` allows it even if the device
   * asks for less, and `"auto"` (the default) follows the device. Reads as whether motion is off now.
   */
  static get still(): boolean;
  static set still(on: boolean | "auto");

  /** The element the word is drawn in. */
  readonly el: Element;
  /** The current word in capitals, or the one being morphed to. */
  readonly word: string;
  /** The letter elements, in order. Empty while `fallback` text shows. */
  readonly letters: readonly HTMLSpanElement[];

  /** What screen readers and search engines get. Follows the word; set it after a change to say something else. */
  get label(): string;
  set label(text: string);
  /** Whether this word's motion is off. Set `"auto"` to follow `Boing.still` again. */
  get still(): boolean;
  set still(on: boolean | "auto");
  /** The gentle squash loop. */
  get idle(): boolean;
  set idle(on: boolean);

  /** Stops everything and puts plain text back in the element. Call it when your component unmounts. */
  destroy(): void;
  /** Opens the letters out of their pills. Does nothing if they are already open, so call `exit` first. */
  enter(): void;
  /** Closes the letters into pills. */
  exit(): void;
  /**
   * Changes to other text. At the same length, letters morph in place, and spaces count as letters.
   * Screen readers get the new word too.
   * Boing pauses off screen, so this resolves only once the word has been visible.
   * Rejects, leaving the old word in place, if the font can't show the new one and `fallback` is off.
   */
  morph(word: string | number): Promise<void>;
  /**
   * Squashes the letters near a point. Pass `null` to release them.
   * Takes effect on the next frame, and only the latest call counts, so it's safe to call on every pointer event.
   * @param point Position in the viewport, such as a pointer event's `clientX` and `clientY`.
   * @param strength Squash at the closest letter, up to 100. Default 70.
   */
  react(point: { x: number; y: number } | null, strength?: number): void;

  /** Width of the text in em, for fitting it to a container. */
  static width(word: string | number): number;
  /** Kerning between two characters in em. Give letters as capitals. */
  static kern(a: string | undefined, b: string): number;
  /** Advance widths in em. */
  static readonly ADV: Readonly<Record<string, number>>;
  /** Kerning pairs in thousandths of an em. */
  static readonly KERN: Readonly<Record<string, Readonly<Record<string, number>>>>;
}
