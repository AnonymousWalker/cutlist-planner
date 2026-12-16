import { prepare, type Job, type Project } from './project'

export type Rectangle = { x: number; y: number; width: number; height: number }
export type Part = Rectangle & { row: number }
export type Cut = { piece: Rectangle; axis: 'vertical' | 'horizontal'; offset: number }
export type Layout = {
  stock: number
  parts: Part[]
  offcuts: Rectangle[]
  cuts: Cut[]
}
export type Candidate = { layouts: Layout[]; unplaced: number[] }
export type Optimizer = (job: Job) => Promise<Candidate[]>

function scoreLayout(layout: Layout) {
  return {
    cuts: layout.cuts.length,
    largestOffcut: layout.offcuts.reduce(
      (max, piece) => Math.max(max, piece.width * piece.height),
      0,
    ),
    offcutCount: layout.offcuts.length,
  }
}

type LayoutScore = ReturnType<typeof scoreLayout>
type Priority = Project['priority']

function compareScores(a: LayoutScore, b: LayoutScore, priority: Priority, waste = 0) {
  const cuts = a.cuts - b.cuts
  const reusable = b.largestOffcut - a.largestOffcut
  const order = priority === 'waste' ? waste || reusable || cuts : cuts || waste || reusable
  return order || a.offcutCount - b.offcutCount
}

export function chooseLayoutVariants(
  alternativesBySheet: ReadonlyArray<readonly [Layout, ...Layout[]]>,
): Record<Priority, Layout[]> {
  const sheets = alternativesBySheet.map((alternatives) => {
    const variants = alternatives.map((layout) => ({ layout, ...scoreLayout(layout) }))
    const baseline = variants.reduce((a, b) => {
      const order = a.cuts - b.cuts || a.offcutCount - b.offcutCount
      return order <= 0 ? a : b
    })
    return { variants, baseline }
  })
  const largestOffcut = sheets.reduce(
    (max, { baseline }) => Math.max(max, baseline.largestOffcut),
    0,
  )

  function select(priority: Priority) {
    let bestScore: LayoutScore = { cuts: 0, largestOffcut, offcutCount: 0 }
    let swap: { index: number; layout: Layout } | undefined
    // The largest offcut comes from one sheet. Once that sheet is chosen,
    // the baseline minimizes cuts and offcut count on all the other sheets.
    for (const [index, { variants, baseline }] of sheets.entries()) {
      for (const variant of variants) {
        const score = {
          cuts: variant.cuts - baseline.cuts,
          largestOffcut: variant.largestOffcut,
          offcutCount: variant.offcutCount - baseline.offcutCount,
        }
        if (compareScores(score, bestScore, priority) < 0) {
          bestScore = score
          swap = { index, layout: variant.layout }
        }
      }
    }
    const layouts = sheets.map(({ baseline }) => baseline.layout)
    if (swap) layouts[swap.index] = swap.layout
    return layouts
  }

  return { waste: select('waste'), cuts: select('cuts') }
}

function score(job: Job, candidate: Candidate) {
  let used = 0,
    area = 0,
    cuts = 0,
    placed = 0,
    largestOffcut = 0,
    offcutCount = 0
  for (const sheet of candidate.layouts) {
    const stock = job.stock[sheet.stock]
    if (!stock) throw new Error('Unknown stock sheet.')
    const sheetScore = scoreLayout(sheet)
    area += stock.length * stock.width
    cuts += sheetScore.cuts
    placed += sheet.parts.length
    offcutCount += sheetScore.offcutCount
    largestOffcut = Math.max(largestOffcut, sheetScore.largestOffcut)
    for (const part of sheet.parts) used += part.width * part.height
  }
  const missing = candidate.unplaced.reduce((sum, n) => sum + n, 0)
  return {
    ...candidate,
    job,
    used,
    area,
    waste: area - used,
    cuts,
    placed,
    missing,
    largestOffcut,
    offcutCount,
  }
}
export type Plan = ReturnType<typeof score>

export function choose(job: Job, candidates: Candidate[], priority: Priority) {
  const plans = candidates.map((candidate) => score(job, candidate))
  const complete = plans.filter((p) => p.missing === 0)
  // Until Q19 is resolved, keep the full-inventory solver's first partial
  // result and only compare alternatives fulfilling the same demand.
  const baseline = plans[0]
  if (!baseline) throw new Error('The optimizer returned no plans.')
  const pool = complete.length
    ? complete
    : plans.filter((p) => p.unplaced.every((n, i) => n === baseline.unplaced[i]))
  return pool.reduce((a, b) => (compareScores(a, b, priority, a.waste - b.waste) <= 0 ? a : b))
}

export function createPlanner(optimize: Optimizer) {
  return async (project: Project) => {
    const job = prepare(project)
    return choose(job, await optimize(job), project.priority)
  }
}

export type Planner = ReturnType<typeof createPlanner>
export type ProjectStore = {
  load(): Project | null
  save(project: Project): void
  read(file: Blob): Promise<Project>
  download(project: Project): void
}
