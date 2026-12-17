import { Analytics } from '@vercel/analytics/react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import './presentation/style.css'
import { createPlanner } from './application/planning'
import { createOptimizer } from './infrastructure/optimizer'
import { projects } from './infrastructure/projects'
import { App } from './presentation/App'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root.')
createRoot(root).render(
  <>
    <App plan={createPlanner(createOptimizer())} store={projects} />
    <Analytics />
  </>,
)
