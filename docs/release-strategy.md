# Boing release strategy

How to move from today's manual releases ([RELEASING.md](../RELEASING.md)) to one signed tag that tests, builds, publishes to npm and creates the GitHub release. Written 2026-12-29 against version 0.11.0.

The files in the repository are the current versions. The copies here explain them.

**The target:** merge the version pull request, push a signed tag, approve once. No npm token exists anywhere.

## Where things stand

| Already right | Gap | Fixed in |
|---|---|---|
| Unscoped `boing-type` on npm, with clean `exports` and `files` | Published from a laptop, so npm shows no provenance | [5](#5-automation) |
| Changelog says whether shapes or spacing changed | Releases have no files attached | [1](#1-github-releases) |
| `set-version` keeps every version in step | "Publish before you merge" can't work with a tag on `main` | [5](#the-site-has-to-wait-for-npm) |
| Five CI checks, in three browsers | **CI doesn't notice if the committed font differs from `source/`** | [5](#check-the-font-that-ships) |
| Secret scanning and push protection are on | `main` and tags are unprotected, tags are unsigned, and Dependabot is off | [4](#4-repository-protection) |

The font gap matters most. `font.yml` rebuilds over `web/Boing-VF.woff2`, then compares only the CSS, JS and HTML. In a test copy, a font with a changed letter width passed those steps. npm ships that committed file.

---

## 1. GitHub Releases

### Versioning

Keep SemVer. Below 1.0, npm's `^0.11.0` accepts only 0.11.x, so the middle number is your "this could change your page" number.

| Change | Now (0.x) | After 1.0 |
|---|---|---|
| Bug fix, with no visual change | 0.11.1 | 1.0.1 |
| New characters, options or styles | 0.12.0 | 1.1.0 |
| Letter widths, kerning or shapes change | 0.12.0 | 2.0.0 |
| An option, axis, CSS setting, export **or `dist/` filename** is removed or renamed | 0.12.0 | 2.0.0 |

- **Widths count as API.** They change line breaks on other people's pages.
- **`dist/` filenames count too.** CDN users link to them directly, bypassing `exports`.
- **Keep the font's own version separate**, as now. It goes up only when the font changes.
- **Go to 1.0** when you're ready to promise that the axes, widths and method names will stay.

### Tags

Use `vX.Y.Z`, annotated and signed, on a commit already in `main`. Set up signing once with your SSH key. (gpg isn't installed on this Mac, and you don't need it.) `--global` signs your commits in every project, so leave it out to sign only here.

```bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global tag.gpgSign true
git config --global commit.gpgSign true
gh auth refresh -h github.com -s admin:ssh_signing_key
gh ssh-key add ~/.ssh/id_ed25519.pub --type signing --title "Signing"
```

### Changelog

Keep writing it by hand. Generated notes list commits, and can't say "spacing unchanged" or how to update. The workflow copies the version's entry from `CHANGELOG.md` into the release and stops if there isn't one.

### Files on each release

| File | For |
|---|---|
| `Boing.zip` | Self-hosting: both fonts, `boing.css`, `boing.js`, `boing-text.js` and both licenses |
| `Boing-VF.woff2` | The web |
| `Boing-VF.ttf` | Design apps |
| `boing-type-X.Y.Z.tgz` | The exact file sent to npm |
| `integrity.json` | SRI codes for the CDN files |
| `SHA256SUMS` | Checking downloads |

**Skip WOFF.** Browsers that support variable fonts also support WOFF2, and without variable font support Boing can't animate. A WOFF file would add size and help nobody.

Add `npm/release-files.mjs`:

```js
// Gathers what a GitHub release offers: node npm/release-files.mjs boing-type-0.12.0.tgz
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const tgz = process.argv[2];
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!tgz || basename(tgz) !== `boing-type-${version}.tgz`) throw new Error(`Expected boing-type-${version}.tgz, got ${tgz}.`);
const hash = (path, kind, as) => createHash(kind).update(readFileSync(path)).digest(as);

rmSync("release", { recursive: true, force: true });
mkdirSync("release/Boing", { recursive: true });

// The zip is for self-hosting, so it takes web/: the ?v= code in that boing.css matches the guide's preload line
for (const name of ["Boing-VF.woff2", "Boing-VF.ttf", "boing.css", "boing.js", "boing-text.js"]) copyFileSync(`web/${name}`, `release/Boing/${name}`);
for (const name of ["OFL.txt", "LICENSE-MIT.txt"]) copyFileSync(name, `release/Boing/${name}`);
execFileSync("zip", ["-qrX", "Boing.zip", "Boing"], { cwd: "release" });
rmSync("release/Boing", { recursive: true });

for (const name of ["Boing-VF.ttf", "Boing-VF.woff2"]) copyFileSync(`web/${name}`, `release/${name}`);
copyFileSync(tgz, `release/${basename(tgz)}`);

// Codes for integrity="", keyed by each file's address on jsDelivr
const sri = Object.fromEntries(["boing.css", "boing.js", "boing-text.js"].map(name =>
  [`https://cdn.jsdelivr.net/npm/boing-type@${version}/dist/${name}`, `sha384-${hash(`dist/${name}`, "sha384", "base64")}`]));
writeFileSync("release/integrity.json", `${JSON.stringify(sri, null, 2)}\n`);

const files = readdirSync("release").sort();
writeFileSync("release/SHA256SUMS", files.map(name => `${hash(`release/${name}`, "sha256", "hex")}  ${name}\n`).join(""));
console.log([...files, "SHA256SUMS"].join("\n"));
```

Add `release/` and `notes.md` to `.gitignore`. Because `Boing.zip` never changes name, this link always gives the newest one: `https://github.com/kelseythejackson/boing-type/releases/latest/download/Boing.zip`

**Pitfalls**

- Moving or reusing a tag. Caches and npm keep the old files, so release the next number instead.
- Lightweight tags, which can't be signed. `v0.7.0` is one. Always use `git tag -s`.
- Sharing the font without `OFL.txt`. The license has to travel with every copy.

---

## 2. npm publishing

### package.json

Yours is nearly there. Add three fields:

```json
{
  "style": "./dist/boing.css",
  "jsdelivr": "./dist/boing.js",
  "unpkg": "./dist/boing.js"
}
```

| Field | Recommendation |
|---|---|
| `exports` | Keep. It limits imports to files you mean to support |
| `main` | Leave out. `exports` replaces it in every Node version you support |
| `style` | Add. Some CSS tools look for it |
| `files` | Keep `dist`, both licenses and the changelog. Leave the 67 kB TTF to GitHub |
| `sideEffects` | Keep. Without it, bundlers can drop the CSS and `<boing-text>` |
| `repository.url` | Must match the GitHub repository exactly, or trusted publishing fails. It does |
| `license` | Keep `(MIT AND OFL-1.1)`, a valid license expression |

### Name

**Stay unscoped.** `boing-type` is yours and already in people's code and CDN links. A scope such as `@boing/type` would break those and gain little for one package. Consider one if you publish a family of typefaces.

### Build

There are two builds, and only the first needs Python:

1. `./build.sh` turns `source/` into the fonts in `web/`. Run it when the font changes, and commit the result.
2. `npm run build` turns `web/` into `dist/`. `prepack` runs it for every `npm pack` and `npm publish`.

**Ship the committed font, and have CI prove that it matches `source/`.** Then the tested, hosted and published files are all the same one.

### Try it before publishing

```bash
npm pack --dry-run
```

Expect 13 files and about 62 kB. Then install it the way a user would:

```bash
(npm pack && TGZ="$PWD/boing-type-$(node -p "require('./package.json').version").tgz" && cd "$(mktemp -d)" && npm init -y > /dev/null && npm install "$TGZ" && node --input-type=module -e 'import { Boing } from "boing-type"; console.log(Boing.width("HELLO!"))')
```

It should end with a number, 3.542 for 0.11.0. `npm publish --dry-run` doesn't check that a clean project can import the package. This does.

### Publish with trust, not tokens

npm trusts one workflow in this repository. GitHub gives each run a short-lived credential, and npm adds provenance by itself.

```bash
npm trust github boing-type --file release.yml --repo kelseythejackson/boing-type --env npm --allow-publish
```

> **Do this on release day.** A trusted publisher that hasn't published within 2 days expires, and has to be deleted and made again.

After the first successful release, go to npmjs.com → `boing-type` → Settings → Publishing access, and choose **Require two-factor authentication and disallow tokens**.

**Stricter option:** allow only `npm stage publish`. CI uploads the package, but nobody can install it until you approve it with 2FA. The cost is a second stop in each release, and the last job has to wait for you. Start with direct publishing behind a GitHub approval, and switch if other people get write access.

**Pitfalls**

- An `NPM_TOKEN` secret. You don't need one, and it can leak.
- Node 22's npm 10 in the publish job. Trusted publishing needs npm 11.5.1 or later, so use Node 24.
- Renaming `release.yml` or the `npm` environment. npm matches both exactly, and reports a mistake only when you publish.
- Trying to replace a bad version. Run `npm deprecate boing-type@0.12.0 "Use 0.12.1"` and publish the next one.
- Release candidates. `set-version` accepts only `X.Y.Z`. If you want them, extend it and publish with `--tag next`, or the candidate becomes `latest`.

---

## 3. CDN distribution

There's nothing to upload. CDNs read npm and GitHub, so publishing to npm is the release.

| CDN | Address | Use |
|---|---|---|
| **jsDelivr, npm** | `cdn.jsdelivr.net/npm/boing-type@0.11.0/dist/boing.css` | **Recommended.** Uses more than one network and keeps files even if npm removes them |
| unpkg | `unpkg.com/boing-type@0.11.0/dist/boing.css` | Backup. Works now |
| jsDelivr, GitHub | `cdn.jsdelivr.net/gh/kelseythejackson/boing-type@v0.11.0/web/Boing-VF.ttf` | Only for files npm doesn't have |
| cdnjs (Cloudflare) | Needs a request to be listed | Skip for now |
| Your own Cloudflare | Your domain | Only for uptime or privacy needs of your own |

### Versions and caching

| Address | Browser keeps it for | Use for |
|---|---|---|
| `@0.11.0` | 1 year, never rechecked | Everything you document |
| `@0.11` | 7 days | Trying things out |
| `@latest` | 7 days | Never on a real site: any release can change the page |

The exact version is the cache-busting: a new version is a new address. That's why npm's copy of `boing.css` doesn't need the `?v=` code. The CSS finds the font by a relative address, so both always come from the same version.

### SRI

An integrity code makes the browser refuse a file that has changed. This is the real snippet for 0.11.0:

```html
<link rel="stylesheet" crossorigin
  href="https://cdn.jsdelivr.net/npm/boing-type@0.11.0/dist/boing.css"
  integrity="sha384-c1I8UG7MVYeu12s9l65KRCUL2l+azjkthW6HeGYEhqp+hBXP+HX3m6XY49nx5GKc">
<script type="importmap">
{
  "imports": { "boing-type": "https://cdn.jsdelivr.net/npm/boing-type@0.11.0/dist/boing.js" },
  "integrity": { "https://cdn.jsdelivr.net/npm/boing-type@0.11.0/dist/boing.js": "sha384-kldgZ40arjHpByN0WmoElsRaPSfI7QQscYOXY1h3RtCeJhIX232p745VE6Z7Fkhe" }
}
</script>
<script type="module">
  import { Boing } from "boing-type";
  new Boing(document.querySelector("h1"));
</script>
```

Tested in current Chromium, Firefox and WebKit: it works, and all three block both files when the codes are wrong. Browsers too old to know `integrity` in an import map still run the script, but don't check it. To make a code by hand:

```bash
curl -s https://cdn.jsdelivr.net/npm/boing-type@0.11.0/dist/boing.js | openssl dgst -sha384 -binary | openssl base64 -A
```

Keep the short snippet as the default on the site, and offer this one as "locked". `integrity.json` on each release has the codes.

**Pitfalls**

- SRI with `@0.11` or `@latest`. The next release changes the file and breaks the page.
- SRI on a `.min.js` address. jsDelivr makes those itself, so their contents can change.
- Leaving out `crossorigin`. The browser then blocks the stylesheet.
- Assuming that SRI covers the font. Browsers don't check files loaded from CSS. Anyone who needs that should host the font.
- Showing a CDN address before npm has that version. Section 5 prevents this.

---

## 4. Repository protection

You're the only person with access, so these rules avoid locking you out: GitHub doesn't let you approve your own pull requests.

### Protect `main`

```bash
gh api -X POST repos/kelseythejackson/boing-type/rulesets --input - <<'EOF'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "Build and check", "integration_id": 15368 },
          { "context": "Test the npm package", "integration_id": 15368 },
          { "context": "Test in chromium", "integration_id": 15368 },
          { "context": "Test in firefox", "integration_id": 15368 },
          { "context": "Test in webkit", "integration_id": 15368 } ] } }
  ]
}
EOF
```

- **When a second maintainer joins:** set approvals to 1 and `require_code_owner_review` to `true`.
- **Once your commits are signed:** add `{ "type": "required_signatures" }`. Any unsigned commit in a pull request can then block its merge, even a squash merge.

### Protect tags and releases

```bash
gh api -X POST repos/kelseythejackson/boing-type/rulesets --input - <<'EOF'
{
  "name": "release tags",
  "target": "tag",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/tags/v*"], "exclude": [] } },
  "rules": [ { "type": "deletion" }, { "type": "update" }, { "type": "non_fast_forward" } ]
}
EOF
```

```bash
gh api -X PUT repos/kelseythejackson/boing-type/immutable-releases
```

Immutable releases lock each new release's tag and files, and give it a signed record. Anyone can check one with `gh release verify v0.12.0`.

### Who can publish

npm trusts the workflow, so anyone who can write to the repository could start a publish. The `npm` environment is what stops them. It accepts only `v*` tags and waits for your approval:

```bash
gh api -X PUT repos/kelseythejackson/boing-type/environments/npm --input - <<'EOF'
{ "reviewers": [{ "type": "User", "id": 7705138 }],
  "prevent_self_review": false,
  "deployment_branch_policy": { "protected_branches": false, "custom_branch_policies": true } }
EOF
```

```bash
gh api -X POST repos/kelseythejackson/boing-type/environments/npm/deployment-branch-policies -f name='v*' -f type=tag
```

### Dependencies and reports

```bash
gh api -X PUT repos/kelseythejackson/boing-type/vulnerability-alerts
gh api -X PUT repos/kelseythejackson/boing-type/automated-security-fixes
gh api -X PUT repos/kelseythejackson/boing-type/private-vulnerability-reporting
```

`.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: monthly }
    cooldown: { default-days: 7 }
    groups: { actions: { patterns: ["*"] } }

  - package-ecosystem: npm
    directory: /
    schedule: { interval: monthly }
    cooldown: { default-days: 7 }
    groups: { dev: { patterns: ["*"] } }

  # Font tools can redraw letters, so update them on purpose. 0 still allows security fixes.
  - package-ecosystem: pip
    directory: /
    schedule: { interval: monthly }
    open-pull-requests-limit: 0
```

`.github/CODEOWNERS`. For now it only requests your review on other people's pull requests:

```
*                   @kelseythejackson
/.github/           @kelseythejackson
/source/            @kelseythejackson
/web/Boing-VF.*     @kelseythejackson
```

Also add a short `SECURITY.md` that points to **Security → Report a vulnerability**.

### Accounts

- Use a passkey or security key on GitHub **and** npm, and store both sets of recovery codes offline. You're the only npm maintainer, so losing that account means losing the package.
- Delete old npm tokens: list them with `npm token list`, then use `npm token revoke <id>`.

**Pitfalls**

- Requiring one approval while you work alone. You could never merge.
- Renaming a CI job. The old required check waits forever, so update the ruleset too.
- Turning on "require actions to be pinned" before pinning them. Every workflow stops.
- Merging a Dependabot change to `requirements.txt` without looking at the letters.

---

## 5. Automation

```
signed tag ─► all five checks ─► pack once ─► you approve ─► npm ─► GitHub release ─► site
```

- **Packed once.** The file that's tested is the file npm and GitHub get.
- **Few permissions.** Only the npm job can get npm credentials. It installs nothing, so a bad dependency can't use them.
- **npm goes first.** An npm version is permanent. If the GitHub step fails, you can run it again.

### `.github/workflows/release.yml`

```yaml
name: Release

on:
  push:
    tags: ["v[0-9]+.[0-9]+.[0-9]+"]
  workflow_dispatch:      # a rehearsal: everything except publishing

permissions: {}

concurrency:
  group: release
  cancel-in-progress: false

jobs:
  checks:
    uses: ./.github/workflows/font.yml
    permissions:
      contents: read

  package:
    name: Package
    needs: checks
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
          persist-credentials: false

      - name: Check the tag
        if: github.event_name == 'push'
        env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
        run: |
          fail() { echo "::error::$1"; exit 1; }
          VERSION=$(node -p "require('./package.json').version")
          [ "$TAG" = "v$VERSION" ] || fail "The tag is $TAG, but package.json says $VERSION."
          git merge-base --is-ancestor "$GITHUB_SHA" origin/main || fail "$TAG isn't on main."
          read -r TYPE SHA < <(gh api "repos/$GITHUB_REPOSITORY/git/ref/tags/$TAG" --jq '"\(.object.type) \(.object.sha)"')
          [ "$TYPE" = tag ] || fail "$TAG is a lightweight tag. Make it with git tag -s."
          [ "$(gh api "repos/$GITHUB_REPOSITORY/git/tags/$SHA" --jq .verification.verified)" = true ] || fail "GitHub can't verify the signature on $TAG."

      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24
          package-manager-cache: false      # a release shouldn't trust a shared cache

      - run: npm ci

      - name: Pack
        run: npm pack

      - name: Install it like a user
        run: |
          TGZ="$PWD/$(ls boing-type-*.tgz)"
          cd "$(mktemp -d)" && npm init -y > /dev/null && npm install "$TGZ"
          node --input-type=module -e 'import { Boing } from "boing-type"; import "boing-type/element"; if (!(Boing.width("HELLO!") > 0)) process.exit(1)'

      - name: Gather the release files
        run: |
          node npm/release-files.mjs boing-type-*.tgz
          VERSION=$(node -p "require('./package.json').version")
          awk -v h="## $VERSION " 'index($0,"## ")==1{p=index($0,h)==1;next} p' CHANGELOG.md > notes.md
          grep -q '^- ' notes.md || { echo "::error::CHANGELOG.md has no entry for $VERSION."; exit 1; }

      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: release
          path: |
            release/
            notes.md
          if-no-files-found: error

  npm:
    name: Publish to npm
    if: github.event_name == 'push'
    needs: package
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    environment:
      name: npm
      url: https://www.npmjs.com/package/boing-type
    permissions:
      id-token: write      # lets npm recognize this workflow. There is no token to store
    steps:
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: release

      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24
          registry-url: https://registry.npmjs.org
          package-manager-cache: false

      - name: Publish, with provenance
        run: npm publish "./release/boing-type-${GITHUB_REF_NAME#v}.tgz" --ignore-scripts

  github:
    name: Publish the GitHub release
    needs: npm
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    permissions:
      contents: write
      actions: write      # to start the site's workflow
    env:
      GH_TOKEN: ${{ github.token }}
      GH_REPO: ${{ github.repository }}
      TAG: ${{ github.ref_name }}
    steps:
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: release

      - name: Wait until npm serves the same file
        run: |
          VERSION=${TAG#v}
          WANT="sha512-$(openssl dgst -sha512 -binary "release/boing-type-$VERSION.tgz" | openssl base64 -A)"
          for _ in $(seq 30); do
            GOT=$(npm view "boing-type@$VERSION" dist.integrity 2>/dev/null || true)
            [ "$GOT" = "$WANT" ] && exit 0
            [ -z "$GOT" ] || { echo "::error::npm has a different file for $VERSION."; exit 1; }
            sleep 10
          done
          echo "::error::npm still doesn't show $VERSION. Re-run this job."
          exit 1

      # Uploads every file to a draft first, then publishes, which is what immutable releases need
      - name: Create the release
        run: |
          if [ "$(gh release view "$TAG" --json isDraft --jq .isDraft 2>/dev/null)" = false ]; then
            echo "$TAG is already published."      # so this job can be re-run
          else
            gh release create "$TAG" release/* --verify-tag --title "Boing ${TAG#v}" --notes-file notes.md --latest
          fi

      - name: Update the site
        run: gh workflow run pages.yml --ref main
```

### Check the font that ships

Add `source/same.py`:

```python
# Compares a font with a fresh build of source/, ignoring only the build time: same.py committed.woff2 web/Boing-VF.woff2
import sys
from fontTools.ttLib import TTFont

def tables(path):
    font = TTFont(path)
    data = {tag: font.reader[tag] for tag in font.reader.keys()}
    data["head"] = {k: v for k, v in vars(font["head"]).items() if k not in ("created", "modified", "checkSumAdjustment")}
    return data

a, b = map(tables, sys.argv[1:3])
diff = sorted(tag for tag in a.keys() | b.keys() if a.get(tag) != b.get(tag))
if diff:
    sys.exit(f"{sys.argv[1]} is not what source/ builds. Different tables: {', '.join(diff)}. Run ./build.sh and commit web/.")
print(f"{sys.argv[1]} matches source/")
```

In `font.yml`, let the release call it, and compare the fonts around the build:

```yaml
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
  workflow_call:      # add this
```

```yaml
      # replaces the "Build the font" step
      - name: Build the font, and check that it's the one committed
        run: |
          cp web/Boing-VF.ttf web/Boing-VF.woff2 "$RUNNER_TEMP"
          ./build.sh
          for f in Boing-VF.ttf Boing-VF.woff2; do .venv/bin/python source/same.py "$RUNNER_TEMP/$f" "web/$f"; done
```

### The site has to wait for npm

Today, merging updates the site at once, so you publish first. With tags, merging comes first, and the site would show a CDN address that doesn't work yet. So `pages.yml` should skip a version npm doesn't have. The release workflow starts it again afterwards, and ordinary site edits still go live on merge.

The README on GitHub does show the new CDN address as soon as you merge, so push the tag soon after.

```yaml
  package:
    name: Package the site
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    outputs:
      live: ${{ steps.npm.outputs.live }}
    steps:
      - uses: actions/checkout@v7
      - id: npm
        name: Check that npm has this version
        run: |
          VERSION=$(node -p "require('./package.json').version")
          STATUS=$(curl -sS -o /dev/null -w '%{http_code}' --retry 3 "https://registry.npmjs.org/boing-type/$VERSION")
          case "$STATUS" in
            200) echo "live=true" >> "$GITHUB_OUTPUT" ;;
            404) echo "live=false" >> "$GITHUB_OUTPUT"
                 echo "::notice::npm doesn't have $VERSION yet. The release will update the site." ;;
            *)   echo "::error::npm answered $STATUS. Re-run this job."; exit 1 ;;
          esac
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: web

  publish:
    needs: package
    if: needs.package.outputs.live == 'true'
    # the rest stays the same
```

### Pin the other actions

Tags like `@v7` can be moved, but commit codes can't. Pin `font.yml` and `pages.yml` too:

| Action | Pin |
|---|---|
| `actions/checkout` | `3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` |
| `actions/setup-node` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` |
| `actions/setup-python` | `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0 # v7.1.0` |
| `actions/upload-artifact` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` |
| `actions/configure-pages` | `45bfe0192ca1faeb007ade9deae92b16b8254a0d # v6.0.0` |
| `actions/upload-pages-artifact` | `184611a949513b20f61dfa428290541c8711cfdf # v5.0.1` |
| `actions/deploy-pages` | `368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1` |

**Pitfalls**

- **Re-run all jobs** after npm has succeeded. npm refuses the same version twice, so choose **Re-run failed jobs**.
- Creating the release first and publishing from `on: release`. If npm then fails, you've announced something nobody can install.
- Putting `id-token: write` at the top of the workflow. Every job, and every dependency in it, could then publish.
- Python 3.9, which `font.yml` uses, no longer gets security fixes. Plan a move, and compare the letters before and after.

---

## Switching over

1. **One pull request:** `release.yml`, `release-files.mjs`, `same.py`, the `font.yml` and `pages.yml` changes, pins, Dependabot, CODEOWNERS, `SECURITY.md`, the three `package.json` fields and a new RELEASING.md.
2. **Settings:** set up signing, both rulesets, immutable releases, the `npm` environment and Dependabot alerts.
3. **Rehearse:** `gh workflow run release.yml --ref main`. Download the files it makes and try them.
4. **Release day:** run `npm trust`, then release 0.12.0 with the checklist below.
5. **Afterwards:** disallow tokens on npm, then require pinned actions in Settings → Actions.

Until step 4 works, keep using today's RELEASING.md.

---

## Checklist for every version

**Prepare**

- [ ] `CHANGELOG.md` starts with `## Unreleased`: what changed, whether shapes or spacing moved, and an **Updating:** note
- [ ] Font changed? Raise `versionMinor` in `source/draw.py`, then run `./build.sh` and `.venv/bin/python source/check.py`
- [ ] `npm run set-version X.Y.Z`
- [ ] `npm test && npm run test:types && npm run test:browser`
- [ ] `npm pack --dry-run` lists only what you expect

**Merge**

- [ ] Open a pull request, wait for all five checks, and merge

**Release**

- [ ] `git switch main && git pull`
- [ ] `git tag -s vX.Y.Z -m "Boing X.Y.Z"`
- [ ] `git push origin vX.Y.Z`
- [ ] On the run's page, check the packaged files, then approve `npm`

**Check**

- [ ] `npm view boing-type version` shows the new number, and the npm page shows provenance
- [ ] `gh release verify vX.Y.Z` passes, and the release has six files
- [ ] The CDN snippet from the live site works in an empty page
- [ ] The site's menu shows the new number

**If it goes wrong**

- [ ] Before npm: re-run a failed job. If the code needs a fix, use the next number, because tags don't move
- [ ] After npm: `npm deprecate` the bad version and release the next patch
