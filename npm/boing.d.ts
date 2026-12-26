/** A word set in Boing, split into letters that can enter, exit, idle, morph and respond to a pointer. */
export declare class Boing {
  /**
   * Draws a word inside an element, replacing what's there. Give the element the class `boing`.
   * @param word One word, using A to Z, 0 to 9 and `. , : ; ' " - + / ( ) # ! ? &`. Lowercase shows as capitals, and curly quotes as straight ones.
   * @throws {TypeError} If the element is missing or there is no word.
   * @throws {RangeError} If the font can't show a character. The message names it.
   */
  constructor(el: Element, word: string | number);

  /** The element the word is drawn in. */
  readonly el: Element;
  /** The current word in capitals, or the one being morphed to. */
  readonly word: string;
  /** The letter elements, in order. */
  readonly letters: readonly HTMLSpanElement[];

  /** Turns all motion off. Set it from `prefers-reduced-motion`. */
  get still(): boolean;
  set still(on: boolean);
  /** Turns the gentle squash loop on or off. */
  set idle(on: boolean);

  /** Opens the letters out of their pills. */
  enter(): void;
  /** Closes the letters into pills. */
  exit(): void;
  /**
   * Changes to another word. At the same length, letters morph in place.
   * Boing pauses off screen, so this resolves only once the word has been visible.
   * Rejects, leaving the old word in place, if the font can't show the new one.
   */
  morph(word: string | number): Promise<void>;
  /**
   * Squashes the letters near a point. Pass `null` to release them.
   * @param point Position in the viewport, such as a pointer event's `clientX` and `clientY`.
   * @param strength Squash at the closest letter, up to 100. Default 70.
   */
  react(point: { x: number; y: number } | null, strength?: number): void;

  /** Width of a word in em, for fitting it to a space. */
  static width(word: string | number): number;
  /** Kerning between two characters in em. Give letters as capitals. */
  static kern(a: string | undefined, b: string): number;
  /** Advance widths in em. */
  static readonly ADV: Readonly<Record<string, number>>;
  /** Kerning pairs in thousandths of an em. */
  static readonly KERN: Readonly<Record<string, Readonly<Record<string, number>>>>;
}
