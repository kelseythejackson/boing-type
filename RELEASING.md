# Releasing Boing

Follow this from top to bottom. The commands read the version from `package.json`, so you can paste them as they are.

**The one rule: publish to npm before you merge.** Merging updates the live site, and the code people copy from it loads that version from npm.

## 1. Choose the number

| What changed | Example | New number |
|---|---|---|
| Only fixes | A bug in the script | 0.11.0 → 0.11.1 |
| Anything new, or something works differently | New characters, new options | 0.11.0 → 0.12.0 |

Changes to `social/`, the README or the tests don't need a release. Commit and merge those as usual.

## 2. Set the number

First, make sure `CHANGELOG.md` starts with a `## Unreleased` entry that lists what changed and ends with an **Updating:** note. Then run this with your new number:

```bash
npm run set-version 0.12.0
```

It updates every file that holds the version and dates the changelog entry. If something is missing, it says what and changes nothing. Releasing on a later day? Run it again to correct the date.

Only if the letters, spacing or kerning changed:

- [ ] Raise `versionMinor` in `source/draw.py`. It has three digits and must always go up, so after 900 use 901
- [ ] Run `./build.sh`, then `.venv/bin/python source/check.py`

## 3. Test

```bash
npm test && npm run test:types && npm run test:browser
```

`npm test` stops if a page or CDN address has the wrong version. It also updates the `?v=` codes in `web/*.html`, so run it before you commit.

## 4. Commit and open a pull request

```bash
git add -A && git commit -m "$(node -p "require('./package.json').version")"
```

```bash
git push -u origin HEAD
```

```bash
gh pr create --base main --fill --title "$(node -p "require('./package.json').version")"
```

Skip the last one if the branch already has a pull request. Then wait for all five checks to pass:

```bash
gh pr checks --watch
```

## 5. Publish to npm

Check that nothing is left uncommitted, because npm publishes the files in your folder. This should print nothing:

```bash
git status --short
```

```bash
npm publish
```

This should print the new version. It can take a minute:

```bash
npm view boing-type version
```

## 6. Merge

Merge the pull request on GitHub, then update your copy:

```bash
git switch main && git pull
```

## 7. Tag it and publish the release

```bash
git tag -a "v$(node -p "require('./package.json').version")" -m "Boing $(node -p "require('./package.json').version")"
```

```bash
git push origin "v$(node -p "require('./package.json').version")"
```

This uses the changelog entry as the release notes:

```bash
awk -v h="## $(node -p "require('./package.json').version") " 'index($0,"## ")==1{p=index($0,h)==1;next} p' CHANGELOG.md | gh release create "v$(node -p "require('./package.json').version")" --verify-tag --title "Boing $(node -p "require('./package.json').version")" --notes-file - --latest
```

## 8. Check it

- [ ] The [live site](https://kelseythejackson.github.io/boing-type/) shows the new number in its menu, on a computer
- [ ] In the [playground](https://kelseythejackson.github.io/boing-type/playground.html), typing works and Copy copies
- [ ] The [release](https://github.com/kelseythejackson/boing-type/releases/latest) has the right number and notes

## If something goes wrong

| What you see | What to do |
|---|---|
| `package.json says … but … says …` | Something was missed. Run `npm run set-version` with the number you want |
| `The ?v= codes in web/*.html don't match` | Run `npm test`, then commit the pages it changed |
| One GitHub check gets stuck or times out | Open it from the pull request and choose **Re-run failed jobs** |
| `CHANGELOG.md needs a "## Unreleased" entry` | Add one above the last release, with a line for each change |
| Several checks fail at once | They usually share one cause. Open the shortest one and read its last lines |
| npm says you can't publish over an existing version | That number is taken for good. Check step 2, or use the next number |
| npm asks you to sign in | Run `npm login`, then publish again |
| A bug turns up after publishing | Don't try to replace the version. Fix it and release the next number, such as 0.11.1 |
| A page looks broken only for you | Your browser may have an old copy. Reload it with Cmd+Shift+R |
