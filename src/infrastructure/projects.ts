import { projectSchema } from '../application/project'
import type { ProjectStore } from '../application/planning'

const key = 'cutlist-planner:project:v1'
function decode(json: string) {
  const data: unknown = JSON.parse(json)
  return projectSchema.parse(data)
}

export const projects: ProjectStore = {
  load() {
    const saved = localStorage.getItem(key)
    return saved ? decode(saved) : null
  },
  save(project) {
    localStorage.setItem(key, JSON.stringify(project))
  },
  async read(file) {
    if (file.size > 1_000_000) throw new Error('File too large')
    return decode(await file.text())
  },
  download(project) {
    const link = document.createElement('a')
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
    link.href = URL.createObjectURL(blob)
    link.download = (project.name.trim() || 'Project') + '.cutlist.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  },
}
