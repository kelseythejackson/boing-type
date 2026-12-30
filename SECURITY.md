# Security

Please don't open a public issue for a security problem. [Report it privately](https://github.com/kelseythejackson/boing-type/security/advisories/new) instead, with the version, what happens and how to repeat it.

Fixes go into the newest version, so update to that first.

## Check a download

Releases after 0.11.0 are built by GitHub and signed. To check one, use its tag:

```bash
gh release verify v0.11.1
```

For the npm package, run this in a project that uses it:

```bash
npm audit signatures
```
