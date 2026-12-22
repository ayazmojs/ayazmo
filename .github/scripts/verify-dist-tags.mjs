#!/usr/bin/env node
// Checks the registry after a publish. Run it twice around `changeset publish`:
//
//   node verify-dist-tags.mjs snapshot <file>            record each package's current `latest`
//   node verify-dist-tags.mjs verify <channel> <tag> <file>
//
// verify fails the job if
//   - a prerelease moved `latest` (it must stay exactly where the snapshot left it), or
//   - the prerelease tag does not point at the version in the repository, or
//   - a stable release did not move `latest` to the version in the repository.
//
// A failed check prints the command that puts `latest` back. The trusted publisher is set up
// without the dist-tag permission on purpose, so a person has to run that command.

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = process.env.RELEASE_ROOT ?? process.cwd()
const registry = process.env.RELEASE_REGISTRY ?? 'https://registry.npmjs.org/'
const attempts = Number(process.env.VERIFY_ATTEMPTS ?? 10)
const delayMs = Number(process.env.VERIFY_DELAY_MS ?? 6000)

function packages () {
  const rootPackage = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const found = []
  for (const pattern of rootPackage.workspaces ?? []) {
    const base = path.join(root, pattern.replace(/\/\*$/, ''))
    for (const entry of fs.readdirSync(base)) {
      const file = path.join(base, entry, 'package.json')
      if (!fs.existsSync(file)) continue
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (!pkg.private) found.push({ name: pkg.name, version: pkg.version })
    }
  }
  return found
}

function distTags (name) {
  const result = spawnSync('npm', ['view', name, 'dist-tags', '--registry', registry, '--json'], { encoding: 'utf8' })
  if (result.status === 0) return JSON.parse(result.stdout)
  if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) return {}
  throw new Error(`npm view ${name} failed: ${(result.stderr || result.stdout).trim().split('\n')[0]}`)
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const [mode, ...args] = process.argv.slice(2)

if (mode === 'snapshot') {
  const [file] = args
  const snapshot = {}
  for (const { name } of packages()) snapshot[name] = distTags(name).latest ?? null
  fs.writeFileSync(file, JSON.stringify(snapshot, null, 2) + '\n')
  console.log('latest before publish:')
  for (const [name, latest] of Object.entries(snapshot)) console.log(`  ${name}: ${latest ?? '(never published)'}`)
} else if (mode === 'verify') {
  const [channel, tag, file] = args
  const before = JSON.parse(fs.readFileSync(file, 'utf8'))
  const problems = []
  for (const { name, version } of packages()) {
    let tags
    let ok = false
    let reason = ''
    let latestMoved = false
    // The registry can take a few seconds to show a new version.
    for (let attempt = 1; attempt <= attempts && !ok; attempt++) {
      tags = distTags(name)
      if (channel === 'latest') {
        ok = tags.latest === version
        reason = `latest is ${tags.latest ?? '(none)'}, expected ${version}`
      } else {
        const tagOk = tags[tag] === version
        const latestOk = (tags.latest ?? null) === before[name]
        ok = tagOk && latestOk
        latestMoved = !latestOk
        reason = !tagOk
          ? `${tag} is ${tags[tag] ?? '(none)'}, expected ${version}`
          : `latest moved to ${tags.latest ?? '(none)'}, expected it to stay ${before[name] ?? '(none)'}`
      }
      if (!ok && attempt < attempts) await sleep(delayMs)
    }
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}@${version}  ${JSON.stringify(tags)}`)
    if (!ok) problems.push({ name, reason, latestMoved })
  }
  if (problems.length > 0) {
    for (const { name, reason } of problems) console.error(`::error::${name}: ${reason}`)
    const moved = problems.filter(p => channel !== 'latest' && p.latestMoved && before[p.name])
    if (moved.length > 0) {
      console.error('latest moved. Put it back with an npm account that owns the package:')
      for (const { name } of moved) console.error(`  npm dist-tag add ${name}@${before[name]} latest --registry ${registry}`)
    }
    process.exit(1)
  }
} else {
  console.error('usage: verify-dist-tags.mjs snapshot <file> | verify <channel> <tag> <file>')
  process.exit(2)
}
