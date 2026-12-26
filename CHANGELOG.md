# Changelog

The font's own version has three decimals, so release 0.4.1 is 0.401 in a font manager.
Each entry says whether letter shapes or spacing changed, since that can shift your layout.

## Unreleased

Shapes and spacing: unchanged.

- Added a favicon and a home-screen icon to the website.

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
