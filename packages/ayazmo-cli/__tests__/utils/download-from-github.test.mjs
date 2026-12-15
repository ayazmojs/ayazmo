import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { cloneRepository } from '../../dist/utils/download-from-github.js'

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd, stdio: 'pipe' })

describe('cloneRepository', () => {
  let root
  let baseUrl

  before(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ayazmo-clone-test-'))
    const repo = path.join(root, 'origin', 'template.git')
    fs.mkdirSync(path.join(repo, 'src'), { recursive: true })
    fs.writeFileSync(path.join(repo, 'package.json'), '{"name":"from-template"}')
    fs.writeFileSync(path.join(repo, 'src', 'index.js'), 'export default 1\n')
    git(repo, 'init', '-q', '-b', 'main')
    git(repo, 'add', '.')
    git(repo, 'commit', '-q', '-m', 'init')
    baseUrl = `file://${root}/`
  })

  after(() => fs.rmSync(root, { recursive: true, force: true }))

  it('copies the repository into an existing directory without its .git', async () => {
    const dest = path.join(root, 'dest-1')
    fs.mkdirSync(dest)
    fs.writeFileSync(path.join(dest, 'keep.txt'), 'mine')
    fs.writeFileSync(path.join(dest, 'package.json'), 'old')

    await cloneRepository('origin/template', dest, baseUrl)

    assert.equal(fs.readFileSync(path.join(dest, 'package.json'), 'utf8'), '{"name":"from-template"}')
    assert.equal(fs.readFileSync(path.join(dest, 'src', 'index.js'), 'utf8'), 'export default 1\n')
    assert.equal(fs.readFileSync(path.join(dest, 'keep.txt'), 'utf8'), 'mine')
    assert.equal(fs.existsSync(path.join(dest, '.git')), false)
  })

  it('leaves no temporary clone behind', async () => {
    const before = fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('ayazmo-template-'))
    const dest = path.join(root, 'dest-2')
    fs.mkdirSync(dest)
    await cloneRepository('origin/template', dest, baseUrl)
    await assert.rejects(cloneRepository('origin/missing', dest, baseUrl))
    const after = fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('ayazmo-template-'))
    assert.deepEqual(after.sort(), before.sort())
  })

  it('rejects anything that is not owner/name before running git', async () => {
    for (const bad of ['--upload-pack=touch /tmp/x/y', 'a/b/c', '../x', 'owner/..', 'owner/.', '-x/y', 'owner', 'owner/na me', 'file:///etc/passwd', '']) {
      await assert.rejects(cloneRepository(bad, path.join(root, 'never')), /Invalid repository/, bad)
    }
    assert.equal(fs.existsSync(path.join(root, 'never')), false)
  })

  it('fails when the repository does not exist', async () => {
    await assert.rejects(cloneRepository('origin/missing', path.join(root, 'dest-3'), baseUrl))
  })
})
