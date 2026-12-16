import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'

it('enforces layer boundaries on imports, re-exports, worker URLs and browser APIs', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'cutlist-lint-'))
  const valid = {
    'main.tsx': "import './presentation/App'; import './infrastructure/solver'",
    'application/job.ts': "import 'zod'; import './planning'",
    'presentation/App.tsx': "import 'react'; import '../application/job'",
    'infrastructure/solver.ts':
      "import '../application/job'; new URL('./worker.ts', import.meta.url)",
  }
  const invalid = {
    'shared.ts': 'export const value = 1',
    'application/ui.ts': "import type { UI } from '../presentation/App'; export type { UI }",
    'application/vendor.ts': "import 'react'",
    'application/dom.ts': 'document.title = "job"',
    'presentation/nested/bad.ts': "export * from '../../infrastructure/solver'",
    'presentation/lazy.ts': 'import(/* async */ `../infrastructure/solver`)',
    'presentation/worker.ts': "new URL('../infrastructure/solver.ts', import.meta.url)",
    'presentation/storage.ts': 'window.localStorage.clear()',
    'presentation/vendor.ts': "import '@0xdoublesharp/bin-packing-wasm/two-d/web'",
    'infrastructure/view.ts': "export type UI = import('../presentation/App').UI",
    'infrastructure/main.ts': "import '../main'",
  }
  try {
    cpSync('lint', join(cwd, 'lint'), { recursive: true })
    cpSync('.oxlintrc.json', join(cwd, '.oxlintrc.json'))
    for (const [file, code] of Object.entries({ ...valid, ...invalid })) {
      const path = join(cwd, 'src', file)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, code)
    }
    const result = spawnSync(
      process.execPath,
      [resolve('node_modules/oxlint/bin/oxlint'), '-f', 'json', 'src'],
      { cwd, encoding: 'utf8' },
    )
    expect(result.status, result.stderr).toBe(1)
    const { diagnostics } = JSON.parse(result.stdout)
    expect(
      diagnostics.map((d: { filename: string }) => d.filename.replaceAll('\\', '/')).sort(),
    ).toEqual(
      Object.keys(invalid)
        .map((file) => 'src/' + file)
        .sort(),
    )
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
