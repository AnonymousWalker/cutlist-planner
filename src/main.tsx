import { createRoot } from 'react-dom/client'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root.')
createRoot(root).render(<h1>Cutlist Planner</h1>)
