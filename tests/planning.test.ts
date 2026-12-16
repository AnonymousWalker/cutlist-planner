import { describe, expect, it } from 'vitest'
import { inches, parseInches } from '../src/application/measurements'
import { choose, type Candidate } from '../src/application/planning'
import { prepare, projectSchema, type Project } from '../src/application/project'

const input: Project = {
  version: 1,
  name: 'Test',
  priority: 'waste',
  kerf: '1/8',
  kerfEnabled: true,
  material: 'Stock',
  stock: [{ length: '48', width: '24', quantity: '2' }],
  panels: [{ label: 'Door', length: '20', width: '12', quantity: '1', grain: 'width' }],
}
describe('project input', () => {
  it('round-trips every supported fractional step', () => {
    for (let n = 0; n <= 128; n++) expect(parseInches(inches(n))).toBe(n)
    expect(parseInches('23 5/8"')).toBe(parseInches('23.625'))
  })
  it('prepares dimensions with equivalent fractions and trailing decimal zeros', () => {
    const job = prepare({
      ...input,
      stock: [{ length: '48.6250000', width: '24', quantity: '2' }],
      panels: [{ label: 'Door', length: '23 10/128', width: '12', quantity: '1', grain: 'length' }],
    })
    expect(job.stock[0]?.length).toBe(48 * 64 + 40)
    expect(job.panels[0]?.length).toBe(23 * 64 + 5)
  })
  it.each([
    '1/0',
    '-1',
    '4 9/8',
    '4--1/2',
    '1/3',
    '1/128',
    '2..3',
    '0.0001',
    '140737488355327.984374',
    '9007199254740991/32',
    '',
  ])('rejects %s instead of rounding', (value) => {
    expect(() => parseInches(value)).toThrow()
  })
  it('locks cross-grain dimensions and respects disabled kerf', () => {
    const job = prepare(input)
    expect(job.panels[0]).toMatchObject({ length: 12 * 64, width: 20 * 64, canRotate: false })
    expect(job.kerf).toBe(8)
    expect(prepare({ ...input, kerfEnabled: false }).kerf).toBe(0)
  })
  it('rejects unsupported project files and incomplete jobs', () => {
    expect(projectSchema.safeParse({ ...input, version: 2 }).success).toBe(false)
    expect(() => prepare({ ...input, panels: [] })).toThrow(/panel/)
  })
  it('opens older projects without retaining stock thickness', () => {
    const draft = projectSchema.parse({ ...input, thickness: '3/4' })
    expect(draft).toEqual(input)
    expect(prepare(draft)).not.toHaveProperty('thickness')
  })
})

describe('selection', () => {
  it('prefers a complete candidate even if a partial has zero waste and cuts', () => {
    const complete: Candidate = {
      unplaced: [0],
      layouts: [
        {
          stock: 0,
          offcuts: [],
          parts: [{ row: 0, x: 0, y: 0, width: 12 * 64, height: 20 * 64 }],
          cuts: [
            {
              piece: { x: 0, y: 0, width: 48 * 64, height: 24 * 64 },
              axis: 'vertical',
              offset: 12 * 64,
            },
          ],
        },
      ],
    }
    const empty: Candidate = { unplaced: [1], layouts: [] }
    for (const priority of ['cuts', 'waste'] as const) {
      const plan = choose(prepare(input), [empty, complete], priority)
      expect(plan.placed).toBe(1)
      expect(plan.waste).toBe((48 * 24 - 12 * 20) * 64 * 64)
    }
  })
})
