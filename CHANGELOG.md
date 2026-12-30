# Changelog

The font's own version has three decimals, so release 0.4.1 is 0.401 in a font manager. It stays the same when a release doesn't change the font: 0.10.0, 0.11.0 and 0.11.1 still have font 0.900, and 0.12.0 has font 0.901.
Each entry says whether letter shapes or spacing changed, since that can shift your layout.

## 0.12.0 (2026-12-29)

Shapes and spacing: unchanged for the characters Boing already had.

- Added `À Á Â Ã Ä Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ù Ú Û Ü`, for headlines in Spanish, French, German, Italian and Portuguese. Each accent melts into the pill with its letter. `Œ`, `Æ` and `Ÿ` are still missing.
- Added `¿` and `¡`. They stand on the line, to match capitals.
- Letters typed as a plain letter plus a separate accent now work too.

**Updating:** if you host the files yourself, copy the font, `boing.css` and `boing.js` together. Text with these letters used to give an error or fall back to still text, and is now animated. In tightly stacked headlines, leave room above the accents.

## 0.11.1 (2026-12-29)

Shapes and spacing: unchanged.

- Each GitHub release now has the files attached: a zip for hosting them yourself, the web and desktop fonts, and checksums.
- Releases are now built and published by GitHub, so npm can show where each version came from.
- Tools that look for a package's `style` field can find `boing.css`.

**Updating:** nothing to change. With npm, run `npm install boing-type@latest`. If you load Boing from a CDN, change the version in every address. If you host the files yourself, there's nothing new to copy.

## 0.11.0 (2026-12-29)

Shapes and spacing: unchanged.

