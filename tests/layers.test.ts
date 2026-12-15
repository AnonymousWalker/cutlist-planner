import { readFileSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'

// These are direct source dependencies, including type-only imports.
it('keeps layer imports pointed at the application and composition in main', () => {
  const source = resolve('src')
  for (const file of readdirSync(source, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(file) || file === 'main.tsx') continue
    const layer = file.split(/[\\/]/)[0]
    const path = resolve(source, file)
    const code = readFileSync(path, 'utf8')
    const imports = code.matchAll(/(?:\bfrom\s+|\bimport\s*\(?\s*|new URL\(\s*)['"]([^'"]+)['"]/g)
    for (const [, specifier] of imports) {
      if (!specifier) continue
      const message = file + ' imports ' + specifier
      if (specifier.startsWith('.')) {
        const target = relative(source, resolve(dirname(path), specifier)).split(/[\\/]/)[0]
        expect([layer, 'application'], message).toContain(target)
      } else if (layer === 'application') {
        expect(specifier, message).toBe('zod')
      } else if (layer === 'presentation') {
        expect(specifier, message).not.toContain('@0xdoublesharp/')
      }
    }
  }
})
