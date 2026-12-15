import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Shallow-merges `changes` into the package.json in `dir`, keeping the file's
 * indentation, line endings and trailing newline.
 *
 * Replaces `@npmcli/package-json`, which the CLI only used for this, and whose
 * fixed releases need Node 22.
 */
export async function updatePackageJson (dir: string, changes: Record<string, unknown>): Promise<void> {
  const file = path.join(dir, 'package.json')
  const raw = await readFile(file, 'utf8')
  const indent = /^[ \t]+(?=")/m.exec(raw)?.[0] ?? '  '
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const updated = JSON.stringify({ ...JSON.parse(raw), ...changes }, null, indent)
  await writeFile(file, updated.replace(/\n/g, eol) + eol)
}