- Added a [playground](https://kelseythejackson.github.io/boing-type/playground.html): set a word's shape, timing and color, then copy the code or share a link.
- Added `--rest-squash` and `--rest-pill`, so an animated word can rest in another shape.
- `react()` now works once per frame, however often it's called. Its effect starts on the next frame instead of at once.
- The React component's types accept Boing's CSS settings in `style`.

**Updating:** with npm, run `npm install boing-type@latest`. If you load Boing from a CDN, change the version in every address. If you host the files yourself, copy `boing.css` and `boing.js` again. The font and `boing-text.js` haven't changed.

## 0.10.0 (2026-12-29)

Shapes and spacing: unchanged.

- Added the `<boing-text>` element: `import "boing-type/element"`, then write `<boing-text idle>Hello</boing-text>`. Change its text and the letters morph.
- Added a React component: `import { BoingText } from "boing-type/react"`. It needs React 18 or later.
- Nothing changes for `new Boing()`. React is needed only if you use the component.

**Updating:** with npm, run `npm install boing-type@latest`. If you load Boing from a CDN, change the version in both addresses. If you host the files yourself, copy `boing.css` again, and add `boing-text.js` if you want the element. The font and `boing.js` haven't changed.

## 0.9.0 (2026-12-29)

Shapes and spacing: existing characters unchanged.

- Added `% $ € £ @ *`, with kerning. Text such as `50% OFF` and `$9.99` used to give an error and now works.
- Fixed: an idling word kept animating off screen. It now pauses.

**Updating:** with npm, run `npm install boing-type@latest`. If you load Boing from a CDN, change the version in both addresses. If you host the files yourself, copy all three together, then copy the new preload line from the hosting guide.

## 0.8.0 (2026-12-29)

Shapes and spacing: unchanged.

- The font has four named styles for design apps: Regular, Squashed, Stretched and Pill.
- Simpler setup: put the word in the element as normal text and call `new Boing(element)`. The separate hidden copy is no longer needed.
- Boing gives screen readers the word and keeps it up to date when the word changes. Use `label` to say something different.
- **Changed:** motion now turns off by itself when the device asks for less, and follows that setting live. Set `still: false` to keep it on.
- `Boing.still` turns motion on or off for the whole page, for a pause button.
- New options: `idle`, `start`, `still`, `label` and `fallback`. With `fallback`, text Boing can't draw shows as still text instead of giving an error.
- `word.destroy()` stops a word and puts plain text back. A second Boing on the same element replaces the first.
- `word.idle` can be read.
- The guide and README show how to load Boing from a CDN, with nothing to install.

**Updating:** with npm, run `npm install boing-type@latest`. Your current code and markup keep working. A hidden copy of the word still works if the animated element has `aria-hidden="true"`; without that, remove the copy so the word isn't read twice. If you host the files yourself, copy all three together, then copy the new preload line from the hosting guide.

## 0.7.0 (2026-12-27)

Shapes and spacing: unchanged.

- Animated text can have spaces, so `HI THERE` works. It used to give an error. A letter that turns into a space closes into its pill and shrinks away.
- The hosting guide and test page now match the landing page.
- The README and hosting guide explain the two axes, every method and the timing settings.
- The sample code is complete everywhere, and shows how to update the text screen readers get when the word changes.
- Put the website online at https://kelseythejackson.github.io/boing-type/, with a favicon, a home-screen icon and a picture for shared links.
- The npm package links to the website.
- Landing page: SQUISH can be squeezed by touch, copy buttons say what they copy and always reset, and the sample code sits in a dark panel with Install, HTML and JavaScript tabs. The hosting guide uses the same dark panels.
- Landing page: the word box has a visible label and keeps your word when you try a preset. Phones get a "Get it" link.
- The landing and test pages say which characters Boing can't draw.
- The Motion switch is remembered between pages.
- The hosting guide starts with links to each step.
- Page content stops growing at 1440 px on wide screens.

**Updating:** with npm, run `npm install boing-type@latest`. If you host the files yourself, copy all three together, then copy the new preload line from the hosting guide.

## 0.6.0 (2026-12-25)

Shapes and spacing: letters and numerals unchanged.

- Added 15 punctuation marks, `. , : ; ' " - + / ( ) # ! ? &`, with kerning. Text such as `HELLO!` used to give an error and now works. Curly quotes and the en dash show as `'`, `"` and `-`.
- Added a new landing page. The old one is now the test page, `web/test.html`.
- Added a night mode to the landing page and hosting guide. It follows the device setting, with a switch to change it.

**Updating:** with npm, run `npm install boing-type@latest`. If you host the files yourself, copy all three together, then copy the new preload line from the hosting guide.

## 0.5.0 (2026-12-25)

Shapes and spacing: unchanged.

- Added an npm package, `boing-type`, with TypeScript types. Install it with `npm install boing-type`.

**Updating:** if you host the files yourself, copy all three and the new preload line. Only the version number inside the font changed.

## 0.4.1 (2026-12-25)

Shapes and spacing: unchanged.

- Released the font under the SIL Open Font License 1.1 and the code under MIT.
- The font file now carries its copyright and license, and no longer limits embedding in documents.
- GitHub builds and checks the font on every change, with pinned build tools.

**Updating:** copy `Boing-VF.woff2`, `boing.css` and `boing.js` together, then copy the new preload line from the hosting guide.

## [0.4] (2026-12-25)

Shapes and spacing: letters unchanged.

- Added numerals 0 to 9, with kerning against each other and the letters.
- Added a hosting guide.
- Words can be lowercase, and numbers work directly.
- Text the font can't show now gives an error naming the character.
- The font's address carries a `?v=` code, so browsers fetch a changed font.

## 0.3 (untagged)

Shapes: unchanged. **Spacing: changed.**

- Added kerning to the font and the script. Words with pairs like WA, AV and LT became narrower.

## 0.2 (untagged)

Shapes and spacing: B, O, I, N and G unchanged.

- Added the other 21 capitals.
- Words can change to a word of a different length.

## 0.1 (untagged)

- First version: B, O, I, N and G, with the `PILL` and `SQSH` axes and all four behaviors.

[0.4]: https://github.com/kelseythejackson/boing-type/releases/tag/v0.4
