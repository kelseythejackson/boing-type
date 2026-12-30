# Releasing Boing

Follow this from top to bottom. You merge, push a signed tag and approve once. GitHub does the rest.

The reasons behind each step are in the [release strategy](docs/release-strategy.md).

## Once, before the first automated release

- [ ] Set up [signing](docs/release-strategy.md#tags), so your tags can be verified
- [ ] Add the [branch and tag rules, immutable releases and the `npm` environment](docs/release-strategy.md#4-repository-protection)
- [ ] Rehearse with `gh workflow run release.yml --ref main`. It does everything except publish
- [ ] On release day, connect npm to the workflow. This expires if nothing is published within 2 days:

```bash
npm trust github boing-type --file release.yml --repo kelseythejackson/boing-type --env npm --allow-publish
```

After that release works, open the package's settings on npmjs.com and choose **Require two-factor authentication and disallow tokens**. Then delete this section.

## 1. Choose the number

| What changed | Example | New number |
|---|---|---|
| Only fixes | A bug in the script | 0.11.0 → 0.11.1 |
| Anything new, or something works differently | New characters, new options, changed spacing | 0.11.0 → 0.12.0 |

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

## 4. Merge

```bash
git add -A && git commit -m "$(node -p "require('./package.json').version")"
```

```bash
git push -u origin HEAD
```

```bash
gh pr create --base main --fill --title "$(node -p "require('./package.json').version")"
```

Skip the last one if the branch already has a pull request. Wait for all five checks to pass, then merge on GitHub:

```bash
gh pr checks --watch
```

The live site keeps the old version for now. It updates once npm has the new one. The README on GitHub changes at once, so carry on to the next step soon.

## 5. Tag it

```bash
git switch main && git pull
```

```bash
git tag -s "v$(node -p "require('./package.json').version")" -m "Boing $(node -p "require('./package.json').version")"
```

```bash
git push origin "v$(node -p "require('./package.json').version")"
```

## 6. Approve it

Open the newest run on the [Release page](https://github.com/kelseythejackson/boing-type/actions/workflows/release.yml). It runs every check, then waits for you.

- [ ] Download **release** from the run and look through the files
- [ ] Choose **Review deployments**, tick **npm**, and approve

An npm version can't be replaced, so this is the last moment to stop. After you approve, GitHub publishes to npm, creates the release and updates the site.

## 7. Check it

- [ ] The [npm page](https://www.npmjs.com/package/boing-type) shows the new number and its provenance
- [ ] The [release](https://github.com/kelseythejackson/boing-type/releases/latest) has the right notes and six files
- [ ] The [live site](https://kelseythejackson.github.io/boing-type/) shows the new number in its menu, on a computer
- [ ] In the [playground](https://kelseythejackson.github.io/boing-type/playground.html), typing works and Copy copies

## If something goes wrong

| What you see | What to do |
|---|---|
| `package.json says … but … says …` | Something was missed. Run `npm run set-version` with the number you want |
| `The ?v= codes in web/*.html don't match` | Run `npm test`, then commit the pages it changed |
| `… is not what source/ builds` | Run `./build.sh` and commit the files it changed in `web/` |
| `CHANGELOG.md needs a "## Unreleased" entry` | Add one above the last release, with a line for each change |
| One GitHub check gets stuck or times out | Choose **Re-run failed jobs**. Don't re-run all jobs once npm has the version, because npm refuses it twice |
| Several checks fail at once | They usually share one cause. Open the shortest one and read its last lines |
| `GitHub can't verify the signature` | Add your key to GitHub as a **signing** key, then re-run the failed job |
| The release stops before npm, and the code needs a fix | Fix it and use the next number. Tags don't move |
| npm says it can't authenticate | The trusted publisher is missing, expired or doesn't match. Run `npm trust list boing-type`, revoke the old one, then run the `npm trust` command in the [strategy](docs/release-strategy.md#publish-with-trust-not-tokens) and re-run the failed job |
| The site still shows the old version | Run `gh workflow run pages.yml --ref main` |
| A bug turns up after publishing | Don't try to replace the version. Fix it, release the next number, and mark the bad one with `npm deprecate` |
| A page looks broken only for you | Your browser may have an old copy. Reload it with Cmd+Shift+R |
