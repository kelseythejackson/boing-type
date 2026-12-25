# Boing

An animated variable font with capitals A to Z and numerals 0 to 9, and its browser test page.
Lowercase keys type the same capitals. There is no punctuation yet.

| File | What it is |
|---|---|
| `web/index.html` | Test page |
| `web/hosting.html` | Guide to hosting the font on another site |
| `web/Boing-VF.woff2`, `.ttf` | The font. Axes: `PILL` 0 to 100, `SQSH` -100 to 100 |
| `web/boing.css`, `web/boing.js` | Reusable motion system |
| `source/draw.py` | Letter drawings; edit widths and stems in `LETTERS` |
| `source/kerning.json` | Pair kerning, in units per 1000 em. Edit by hand, or regenerate with `source/kern.py` (this replaces manual edits) |
| `source/masters/` | Six UFO masters and a designspace, for opening in a font editor. `build.sh` regenerates them, so copy them elsewhere before editing by hand |

View: `python3 -m http.server 5202 --directory web`, then open http://localhost:5202

Rebuild: `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt` (Python 3.9), then `./build.sh`
and `.venv/bin/python source/check.py`. The build also updates the letter widths and kerning in `boing.js`,
and the `?v=` code on the font's address, so browsers fetch a changed font.

On GitHub, `.github/workflows/font.yml` builds and checks the font on every pull request and every push to `main`.
It also fails if `web/` is out of date, so run `./build.sh` before committing a change to `source/`.

## License

- **Font:** [SIL Open Font License 1.1](OFL.txt). Covers `web/Boing-VF.*` and its source: `source/draw.py`,
  `source/kerning.json` and `source/masters/`.
- **Code:** [MIT](LICENSE-MIT.txt). Covers everything else.

You can use Boing in personal and commercial work, and change and share it. You can't sell the font by itself,
and changed versions of the font must keep the same license.

Release notes are in the [changelog](CHANGELOG.md).
