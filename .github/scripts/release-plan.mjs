#!/usr/bin/env node
// Decides what the Release workflow may do for the ref it runs on.
//
//   main                      -> stable release, npm dist-tag `latest`
//   any other branch          -> prerelease, dist-tag from .changeset/pre.json (for example `rc`),
//                                but only if the branch is deliberately in changesets pre mode
//   anything else             -> skip
//
// It never publishes. It only prints a plan and sets step outputs, so the publish job
// can rely on a single decision that is easy to test. Every inconsistent state fails
// closed: an npm version can never be re-used, so a wrong publish cannot be taken back.
//
// Environment (all optional outside CI):
//   GITHUB_REF_NAME, GITHUB_REF_TYPE  the ref the workflow runs on
//   RELEASE_ROOT                      repository root (default: cwd)
//   RELEASE_STABLE_BRANCH             the branch that releases `latest` (default: main)
//   RELEASE_REGISTRY                  registry used by --check-registry (default: npmjs)
// Flags:
//   --check-registry                  skip when every package version is already on the registry

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = process.env.RELEASE_ROOT ?? process.cwd()
const ref = process.env.GITHUB_REF_NAME ?? ''
const refType = process.env.GITHUB_REF_TYPE ?? 'branch'
const stableBranch = process.env.RELEASE_STABLE_BRANCH ?? 'main'
const registry = process.env.RELEASE_REGISTRY ?? 'https://registry.npmjs.org/'
const checkRegistry = process.argv.includes('--check-registry')

const PRERELEASE = /^\d+\.\d+\.\d+-([0-9A-Za-z-]+)(?:\.[0-9A-Za-z-]+)*(?:\+.*)?$/
const STABLE = /^\d+\.\d+\.\d+(?:\+.*)?$/
const SAFE_TAG = /^[a-z][a-z0-9-]*$/

function readJson (file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw new Error(`Cannot read ${file}: ${error.message}`)
  }
}

function publishablePackages () {
  const rootPackage = readJson(path.join(root, 'package.json'))
  if (!rootPackage) fail('No package.json at the repository root.')
  const found = []
  for (const pattern of rootPackage.workspaces ?? []) {
    if (!pattern.endsWith('/*')) fail(`Unsupported workspace pattern "${pattern}". Only "dir/*" is handled.`)
    const base = path.join(root, pattern.slice(0, -2))
    for (const entry of fs.existsSync(base) ? fs.readdirSync(base) : []) {
      const pkg = readJson(path.join(base, entry, 'package.json'))
      if (pkg && !pkg.private) found.push({ name: pkg.name, version: pkg.version })
    }
  }
  if (found.length === 0) fail('No publishable workspace packages found.')
  return found
}

function fail (message) {
  console.error(`::error::${message}`)
  process.exit(1)
}

function finish (plan) {
  const lines = [
    `ref:      ${ref || '(none)'}`,
    `channel:  ${plan.channel}`,
    `dist-tag: ${plan.tag || '-'}`,
    `reason:   ${plan.reason}`
  ]
  console.log(lines.join('\n'))
  if (plan.warning) console.log(`::warning::${plan.warning}`)

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT,
      `channel=${plan.channel}\ntag=${plan.tag ?? ''}\nreason=${plan.reason}\n`)
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      `### Release plan\n\n| | |\n|---|---|\n| ref | \`${ref}\` |\n| channel | **${plan.channel}** |\n` +
      `| dist-tag | \`${plan.tag || '-'}\` |\n| reason | ${plan.reason} |\n`)
  }
  process.exit(0)
}

function isPublished (name, version) {
  const result = spawnSync('npm', ['view', `${name}@${version}`, 'version', '--registry', registry, '--json'], { encoding: 'utf8' })
  if (result.status === 0) return true
  if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) return false
  // Anything other than "does not exist" is unknown. Do not guess in either direction.
  fail(`Could not tell whether ${name}@${version} is on ${registry}: ${(result.stderr || result.stdout).trim().split('\n')[0]}`)
}

