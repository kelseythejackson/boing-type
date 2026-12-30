<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/boing-still.png">
  <img src="images/boing.gif" alt="The word BOING on five colored tiles. Each letter squashes, stretches and hops in turn." width="640">
</picture>

# Boing

Boing is a free, all-capitals variable font for short, bouncy web headlines. Its letters squash, stretch and melt
into rounded pills, so one word can morph into another. Use it as a still font with plain CSS, or add the small script to make it move.

**[Play with it](https://kelseythejackson.github.io/boing-type/)**, [make your own headline](https://kelseythejackson.github.io/boing-type/playground.html) and copy the code, or read the [hosting guide](https://kelseythejackson.github.io/boing-type/hosting.html).

## Use it

With a bundler such as Vite:

```bash
npm install boing-type
```

```html
<h1 style="font-size: 6rem"><span class="boing" id="hello">Hello</span></h1>
```

```js
import "boing-type/boing.css";
import { Boing } from "boing-type";

const word = new Boing(document.getElementById("hello"), { idle: true });

// Change it later. Screen readers get the new word too
word.morph("Party");
```

Write the word as normal text. Screen readers and search engines keep getting it, and it still shows if the script never loads.
Motion turns itself off for visitors whose device asks for less of it. If your headline idles, give people [a pause button](https://kelseythejackson.github.io/boing-type/hosting.html#how) too.

No bundler? Paste this into any page. It loads Boing from the jsDelivr CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/boing-type@0.12.0/dist/boing.css">

<h1 style="font-size: 6rem"><span class="boing" id="hello">Hello</span></h1>

<script type="module">
  import { Boing } from "https://cdn.jsdelivr.net/npm/boing-type@0.12.0/dist/boing.js";
  new Boing(document.getElementById("hello"), { idle: true });
</script>
```

### As an HTML element

`<boing-text>` needs no script of your own, and works in plain HTML, Vue, Svelte and anything else that writes HTML:

```js
import "boing-type/boing.css";
import "boing-type/element";
```

```html
<h1 style="font-size: 6rem"><boing-text idle>Hello</boing-text></h1>
```

Change its text and the letters morph: `element.textContent = "Party"`. In Svelte and Lit, set the `word` attribute instead, as in `<boing-text word={name}>`, because they update text in a way the element can't see.
In Vue, [tell the compiler](https://vuejs.org/guide/extras/web-components.html) that `boing-text` is a custom element.

### In React

```jsx
import "boing-type/boing.css";
import { BoingText } from "boing-type/react";

<h1 style={{ fontSize: "6rem" }}><BoingText idle>{name}</BoingText></h1>
```

When `name` changes, the letters morph. It needs React 18 or later, and works with server rendering.

### As a still font

For a still headline, import `boing.css` and skip the script:

```html
<h1 style="font: 400 6rem/1.1 Boing, sans-serif">Hello</h1>
```

TypeScript types are included.
Importing is safe on a server, but create the word in the browser, after its element exists.
To host the files yourself, download the [repository](https://github.com/kelseythejackson/boing-type) and follow the [hosting guide](https://kelseythejackson.github.io/boing-type/hosting.html).

## How it works

The font has two sliders, called axes. The script animates them for you, one letter after another.

| Axis | Lowest | Rest | Highest |
|---|---|---|---|
| `PILL`, pill shape | | 0, a normal letter | 100, a rounded pill |
| `SQSH`, squash | -100, stretched tall | 0, a normal letter | 100, squashed flat |

Every letter closes into the same pill, so any letter can turn into any other. The font also has four ready-made styles, Regular, Squashed, Stretched and Pill, for design apps that list them.
To set a shape yourself, without the script:

```css
h1 { font-variation-settings: "PILL" 0, "SQSH" 60; }
```

## Reference

### Motion

| Code | What it does |
|---|---|
| `new Boing(element, options)` | Draws the text already in the element and plays its entrance. The element needs the class `boing`. To give the word yourself, use `new Boing(element, "HELLO", options)` |
| `word.exit()` | Closes the letters into pills |
| `word.enter()` | Opens them again. It does nothing if they are already open, so call `exit()` first |
| `word.idle = true` | Turns on a gentle, endless squash and stretch |
| `word.morph("WORLD")` | Changes the word. At the same length, letters morph in place; otherwise the whole word closes and a new one opens. Returns a promise |
| `word.react({ x, y }, 70)` | Squashes the letters near a point in the window. The second number is the strength, up to 100. `word.react(null)` lets go. It works once per frame, so you can call it on every pointer event |
| `word.still = true` | Turns this word's motion off, so changes happen at once. `false` keeps it on, and `"auto"` follows `Boing.still` |
| `Boing.still = true` | The same for every word on the page that has no setting of its own. It starts as `"auto"`, which follows the device |
| `word.label = "Hello!"` | What screen readers get. It follows the word, so set this only to say something different |
| `word.destroy()` | Stops everything and puts plain text back. Call it when your component unmounts |
| `Boing.width("HELLO")` | The word's width in em, for fitting it to a space |

To make letters react to the pointer:

```js
word.el.addEventListener("pointermove", e => word.react({ x: e.clientX, y: e.clientY }));
word.el.addEventListener("pointerleave", () => word.react(null));
```

### Options

| Option | Default | What it does |
|---|---|---|
| `idle` | `false` | Starts with the idle motion on |
| `start` | `"enter"` | `"enter"` plays the entrance, `"open"` skips it, and `"closed"` waits as pills until `enter()` |
| `still` | `"auto"` | Starts with motion off (`true`) or on (`false`) for this word |
| `label` | the word | Different text for screen readers |
| `fallback` | `false` | Shows text Boing can't fully draw as still text, instead of giving an error. Use it for text you don't control |

### The element and the React component

Both take the options above, as attributes or props. `fallback` is always on, so text Boing can't draw never breaks the page.

| | `<boing-text>` | `<BoingText>` in React |
|---|---|---|
| The word | Its text, or the `word` attribute | Its children: text and numbers only |
| Turn idle on | `idle` | `idle` |
| Turn motion off, or keep it on | `still`, or `still="false"` | `still`, or `still={false}` |
| `start` | Read once, when it enters the page | Read once, when it mounts |
| Reach `exit()`, `enter()` and `react()` | `element.boing.exit()` | `ref.current.exit()` |
| Also | | `as="h1"` picks the tag. `className`, `style`, `id` and events go on it |

### Timing and resting shape

| CSS property | Default | What it sets |
|---|---|---|
| `--enter` | `600ms` | How long each letter takes to open |
| `--exit` | `300ms` | How long each letter takes to close |
| `--stagger` | `45ms` | The delay between one letter and the next |
| `--loop` | `2.4s` | The length of one idle squash and stretch |
| `--rest-squash` | `0` | The squash each letter rests at, from -100 to 100 |
| `--rest-pill` | `0` | The pill shape each letter rests at, from 0 to 100. Past about 60, letters are hard to read |

Set them on the `.boing` or `<boing-text>` element itself. Setting them on a parent has no effect.

```css
#hello { --stagger: 90ms; --loop: 4s; }
```

### Characters

A to Z, 0 to 9, the space, `À Á Â Ã Ä Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ù Ú Û Ü` and `. , : ; ' " - + / ( ) # ! ? ¡ ¿ & % $ € £ @ *`. Lowercase shows as capitals, and curly quotes work too.
Animated text stays on one line. If it has a character Boing can't draw, such as `=` or `Ø`, the script gives an error that names it, unless you set `fallback`.

## Work on it

| File | What it is |
|---|---|
| `web/index.html`, `landing.css`, `landing.js` | Landing page. `landing.css` is also the base look for the other pages |
| `web/test.html`, `page.css`, `page.js` | Test page: axis sliders, size comparison and frame rate |
| `web/playground.html`, `playground.css`, `playground.js` | Playground: shapes, timing and color, with code to copy and links to share |
| `web/hosting.html`, `hosting.css`, `hosting.js` | Guide to hosting the font on another site |
| `web/favicon.svg`, `favicon.png`, `apple-touch-icon.png` | The B icon for browser tabs and phone home screens |
| `web/share-press.gif`, `share-press.png` | The animated picture shown when someone shares a link to the site, and a still of its first frame |
| `web/share.png` | The earlier share picture, kept so links already shared still show it |
| `social/` | Three animated share cards. `node social/render.mjs` draws them into `social/out/` (needs Google Chrome and ffmpeg). The site uses `1-press`; copy its GIF and PNG over the two files above after a change |
| `web/night.js` | Night mode for the landing page and the guide |
| `web/shared.js` | Helpers the pages share: the Motion switch, code tabs and copy buttons, and naming characters Boing can't draw |
| `web/Boing-VF.woff2`, `.ttf` | The font. Axes: `PILL` 0 to 100, `SQSH` -100 to 100 |
| `web/boing.css`, `web/boing.js` | Reusable motion system |
| `web/boing-text.js` | The `<boing-text>` element |
| `images/` | The animation at the top of this page, and a still version for people who reduce motion |
| `npm/`, `package.json` | The npm package, with its types and the React component. `npm test` makes `dist/` from `web/` and tests it; `npm pack` makes a file to install elsewhere |
| `test/`, `playwright.config.mjs` | Browser tests for the package and the site, in Chromium, Firefox and WebKit. `npm run test:browser` runs them |
| `source/draw.py` | Letter drawings; edit widths and stems in `LETTERS` and `MARKS` |
| `source/kerning.json` | Pair kerning, in units per 1000 em. Edit by hand, or regenerate with `source/kern.py` (this replaces manual edits) |
| `source/masters/` | Six UFO masters and a designspace, for opening in a font editor. `build.sh` regenerates them, so copy them elsewhere before editing by hand |

Want to help? Start with the [contributing guide](CONTRIBUTING.md).

View: `python3 -m http.server 5202 --directory web`, then open http://localhost:5202

Rebuild: `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt` (Python 3.9), then `./build.sh`
and `.venv/bin/python source/check.py`. The build also updates the letter widths and kerning in `boing.js`,
and the `?v=` code on the font's address, so browsers fetch a changed font.

On GitHub, `.github/workflows/font.yml` builds and checks the font, the npm package and the site, in three browsers, on every pull request and every push to `main`.
It also fails if `web/` is out of date, so run `./build.sh` before committing a change to `source/`.

## License

- **Font:** [SIL Open Font License 1.1](OFL.txt). Covers `Boing-VF.*` and its source: `source/draw.py`,
  `source/kerning.json` and `source/masters/`.
- **Code:** [MIT](LICENSE-MIT.txt). Covers everything else.

You can use Boing in personal and commercial work, and change and share it. You can't sell the font by itself,
and changed versions of the font must keep the same license.

Release notes are in the [changelog](CHANGELOG.md).
