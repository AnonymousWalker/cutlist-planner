import {
  ArrowLeftRight,
  ArrowUpDown,
  Check,
  Layers3,
  PanelsTopLeft,
  Play,
  Plus,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Panel, Project, Stock } from '../application/project'

const colors = ['#a9d3fa', '#a6dfca', '#ffce95', '#cbb9f8', '#f6b1b9', '#e8dc83']
export function color(i: number) {
  return colors[i % colors.length]
}

type EditorProps = {
  project: Project
  edit: (project: Project) => void
  calculate: () => void
  highlight: (row: number | null) => void
  selected: number | null
  busy: boolean
  opening: boolean
}

function Grain({ panel, update }: { panel: Panel; update: (panel: Panel) => void }) {
  const labels = { free: 'Free rotation', length: 'Grain along length', width: 'Grain along width' }
  const Icon = { free: RotateCw, length: ArrowLeftRight, width: ArrowUpDown }[panel.grain]
  return (
    <label className={'grain ' + panel.grain} title={labels[panel.grain]}>
      <Icon size={15} />
      <select
        value={panel.grain}
        aria-label={panel.label + ' grain'}
        onChange={(e) => {
          const grain = e.target.value
          if (grain === 'free' || grain === 'length' || grain === 'width')
            update({ ...panel, grain })
        }}
      >
        {Object.entries(labels).map(([key, label]) => (
          <option value={key} key={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}

function Fields({
  row,
  index,
  type,
  update,
}: {
  row: Stock & { label: string }
  index: number
  type: string
  update: (value: Partial<Stock & { label: string }>) => void
}) {
  return (
    <>
      {(['label', 'length', 'width', 'quantity'] as const).map((field) => (
        <input
          key={field}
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
            <i style={{ background: color(i) }} />
            <Fields
              row={row}
              index={i}
              type="Panel"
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
      <section className="settings">
        <div className="section-title">
          <SlidersHorizontal />
          <h2>Cut settings</h2>
        </div>
        <div className="settings-row">
          <label>
            Thickness
            <span className="measure">
              <input
                value={p.thickness}
                maxLength={24}
                aria-label="Thickness"
                onChange={(e) => edit({ ...p, thickness: e.target.value })}
              />
              in
            </span>
          </label>
          <div>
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
          <Play fill="currentColor" />
          {busy ? 'Calculating…' : 'Calculate plan'}
        </button>
      </section>
    </form>
  )
}
