# my-library

A starter for one of the Robutler platform's own libraries: code that many apps load from one release. Copy this
folder to the root of a new repository in the platform's organisation and rename `my-library` everywhere.

## Layout

| Path | What it is |
| --- | --- |
| `lib/` | The served tree: what a release holds, byte for byte |
| `lib/library.json` | The library's name, licence and peers (npm packages it imports by bare name, at exact versions) |
| `test/check.mjs` | Repository check, run by CI: the manifest's form, relative imports only, no cache keys |
| `.github/workflows/release.yml` | Releases a pushed version tag to dev, then staging, then production |

## Releasing

The platform accepts a release only from a repository it lists as one of its libraries, and the first release on an
environment is made by an operator. After that, push a version tag:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

Each release moves forward only: a tag that is not newer than the ones the library was released from releases
nothing. Every peer must already be served on the environment, or the release is refused and the peer is named.

A platform admin can do the same from a terminal:

```bash
npx robutler lib push my-library --ref v1.0.0
npx robutler lib release my-library --ref v1.0.0 --expect-commit "$(git rev-parse v1.0.0^{commit})"
```

## Check

```bash
node test/check.mjs
```
