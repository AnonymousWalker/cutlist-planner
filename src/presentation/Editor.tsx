import { useState } from 'react'
import {
  ArrowLeftRight,
  ArrowUpDown,
  Check,
  Layers3,
  PanelsTopLeft,
  Calculator,
  Plus,
  Move,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from 'lucide-react'
import type { Panel, Project, Stock } from '../application/project'

const colors = ['#91bcca', '#99c4ac', '#e9c990', '#b9b2d4', '#e4a792', '#ced091']
export function color(i: number) {
  return colors[i % colors.length]
}

type EditorProps = {
  project: Project
  unplaced: readonly number[]
  edit: (project: Project) => void
  calculate: () => void
  highlight: (row: number | null) => void
  selected: number | null
  busy: boolean
  opening: boolean
}

const grainOptions = {
  free: { label: 'Any', Icon: Move, next: 'width' },
  width: { label: 'Vertical', Icon: ArrowUpDown, next: 'length' },
  length: { label: 'Horizontal', Icon: ArrowLeftRight, next: 'free' },
} as const

function Grain({ panel, update }: { panel: Panel; update: (panel: Panel) => void }) {
  const { label, Icon, next } = grainOptions[panel.grain]
  return (
    <button
      type="button"
      className={'grain ' + panel.grain}
      aria-label={panel.label + ' grain, ' + label}
      title={label + ' grain. Change to ' + grainOptions[next].label}
      onClick={() => update({ ...panel, grain: next })}
    >
      <Icon size={15} />
    </button>
  )
}

function Shortage({ index, message }: { index: number; message: string }) {
  const [dismissed, setDismissed] = useState(false)
  return (
    <div className="shortage" onPointerEnter={() => setDismissed(false)}>
      <button
        type="button"
        aria-label={`Panel ${index + 1} placement warning`}
        aria-describedby={`shortage-${index}`}
        onFocus={() => setDismissed(false)}
        onClick={(event) => {
          event.currentTarget.focus()
          setDismissed(false)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setDismissed(true)
        }}
      >
        <TriangleAlert aria-hidden="true" />
      </button>
      <span role="tooltip" id={`shortage-${index}`} hidden={dismissed}>
        {message}
      </span>
    </div>
  )
}

function Fields({
  row,
  index,
  type,
  description,
  update,
}: {
  row: Stock & { label: string }
  index: number
  type: string
  description?: string | undefined
  update: (value: Partial<Stock & { label: string }>) => void
}) {
  return (
    <>
      {(['label', 'length', 'width', 'quantity'] as const).map((field) => (
        <input
          key={field}
          aria-describedby={description}
          aria-label={type + ' ' + (index + 1) + ' ' + field}
          placeholder={field === 'label' ? type : '–'}
          value={row[field]}
          inputMode={field === 'quantity' ? 'numeric' : 'text'}
          maxLength={field === 'label' ? 60 : field === 'quantity' ? 5 : 24}
          onChange={(e) => update({ [field]: e.target.value })}
        />
      ))}
    </>
  )
}

export function Editor({
  project: p,
  unplaced,
  edit,
  calculate,
  highlight,
  selected,
  busy,
  opening,
}: EditorProps) {
  const replace = (index: number, panel: Panel) =>
    edit({ ...p, panels: p.panels.with(index, panel) })
  return (
    <form
      className="editor card"
      onSubmit={(e) => {
        e.preventDefault()
        if (!opening) calculate()
      }}
    >
      <div className="editor-tables">
        <section>
          <div className="section-title">
            <Layers3 />
            <h2>Panels</h2>
            <button
              className="add"
              type="button"
              disabled={p.panels.length >= 100}
              onClick={() =>
                edit({
                  ...p,
                  panels: [
                    ...p.panels,
                    { label: '', length: '', width: '', quantity: '1', grain: 'free' },
                  ],
                })
              }
            >
              <Plus />
              Add panel
            </button>
          </div>
          <div className="grid panel columns">
            <span>Label</span>
            <span>Length (in)</span>
            <span>Width (in)</span>
            <span>Qty</span>
            <span>Grain</span>
          </div>
          {p.panels.map((row, i) => (
            <div
              className={'grid panel row' + (selected === i ? ' selected' : '')}
              key={i}
              onMouseEnter={() => highlight(i)}
              onMouseLeave={() => highlight(null)}
            >
              {unplaced[i] ? (
                <Shortage index={i} message={`${unplaced[i]} of ${row.quantity} unplaced`} />
              ) : (
                <i style={{ background: color(i) }} />
              )}
              <Fields
                row={row}
                index={i}
                type="Panel"
                description={unplaced[i] ? `shortage-${i}` : undefined}
                update={(data) => replace(i, { ...row, ...data })}
              />
              <Grain panel={row} update={(next) => replace(i, next)} />
              <button
                type="button"
                className="remove"
                aria-label={'Remove panel ' + (i + 1)}
                onClick={() => {
                  highlight(null)
                  edit({ ...p, panels: p.panels.filter((_, j) => i !== j) })
                }}
              >
                <X />
              </button>
            </div>
          ))}
        </section>
        <section>
          <div className="section-title">
            <PanelsTopLeft />
            <h2>Stock sheets</h2>
            <button
              className="add"
              type="button"
              disabled={p.stock.length >= 30}
              onClick={() => {
                edit({ ...p, stock: [...p.stock, { length: '', width: '', quantity: '1' }] })
              }}
            >
              <Plus />
              Add sheet
            </button>
          </div>
          <div className="grid stock columns">
            <span>Material</span>
            <span>Length (in)</span>
            <span>Width (in)</span>
            <span>Qty</span>
          </div>
          {p.stock.map((row, i) => (
            <div className="grid stock row" key={i}>
              <Fields
                row={{ ...row, label: p.material }}
                index={i}
                type="Sheet"
                update={({ label, ...data }) =>
                  edit({
                    ...p,
                    material: label ?? p.material,
                    stock: p.stock.with(i, { ...row, ...data }),
                  })
                }
              />
              <button
                type="button"
                className="remove"
                aria-label={'Remove sheet ' + (i + 1)}
                onClick={() => edit({ ...p, stock: p.stock.filter((_, j) => i !== j) })}
              >
                <X />
              </button>
            </div>
          ))}
        </section>
      </div>
      <section className="settings">
        <div className="section-title">
          <SlidersHorizontal />
          <h2>Cut settings</h2>
        </div>
        <div className="settings-row">
          <label className="kerf">
            <input
              type="checkbox"
              checked={p.kerfEnabled}
              onChange={(e) => edit({ ...p, kerfEnabled: e.target.checked })}
            />
            Saw kerf
          </label>
          <span className="measure">
            <input
              value={p.kerf}
              maxLength={24}
              disabled={!p.kerfEnabled}
              aria-label="Kerf"
              onChange={(e) => edit({ ...p, kerf: e.target.value })}
            />
            in
          </span>
        </div>
        <div className="priority" role="group" aria-label="Optimization priority">
          {(['waste', 'cuts'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={p.priority === value}
              onClick={() => edit({ ...p, priority: value })}
            >
              {p.priority === value && <Check />}
              {value === 'waste' ? 'Least waste' : 'Fewest cuts'}
            </button>
          ))}
        </div>
        <button className="primary" disabled={busy || opening} type="submit">
          <Calculator />
          {busy ? 'Calculating…' : 'Calculate plan'}
        </button>
      </section>
    </form>
  )
}
