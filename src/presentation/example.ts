import type { Project } from '../application/project'

export const example: Project = {
  version: 1,
  name: 'Base cabinet',
  panels: [
    { label: 'Side', length: '34 1/2', width: '15 1/2', quantity: '2', grain: 'free' },
    { label: 'Shelf', length: '29', width: '14', quantity: '2', grain: 'free' },
    { label: 'Bottom', length: '27', width: '14', quantity: '1', grain: 'free' },
    { label: 'Door', length: '23', width: '13', quantity: '2', grain: 'free' },
    { label: 'Rail', length: '20', width: '4', quantity: '2', grain: 'free' },
  ],
  material: 'Birch plywood',
  stock: [{ length: '96', width: '48', quantity: '2' }],
  thickness: '3/4',
  kerfEnabled: true,
  kerf: '1/8',
  priority: 'waste',
}
