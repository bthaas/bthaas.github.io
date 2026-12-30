import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import nextConfig from './next.config'

describe('GitHub Pages export', () => {
  it('ships the hydrated Next.js runtime instead of stripping it after build', () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as {
      dependencies: Record<string, string>
      scripts: Record<string, string>
    }

    expect(packageJson.scripts).not.toHaveProperty('postbuild')
    expect(existsSync(resolve(process.cwd(), 'scripts/strip-static-runtime.mjs'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'scripts/strip-static-runtime.test.ts'))).toBe(false)
  })

  it('installs the React motion and WebGL foundation for hydrated showpieces', () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { dependencies: Record<string, string> }

    expect(packageJson.dependencies).toMatchObject({
      '@gsap/react': expect.any(String),
      '@react-three/drei': expect.any(String),
      '@react-three/fiber': expect.any(String),
      three: expect.any(String),
    })
  })

  it('reserves a local source-owned home for vendored React Bits components', () => {
    const guide = readFileSync(
      resolve(process.cwd(), 'components/bits/README.md'),
      'utf8',
    )

    expect(guide).toContain('jsrepo')
    expect(guide).toContain('components/bits')
    expect(guide).toContain('TypeScript + CSS')
  })

  it('disables Jekyll processing so Next.js _next assets are served', () => {
    expect(existsSync(resolve(process.cwd(), 'public/.nojekyll'))).toBe(true)
  })

  it('uses a versioned asset prefix to bypass stale CDN 404 responses', () => {
    expect(nextConfig.assetPrefix).toBe('/static-v1')
  })

  it('keeps production CSS cacheable instead of duplicating it into every HTML route', () => {
    expect(nextConfig.experimental?.inlineCss).not.toBe(true)
  })

  it('copies generated Next.js assets into the prefixed deployment path', () => {
    const workflow = readFileSync(resolve(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')

    expect(workflow).toContain('npm run verify')
    expect(workflow).toContain('npm run prepare:deployment')
    expect(workflow).not.toContain('cp -R out/_next out/static-v1/_next')
  })

  describe('version.txt', () => {
    const writeVersion = (commit: string) => {
      const site = mkdtempSync(join(tmpdir(), 'version-'))
      try {
        mkdirSync(join(site, 'out'))
        execFileSync(process.execPath, [resolve(process.cwd(), 'scripts/write-version.mjs')], {
          cwd: site,
          env: { ...process.env, GITHUB_SHA: commit },
          stdio: 'pipe',
        })
        return readFileSync(join(site, 'out/version.txt'), 'utf8')
      } finally {
        rmSync(site, { force: true, recursive: true })
      }
    }

    it('names the commit the site was built from', () => {
      const commit = '0123456789abcdef0123456789abcdef01234567'

      expect(writeVersion(commit)).toBe(`${commit}\n`)
    })

    it('fails the build instead of publishing a version nobody can match', () => {
      expect(() => writeVersion('source')).toThrow(/full commit ID/)
    })

    it('is written by the step the deploy workflow runs', () => {
      const packageJson = JSON.parse(
        readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
      ) as { scripts: Record<string, string> }

      expect(packageJson.scripts['prepare:deployment']).toContain('scripts/write-version.mjs')
    })
  })

  it('previews the static export with the deployment server', () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as {
      engines?: { node?: string }
      scripts: Record<string, string>
    }

    expect(packageJson.engines?.node).toBe('22.x')
    expect(packageJson.scripts.preview).toBe(
      'npm run build && npm run prepare:deployment && npm run serve:deployment',
    )
    expect(packageJson.scripts.start).toBe('npm run preview')
  })

  it('starts the Atlas enhancement after hydration without competing with LCP', () => {
    const layout = readFileSync(resolve(process.cwd(), 'app/layout.tsx'), 'utf8')

    expect(layout).toContain("import Script from 'next/script'")
    expect(layout).toContain('strategy="lazyOnload"')
    expect(layout).not.toContain('<script src="/atlas.js"')
  })

  it('keeps the Brett Haas page title unchanged when the tab loses visibility', () => {
    const layout = readFileSync(resolve(process.cwd(), 'app/layout.tsx'), 'utf8')

    expect(layout).not.toContain('TitleWink')
    expect(existsSync(resolve(process.cwd(), 'components/motion/TitleWink.tsx'))).toBe(false)
  })

  it('builds the contact horizon as an independent lazy asset', () => {
    const builder = readFileSync(resolve(process.cwd(), 'scripts/build-atlas.mjs'), 'utf8')

    expect(builder).toContain("entryPoints: ['src/horizon/index.ts']")
    expect(builder).toContain("outfile: 'public/horizon.js'")
    expect(builder).toContain('__ATLAS_HORIZON_SOURCE__')
  })
})
