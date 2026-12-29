# Contributing to Boing

Bug reports, ideas and pull requests are welcome.

## Report a problem

[Open an issue](https://github.com/kelseythejackson/boing-type/issues) with the word you used, your browser, and what you expected. A screenshot or a small example helps.

## Ask for a character

Open an issue and say what you'd write with it. Each new character has to be drawn in six shapes and melt into the same pill as the rest, so real uses decide what comes first.

## Change something

| To change | Edit | Then run |
|---|---|---|
| The script, styles or site | `web/` | `npm test` and `npm run test:browser` |
| The React component | `npm/react.js` | `npm test` and `npm run test:browser` |
| The TypeScript types | `npm/*.d.ts` | `npm test` and `npm run test:types` |
| Letter shapes or named styles | `source/draw.py` | `./build.sh` and `.venv/bin/python source/check.py` |
| Kerning | `source/kerning.json` | `./build.sh` and `.venv/bin/python source/check.py` |

Set up the font tools once, with Python 3.9:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Set up the browser tests once. They run in Chromium, Firefox and WebKit, the engine behind Safari:

```bash
npm ci && npx playwright install chromium firefox webkit
```

To see the site, run this and open http://localhost:5202:

```bash
python3 -m http.server 5202 --directory web
```

Before you open a pull request:

- Don't edit `dist/`, the width and kerning tables in `web/boing.js`, or `source/masters/`. The builds rewrite them.
- If you changed a script or stylesheet in `web/`, or ran `./build.sh`, run `npm test` last and commit the pages it updates. It puts a new `?v=` code on each changed file's address, so browsers fetch it.
- If you changed `source/`, commit the rebuilt files in `web/` too. GitHub checks that they match.
- Look at motion changes in the browser, with the Motion switch both on and off.
- Add a line to the [changelog](CHANGELOG.md), and say if letter shapes or spacing changed.

## Release

For maintainers:

1. Set the version in `package.json`, the tags and CDN addresses in `web/*.html`, the CDN addresses in `README.md`, and, if the font changed, `versionMinor` in `source/draw.py`. `npm test` catches a missed page or address, but not `draw.py`.
2. Run `./build.sh`, `source/check.py` and `npm test`, and date the changelog entry.
3. Run `npm publish` before pushing to `main`. The site updates on push, and its CDN sample needs the new version on npm.
4. Tag the release, push, and publish a GitHub release with the changelog entry.

## Licenses

By contributing, you agree that font work is shared under the [SIL Open Font License](OFL.txt) and code under the [MIT license](LICENSE-MIT.txt).
