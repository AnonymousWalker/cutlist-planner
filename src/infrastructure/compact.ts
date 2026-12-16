import type { Cut, Layout, Rectangle } from '../application/planning'
import type { Job } from '../application/project'

const area = (r: Rectangle) => r.width * r.height

// Reuse the solver's sheet assignments and orientations. A failed packing
// attempt leaves the original layout available to the planner.
export function compact(job: Job, layout: Layout, first: Cut['axis']): Layout {
  const stock = job.stock[layout.stock]
  if (!stock || layout.parts.length < 2) return layout
  const result: Layout = {
    stock: layout.stock,
    parts: [],
    cuts: [],
    offcuts: [{ x: 0, y: 0, width: stock.length, height: stock.width }],
  }
  const fits = (space: number, size: number) => space === size || space >= size + job.kerf
  function trim(piece: Rectangle, axis: Cut['axis'], size: number) {
    const vertical = axis === 'vertical'
    const span = vertical ? piece.width : piece.height
    if (span === size) return piece
    const offset = span - size - job.kerf
    if (offset === 0) {
      result.cuts.push({ piece, axis, offset: size })
      return vertical ? { ...piece, width: size } : { ...piece, height: size }
    }
    result.cuts.push({ piece, axis, offset })
    result.offcuts.push(vertical ? { ...piece, width: offset } : { ...piece, height: offset })
    return vertical
      ? { ...piece, x: piece.x + offset + job.kerf, width: size }
      : { ...piece, y: piece.y + offset + job.kerf, height: size }
  }

  const parts = layout.parts.toSorted(
    (a, b) => area(b) - area(a) || b.width - a.width || a.row - b.row,
  )
  for (const part of parts) {
    let best: Rectangle | undefined
    for (const piece of result.offcuts) {
      if (!fits(piece.width, part.width) || !fits(piece.height, part.height)) continue
      if (!best || area(piece) < area(best)) best = piece
    }
    if (!best) return layout
    result.offcuts.splice(result.offcuts.indexOf(best), 1)
    const panel =
      first === 'vertical'
        ? trim(trim(best, 'vertical', part.width), 'horizontal', part.height)
        : trim(trim(best, 'horizontal', part.height), 'vertical', part.width)
    result.parts.push({ ...panel, row: part.row })
  }
  return result
}
