import { useEffect, useRef, useState } from 'react'
import { CheckCheck, Download, FolderOpen, Pencil, Printer, X } from 'lucide-react'
import type { Planner, Plan, ProjectStore } from '../application/planning'
import type { Project } from '../application/project'
import { Editor } from './Editor'
import { Results } from './Results'
import { example } from './example'

type Calculation =
  | { kind: 'pending' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; input: Project; plan: Plan }

function restore(store: ProjectStore) {
  try {
    const project = store.load()
    return { project: project ?? example, saved: project !== null, notice: '' }
  } catch {
    return {
      project: example,
      saved: false,
      notice: 'Could not restore the previous project. Showing an example.',
    }
  }
}

export function App({ plan, store }: { plan: Planner; store: ProjectStore }) {
  const [initial] = useState(() => restore(store))
  const [project, setProject] = useState(initial.project)
  const [saveStatus, setSaveStatus] = useState<'example' | 'saved' | 'failed'>(
    initial.saved ? 'saved' : 'example',
  )
  const [notice, setNotice] = useState(initial.notice)
  const [opening, setOpening] = useState(false)
  const [calculation, setCalculation] = useState<Calculation>({ kind: 'pending' })
  const [selected, select] = useState<number | null>(null)
  const [revision, setRevision] = useState(0)
  const file = useRef<HTMLInputElement>(null)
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
    void calculate(initial.project)
  }, [initial])

  function edit(next: Project) {
    setProject(next)
    try {
      store.save(next)
      setSaveStatus('saved')
    } catch {
      setSaveStatus('failed')
    }
  }

  async function open(blob: File) {
    if (opening || running.current) return
    setOpening(true)
    try {
      const next = await store.read(blob)
      if (
        !window.confirm(
          'Replace this workspace with “' +
            next.name +
            '”? Save a copy first if you need the current project.',
        )
      )
        return
      edit(next)
      setNotice('')
      await calculate(next)
    } catch {
      setNotice('Could not open this file. Select a Cutlist Planner project (.cutlist.json).')
    } finally {
      setOpening(false)
    }
  }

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
            <span className="saved">
              {saveStatus === 'saved' ? (
                <>
                  <CheckCheck />
                  Saved locally
                </>
              ) : (
                'Not saved'
              )}
            </span>
            <input
              hidden
              type="file"
              accept=".json"
              ref={file}
              onChange={(e) => {
                const blob = e.target.files?.[0]
                e.target.value = ''
                if (blob) void open(blob)
              }}
            />
            <button
              aria-label="Open project"
              disabled={busy || opening}
              onClick={() => file.current?.click()}
            >
              <FolderOpen />
              <span>Open</span>
            </button>
            <button aria-label="Save project as file" onClick={() => store.download(project)}>
              <Download />
              <span>Save as</span>
            </button>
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
      {saveStatus === 'failed' && (
        <div className="notice" role="alert">
          Could not save locally. Use Save as to download your project before closing this page.
        </div>
      )}
      {notice && (
        <div className="notice" role="alert">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice('')}>
            <X />
          </button>
        </div>
      )}
      <main>
        <Editor
          unplaced={current ? calculation.plan.unplaced : []}
          project={project}
          edit={edit}
          busy={busy}
          opening={opening}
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
