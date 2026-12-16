import {
  solve2dStaged,
  type FirstStageAxis2D,
  type StagedTree2D,
} from '@0xdoublesharp/bin-packing-wasm/two-d/web'
import { chooseLayoutVariants, type Candidate, type Layout } from '../application/planning'
import { compact } from './compact'
import type { Job } from '../application/project'

function layout(tree: StagedTree2D, stock: number): Layout {
  const result: Layout = { stock, parts: [], offcuts: [], cuts: [] }
  function walk(index: number) {
    const node = tree.nodes[index]
    if (!node) throw new Error('Missing cut in solver output.')
    const { region, action } = node
    switch (action.kind) {
      case 'cut':
        result.cuts.push({ piece: region, axis: action.axis, offset: action.offset })
        action.children.forEach(walk)
        break
      case 'waste':
        result.offcuts.push(region)
        break
      case 'part':
        result.parts.push({ ...region, row: action.demand_index })
        break
    }
  }
  walk(0)
  return result
}

export function generate(job: Job) {
  const tooNarrow = job.stock.findIndex(
    (sheet) => Math.min(sheet.length, sheet.width) <= 2 * job.kerf,
  )
  if (tooNarrow !== -1) {
    throw new Error(
      'Sheet ' +
        (tooNarrow + 1) +
        ': the optimizer requires both dimensions to be greater than twice the saw kerf.',
    )
  }
  const demands = job.panels.map((part, index) => ({
    name: String(index),
    width: part.length,
    height: part.width,
    quantity: part.quantity,
    can_rotate: part.canRotate,
  }))
  const all = job.stock.map((sheet, index) => ({
    name: String(index),
    width: sheet.length,
    height: sheet.width,
    quantity: sheet.quantity,
    kerf: job.kerf,
  }))
  const inventories = all.length === 1 ? [all] : [all, ...all.map((sheet) => [sheet])]
  const axes: FirstStageAxis2D[] = ['any', 'horizontal', 'vertical']
  const options: Candidate[] = []
  for (const sheets of inventories) {
    for (const first_axis of axes) {
      const result = solve2dStaged(
        {
          packing: { problem: { sheets, demands } },
          rules: { first_axis },
        },
        { beam_width: 12, max_states: 4000 },
      )
      const layouts = result.trees.map((tree, i) => {
        const sheet = result.solution.layouts[i]
        if (!sheet) throw new Error('Missing sheet in solver output.')
        return layout(tree, Number(sheet.sheet_name))
      })
      const unplaced = result.unplaced_quantities
      options.push({ layouts, unplaced })
      const groupedPlans = chooseLayoutVariants(
        layouts.map((sheet) => [
          sheet,
          compact(job, sheet, 'vertical'),
          compact(job, sheet, 'horizontal'),
        ]),
      )
      for (const grouped of Object.values(groupedPlans)) {
        if (grouped.some((sheet, i) => sheet !== layouts[i])) {
          options.push({ layouts: grouped, unplaced })
        }
      }
    }
  }
  return options
}
