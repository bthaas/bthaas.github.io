import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// The deploy watcher reads /version.txt to tell which commit is live.
const commit =
  process.env.GITHUB_SHA ??
  execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
if (!/^[0-9a-f]{40}$/.test(commit)) {
  throw new Error(`Expected a full commit ID for version.txt, got: ${commit}`)
}
await writeFile(resolve(process.cwd(), 'out/version.txt'), `${commit}\n`, 'utf8')
