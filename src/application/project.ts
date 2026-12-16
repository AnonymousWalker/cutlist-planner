import { z } from 'zod'
import { parseInches, unitsPerInch } from './measurements'

const dimension = z.string().max(24)
const label = z.string().max(60)
const row = z.object({
  length: dimension,
  width: dimension,
  quantity: z.string().max(5),
})
const panel = row.extend({ label, grain: z.enum(['free', 'length', 'width']) })

// Drafts can contain unfinished edits. Only a validated job reaches the optimizer.
export const projectSchema = z.object({
  version: z.literal(1),
  name: z.string().max(80),
  material: label,
  panels: z.array(panel).max(100),
  stock: z.array(row).max(30),
  kerfEnabled: z.boolean(),
  kerf: dimension,
  thickness: dimension,
  priority: z.enum(['waste', 'cuts']),
})
export type Project = z.infer<typeof projectSchema>
export type Panel = z.infer<typeof panel>
export type Stock = z.infer<typeof row>

function measure(input: string, field: string) {
  try {
    const value = parseInches(input)
    if (value > 0 && value <= 1000 * unitsPerInch) return value
  } catch {
    throw new Error(field + ' must be in inches to 1/64 precision, e.g. 12 1/2.')
  }
  throw new Error(field + ' must be greater than 0 and at most 1,000 inches.')
}

function size(row: Stock, field: string) {
  const quantity = Number(row.quantity)
  if (!/^\d+$/.test(row.quantity) || quantity < 1 || quantity > 500) {
    throw new Error(field + ' quantity must be a whole number from 1 to 500.')
  }
  return {
    length: measure(row.length, field + ' length'),
    width: measure(row.width, field + ' width'),
    quantity,
  }
}

export function prepare(project: Project) {
  if (!project.panels.length || !project.stock.length) {
    throw new Error('Add a panel and a stock sheet to calculate a plan.')
  }
  const panels = project.panels.map((row, i) => {
    const part = size(row, 'Panel ' + (i + 1))
    // Stock grain runs along its length. Pre-orient cross-grain parts.
    const oriented =
      row.grain === 'width' ? { ...part, length: part.width, width: part.length } : part
    return {
      ...oriented,
      label: row.label.trim() || 'Panel ' + (i + 1),
      canRotate: row.grain === 'free',
    }
  })
  if (panels.reduce((n, p) => n + p.quantity, 0) > 500) {
    throw new Error('This preview supports up to 500 panels per job.')
  }
  return {
    panels,
    material: project.material.trim() || 'Sheet stock',
    stock: project.stock.map((row, i) => size(row, 'Sheet ' + (i + 1))),
    kerf: project.kerfEnabled ? measure(project.kerf, 'Kerf') : 0,
    thickness: measure(project.thickness, 'Thickness'),
  }
}
export type Job = ReturnType<typeof prepare>
