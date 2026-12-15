import { execa } from 'execa'
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

// "owner/name" only, following GitHub's naming rules (owners start with an
// alphanumeric; names may start with a dot, as in ".github", but are never "."
// or ".."). Anything else (flags, URLs, paths) is rejected before it reaches git.
const REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9-]*\/(?!\.{1,2}$)[A-Za-z0-9_.-]+$/

/**
 * Copies the default branch of a GitHub repository into `dest`, without its
 * `.git` directory. Existing files in `dest` are overwritten.
 *
 * Uses a shallow `git clone` into a temporary directory. This replaced `tiged`,
 * which pins node-tar 6 (critical and high advisories, no maintained release).
 * `git` is already required by the CLI (`git init` after scaffolding).
 *
 * `baseUrl` exists so tests can point at a local repository.
 */
export async function cloneRepository (repo: string, dest: string, baseUrl = 'https://github.com/'): Promise<void> {
  if (!REPOSITORY.test(repo)) {
    throw new Error(`Invalid repository "${repo}". Expected the form "owner/name".`)
  }

  const tmp = await mkdtemp(path.join(tmpdir(), 'ayazmo-template-'))
  try {
    try {
      await execa('git', ['clone', '--depth', '1', '--quiet', '--', `${baseUrl}${repo}.git`, tmp], {
        // Fail instead of waiting for credentials when the repository is missing or private.
        env: { GIT_TERMINAL_PROMPT: '0' }
      })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error('git is required to download templates but was not found on your PATH.')
      }
      throw error
    }

    await cp(tmp, dest, {
      recursive: true,
      force: true,
      filter: (source) => path.basename(source) !== '.git'
    })
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
