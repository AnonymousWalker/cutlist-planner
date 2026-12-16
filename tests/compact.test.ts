import { expect, it } from 'vitest'
import { choose, type Layout, type Rectangle } from '../src/application/planning'
import type { Job } from '../src/application/project'
import { compact } from '../src/infrastructure/compact'

function expectMatchingRectangles(replayed: Rectangle[], reported: Rectangle[]) {
  const byGeometry = (a: Rectangle, b: Rectangle) =>
    a.x - b.x || a.y - b.y || a.width - b.width || a.height - b.height

  expect(replayed.toSorted(byGeometry)).toEqual(reported.toSorted(byGeometry))
}

function alternatives(length: number, width: number, kerf: number, sizes: [number, number][]) {
  const job: Job = {
    material: 'Plywood',
    thickness: 48,
    kerf,
    stock: [{ length, width, quantity: 1 }],
    panels: sizes.map(([length, width]) => ({
      length,
      width,
      label: 'Panel',
      quantity: 1,
      canRotate: false,
    })),
  }
  const input: Layout = {
    stock: 0,
    cuts: [],
    offcuts: [],
    parts: job.panels.map((panel, row) => ({
      row,
      x: 0,
      y: 0,
      width: panel.length,
      height: panel.width,
    })),
  }
  const plans = (['vertical', 'horizontal'] as const).map((axis) => {
    const sheet = compact(job, input, axis)
    const pieces: Rectangle[] = [{ x: 0, y: 0, width: length, height: width }]
    for (const { piece, axis, offset } of sheet.cuts) {
      const index = pieces.findIndex((p) => p.x === piece.x && p.y === piece.y)
      expect(pieces.splice(index, 1)[0]).toEqual(piece)
      const end = offset + kerf
      expect(offset).toBeGreaterThan(0)
      expect(end).toBeLessThanOrEqual(axis === 'vertical' ? piece.width : piece.height)
      const children =
        axis === 'vertical'
          ? [
              { ...piece, width: offset },
              { ...piece, x: piece.x + end, width: piece.width - end },
            ]
          : [
              { ...piece, height: offset },
              { ...piece, y: piece.y + end, height: piece.height - end },
            ]
      pieces.push(...children.filter((p) => p.width && p.height))
    }
    expect(sheet.parts.map((part) => part.row).sort()).toEqual(input.parts.map((part) => part.row))
    const rectangles = sheet.parts.map(({ row, ...part }) => {
      expect([part.width, part.height]).toEqual(sizes[row])
      return part
    })
    expectMatchingRectangles(pieces, [...rectangles, ...sheet.offcuts])
    return { layouts: [sheet], unplaced: sizes.map(() => 0) }
  })
  return { job, plans }
}

it('rejects a duplicated reported rectangle that hides a missing piece', () => {
  const left = { x: 0, y: 0, width: 4, height: 6 }
  const right = { x: 5, y: 0, width: 4, height: 6 }

  expect(() => expectMatchingRectangles([left, right], [left, left])).toThrow()
})

it('trades a cut for a larger offcut only when waste is the priority', () => {
  const { job, plans } = alternatives(10, 10, 1, [
    [1, 3],
    [2, 3],
  ])
  expect(choose(job, plans.toReversed(), 'waste')).toMatchObject({ cuts: 4, largestOffcut: 70 })
  expect(choose(job, plans, 'cuts')).toMatchObject({ cuts: 3, largestOffcut: 60 })
})

it('replays a shared strip with exact kerf allowance or no kerf', () => {
  for (const kerf of [0, 8]) {
    const { job, plans } = alternatives(128 + kerf, 64 + kerf, kerf, [
      [64, 64],
      [64, 64],
    ])
    const plan = choose(job, plans, 'cuts')
    expect(plan.offcutCount).toBe(0)
    expect(plan.cuts).toBe(kerf ? 2 : 1)
  }
})

it('stacks the two rails above the large panel and leaves the left offcut intact', () => {
  const { job, plans } = alternatives(96 * 64, 48 * 64, 8, [
    [40 * 64, 24 * 64],
    [23 * 64, 4 * 64],
    [23 * 64, 4 * 64],
  ])
  for (const priority of ['cuts', 'waste'] as const) {
    const plan = choose(job, plans.toReversed(), priority)
    expect(plan.cuts).toBe(5)
    const sheet = plan.layouts[0]
    expect(sheet?.offcuts).toContainEqual({ x: 0, y: 0, width: 55.875 * 64, height: 48 * 64 })
    const rails = sheet?.parts.filter((part) => part.width === 23 * 64).sort((a, b) => a.y - b.y)
    expect(rails?.map((r) => [r.x / 64, r.y / 64])).toEqual([
      [73, 15.75],
      [73, 19.875],
    ])
  }
})