function stableVersionExists (name) {
  const result = spawnSync('npm', ['view', name, 'versions', '--registry', registry, '--json'], { encoding: 'utf8' })
  if (result.status !== 0) {
    if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) return false
    fail(`Could not list the versions of ${name} on ${registry}: ${(result.stderr || result.stdout).trim().split('\n')[0]}`)
  }
  const versions = [].concat(JSON.parse(result.stdout))
  return versions.some(version => STABLE.test(version))
}

function skipIfAlreadyPublished (packages, plan) {
  if (!checkRegistry) return plan
  const pending = packages.filter(p => !isPublished(p.name, p.version))
  if (pending.length === 0) {
    return {
      channel: 'skip',
      tag: '',
      reason: `every package version is already on ${registry} (${packages.map(p => `${p.name}@${p.version}`).join(', ')}). ` +
        'To publish new code, add a changeset and run `changeset version`.'
    }
  }
  if (plan.channel === 'prerelease') {
    // changesets sends a package whose published versions are all prereleases to `latest`
    // (its "first release" rule). That is right for a stable release and wrong here.
    const noBaseline = pending.filter(p => !stableVersionExists(p.name))
    if (noBaseline.length > 0) {
      fail(`These packages have no stable release on ${registry}: ${noBaseline.map(p => p.name).join(', ')}. ` +
        'Changesets would publish them to "latest" from a prerelease branch. Publish their first stable version from main.')
    }
  }
  return plan
}

// ---- decide ---------------------------------------------------------------

if (refType !== 'branch' || !ref) {
  finish({ channel: 'skip', tag: '', reason: `ref type "${refType}" is not a branch` })
}

// A pull request run has a ref like "17/merge" and must never publish, whatever the files say.
const event = process.env.GITHUB_EVENT_NAME ?? ''
if (event === 'pull_request' || event === 'pull_request_target') {
  finish({ channel: 'skip', tag: '', reason: `"${event}" events never publish` })
}

const packages = publishablePackages()
const pre = readJson(path.join(root, '.changeset', 'pre.json'))
const inPreMode = pre?.mode === 'pre'

if (ref === stableBranch) {
  if (inPreMode) {
    finish({
      channel: 'skip',
      tag: '',
      reason: `${stableBranch} is still in changesets pre mode (tag "${pre.tag}"), so it must not release`,
      warning: `${stableBranch} is in pre mode. Nothing was published. To release the stable version run ` +
        '`yarn changeset pre exit` and `yarn changeset version`, then merge that change.'
    })
  }
  const prerelease = packages.filter(p => !STABLE.test(p.version))
  if (prerelease.length > 0) {
    fail(`${stableBranch} releases "latest", but these versions are not stable: ` +
      prerelease.map(p => `${p.name}@${p.version}`).join(', '))
  }
  finish(skipIfAlreadyPublished(packages, {
    channel: 'latest',
    tag: 'latest',
    reason: `${stableBranch} with stable versions: ${packages.map(p => `${p.name}@${p.version}`).join(', ')}`
  }))
}

// Any other branch can only publish a prerelease, and only after deliberately entering pre mode.
if (!inPreMode) {
  finish({
    channel: 'skip',
    tag: '',
    reason: `branch "${ref}" is not in changesets pre mode (no .changeset/pre.json with mode "pre"), so it cannot publish`
  })
}

const tag = pre.tag
if (typeof tag !== 'string' || !SAFE_TAG.test(tag) || tag === 'latest') {
  fail(`.changeset/pre.json has the tag ${JSON.stringify(tag)}. A prerelease tag must be a lowercase word other than "latest".`)
}
const wrong = packages.filter(p => PRERELEASE.exec(p.version)?.[1] !== tag)
if (wrong.length > 0) {
  fail(`Branch "${ref}" is in pre mode with tag "${tag}", but these versions are not "-${tag}.N" prereleases: ` +
    wrong.map(p => `${p.name}@${p.version}`).join(', ') + '. Run `yarn changeset version`.')
}

finish(skipIfAlreadyPublished(packages, {
  channel: 'prerelease',
  tag,
  reason: `branch "${ref}" in pre mode: ${packages.map(p => `${p.name}@${p.version}`).join(', ')}`
}))
