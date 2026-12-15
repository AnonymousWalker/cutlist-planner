import { useEffect, useRef, useState } from 'react'
import { Pencil, Printer } from 'lucide-react'
import type { Planner, Plan } from '../application/planning'
import type { Project } from '../application/project'
import { Editor } from './Editor'
import { Results } from './Results'
import { example } from './example'

type Calculation =
  | { kind: 'pending' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; input: Project; plan: Plan }

export function App({ plan }: { plan: Planner }) {
  const [project, edit] = useState(example)
  const [calculation, setCalculation] = useState<Calculation>({ kind: 'pending' })
  const [selected, select] = useState<number | null>(null)
  const [revision, setRevision] = useState(0)
  const title = useRef<HTMLInputElement>(null)
  const running = useRef(false)
  const busy = calculation.kind === 'pending'
  const current =
    calculation.kind === 'done' &&
    JSON.stringify({ ...calculation.input, name: project.name }) === JSON.stringify(project)

  async function calculate(input: Project) {
    if (running.current) return
    running.current = true
    setCalculation({ kind: 'pending' })
    try {
      const result = await plan(input)
      setCalculation({ kind: 'done', input, plan: result })
      setRevision((n) => n + 1)
    } catch (error) {
      setCalculation({
        kind: 'error',
        message: error instanceof Error ? error.message : 'Calculation failed.',
      })
    } finally {
      running.current = false
    }
  }
  useEffect(() => {
    void calculate(example)
  }, [])

  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <img src="/mark.svg" alt="" />
            Cutlist Planner
          </div>
          <div className="title">
            <input
              aria-label="Project name"
              ref={title}
              value={project.name}
              placeholder="Untitled project"
              size={Math.max(4, project.name.length)}
              maxLength={80}
              onChange={(e) => edit({ ...project, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            <button aria-label="Rename project" onClick={() => title.current?.select()}>
              <Pencil />
            </button>
          </div>
          <div className="actions">
            <button
              aria-label="Print plan"
              className="print"
              disabled={!current || !calculation.plan.layouts.length}
              onClick={() => window.print()}
            >
              <Printer />
              <span>Print plan</span>
            </button>
          </div>
        </nav>
      </header>
      <main>
        <Editor
          project={project}
          edit={edit}
          busy={busy}
          calculate={() => void calculate(project)}
          selected={selected}
          highlight={select}
        />
        {calculation.kind === 'done' ? (
          <Results
            key={revision}
            project={current ? project : calculation.input}
            plan={calculation.plan}
            stale={!current}
            selected={selected}
            highlight={select}
          />
        ) : (
          <div className="card message" role={busy ? 'status' : 'alert'}>
            {calculation.kind === 'error' ? calculation.message : 'Calculating your cutting plan…'}
          </div>
        )}
      </main>
    </>
  )
}
