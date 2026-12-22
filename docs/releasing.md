# Releasing

Tests and releases run in one pipeline, the **CI/CD** workflow ([.github/workflows/release.yml](../.github/workflows/release.yml)), with three jobs. Nobody runs `npm publish` by hand.

| Job | Runs | What it does |
| --- | --- | --- |
| `test` | every push, and pull requests from forks | builds and runs the tests. This is the check the `main-pr` ruleset requires |
| `plan` | every push | decides what this ref may publish: nothing, a prerelease or a stable release |
| `publish` | only when `plan` asks for it and `test` passed | publishes the `dist` that `test` built, then checks the registry |

A pull request from a branch of this repository does not start its own run, because the push run for the same commit already covers it. Pull requests never publish.

| Where | What it publishes | npm dist-tag |
| --- | --- | --- |
| `main` | stable versions, for example `0.7.0` | `latest` |
| a branch in changesets pre mode | prereleases, for example `0.7.0-rc.1` | `rc` |
| any other branch | nothing | none |

Only `main` can move `latest`. The workflow enforces that in three places: a plan step that refuses any other state, an npm environment that is restricted to `main`, and a check after publishing that fails the run if `latest` moved or the prerelease tag is wrong.

All four packages (`@ayazmo/types`, `@ayazmo/utils`, `@ayazmo/core`, `ayazmo`) share one version through the changesets `fixed` group, and are always released together.

## How a run decides

Every push runs the pipeline, but only a version bump can publish. The plan job (`.github/scripts/release-plan.mjs`) picks one outcome:

- **`main`, stable versions, no `.changeset/pre.json`**: publish `latest`.
- **`main` while still in pre mode**: publish nothing and print a warning. This is what happens when a prerelease branch is merged: the merge itself never releases.
- **`main` with a prerelease version outside pre mode**: fail.
- **another branch in pre mode**: publish the `-rc.N` versions under the tag from `.changeset/pre.json`. It fails if any version is not a `-rc.N` prerelease of that tag. A stable version on a pre-mode branch would use up that version number for good.
- **another branch not in pre mode**: publish nothing.
- **every version is already on npm**: publish nothing. Re-running is safe.

## Publishing a release candidate

1. On the feature branch: `yarn changeset pre enter rc`.
2. Add a changeset (`yarn changeset`), then `GITHUB_TOKEN=<a token> yarn changeset version`. The changelog generator reads GitHub, so it needs a token. Versions become `0.7.0-rc.0`.
3. Push. The workflow builds, runs the tests, publishes under `rc`, and checks that `latest` did not move.
4. Fixes found during the RC: add another changeset and run `changeset version` again. That makes `0.7.0-rc.1`, and pushing publishes it. A version that is already on npm is never replaced.

Consumers opt in with `npm install ayazmo@rc`, or with an exact version. A range such as `^0.6.8` never selects a prerelease.

## Publishing the stable release

1. On a branch from the prerelease branch: `yarn changeset pre exit`, then `GITHUB_TOKEN=<a token> yarn changeset version`. Versions become `0.7.0`, and `.changeset/pre.json` is removed.
2. Merge to `main`. The workflow publishes `0.7.0` under `latest`.

## One-time setup

The workflow publishes with npm trusted publishing, so no npm token is stored in GitHub.

1. **npm, for each of the four packages** (the package's settings page has a trusted publisher section): organization or user `ayazmojs`, repository `ayazmo`, workflow filename `release.yml` (the file name only, with the extension). Leave the environment name empty, because the workflow uses two environments. Under allowed actions, enable `npm publish`, and leave `npm dist-tag` off. npm does not check the configuration when you save it, and an unused configuration expires after 2 days, so set it up shortly before the first run.
2. **GitHub, Settings, Environments:**
   - `npm-latest`: deployment branches limited to `main`, and at least one required reviewer.
   - `npm-prerelease`: no reviewer is needed. Limit the deployment branches if you want to restrict which branches may publish a candidate.

   GitHub creates an environment with no protection the first time a workflow names it, so create both before the first run.

## If something goes wrong

- **`latest` moved by mistake.** The verify step fails and prints the exact command. Run it from an npm account that owns the package: `npm dist-tag add <package>@<previous version> latest`. The trusted publisher's `npm dist-tag` permission is off by default and should stay off, so the workflow can never move a tag and a person has to do this.
- **The publish step failed half way.** Re-run the workflow. Versions that are already on npm are skipped, so it only publishes what is missing.
- **A bad version is on npm.** Versions cannot be re-used. Publish a new version, and deprecate the bad one with `npm deprecate`.

## What to expect during a release

- **npm shows new versions late.** In the first real run the publish step finished in seconds, but the versions appeared on npm one to nine minutes later, and not all at the same time. The verify step waits up to 20 minutes before it judges.
- **Do not announce or install a release until the run is green.** For a stable release this matters most: for a few minutes `ayazmo@0.7.0` can be visible before `@ayazmo/core@0.7.0` is, and installing in that window fails.
- **The release tags are pushed right after the publish step**, before verification, so a slow or failed verification cannot lose them.

## Why the workflow is shaped this way

- **It publishes the `dist` that was built and tested.** `prepublishOnly` rebuilds each package, and that rebuild fails once `dist` exists (TS5055, from the `@ayazmo/utils` and `@ayazmo/core` import cycle). The workflow turns lifecycle scripts off for the publish step instead.
- **It does not pass `--tag` in pre mode.** This version of changesets refuses a custom tag in pre mode and uses the tag from `.changeset/pre.json`. Stable releases pass `--tag latest` explicitly.
- **Every package needs a stable release on npm before it can join a prerelease branch.** Changesets sends a package whose published versions are all prereleases to `latest`. The plan step fails instead.
- **`repository` is set in each package.json.** npm trusted publishing checks it against the GitHub repository.
