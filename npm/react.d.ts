import type { CSSProperties, ForwardRefExoticComponent, HTMLAttributes, ReactNode, RefAttributes } from "react";
import type { Boing, BoingOptions } from "./boing.js";

export interface BoingTextProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "dangerouslySetInnerHTML" | "style">, Omit<BoingOptions, "fallback"> {
  /** The word. Text and numbers only, no elements. Changing it morphs the letters. Text Boing can't fully draw shows as still text. */
  children?: ReactNode;
  /** Boing's own settings, such as `"--stagger"` and `"--rest-squash"`, go here too. */
  style?: CSSProperties & { [setting: `--${string}`]: string | number };
  /** The HTML tag to draw in, such as `"h1"`. Default `"span"`. */
  as?: keyof HTMLElementTagNameMap;
}

/** A word that enters, idles and morphs. Its ref is the `Boing` itself, for `enter()`, `exit()` and `react()`; `ref.current.el` is the element. */
export declare const BoingText: ForwardRefExoticComponent<BoingTextProps & RefAttributes<Boing>>;
