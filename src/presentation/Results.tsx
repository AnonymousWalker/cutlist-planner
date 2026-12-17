import { useId, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Scan,
  TriangleAlert,
} from 'lucide-react'
import type { Layout, Plan, Rectangle } from '../application/planning'
import type { Project } from '../application/project'
import { inches, parseInches } from '../application/measurements'
import { color } from './Editor'

function size(width: number, height: number) {
  return inches(width) + '″ × ' + inches(height) + '″'
}

type Selection = { selected: number | null; highlight: (row: number | null) => void }
type View = { plan: Plan; sheet: Layout }
function Diagram({ plan, sheet, selected, highlight }: View & Selection) {
  const hatch = useId()
  const stock = plan.job.stock[sheet.stock]
  if (!stock) return null
  const scale = Math.min(860 / stock.length, 475 / stock.width)
  const width = stock.length * scale,
    height = stock.width * scale
  const rect = (r: Rectangle) => ({
    x: r.x * scale,
    y: r.y * scale,
    width: r.width * scale,
    height: r.height * scale,
  })
  return (
    <svg
      className="diagram"
      viewBox={[-55, -52, width + 83, height + 80].join(' ')}
      aria-label={'Sheet layout ' + size(stock.length, stock.width)}
      role="img"
    >
      <defs>
        <pattern id={hatch} patternUnits="userSpaceOnUse" width="8" height="8">
          <rect width="8" height="8" fill="#fcfdfc" />
          <path d="M-1 1L1 -1M0 8L8 0M7 9L9 7" stroke="#c4cecb" strokeWidth="1.2" />
        </pattern>
      </defs>
      <g className="dimensions">
        <path
          d={`M0 -12V-31M0 -22H${width / 2 - 36} M${width / 2 + 36} -22H${width}M${width} -31V-12 M-12 0H-31M-22 0V${height / 2 - 36} M-22 ${height / 2 + 36}V${height}M-31 ${height}H-12`}
          stroke="#798c8a"
          fill="none"
        />
        <text x={width / 2} y="-22">
          {inches(stock.length)}″
        </text>
        <text transform={`translate(-22 ${height / 2}) rotate(-90)`}>{inches(stock.width)}″</text>
      </g>
      <rect width={width} height={height} fill="white" />
      {sheet.offcuts.map((r, i) => (
        <rect key={i} {...rect(r)} fill={'url(#' + hatch + ')'} stroke="#859793" strokeWidth=".75">
          <title>Offcut · {size(r.width, r.height)}</title>
        </rect>
      ))}
      {sheet.parts.map((part, i) => {
        const { x, y, width: w, height: h } = rect(part)
        const label = plan.job.panels[part.row]?.label ?? ''
        const horizontal = inches(part.width) + '″'
        const vertical = inches(part.height) + '″'
        const rotateLabel = h > w * 1.45
        const span = rotateLabel ? h : w
        const depth = rotateLabel ? w : h
        const edgeSize = Math.min(
          14,
          Math.min(w, h) / 3.6,
          w / (horizontal.length * 0.65 + 1),
          h / (vertical.length * 0.65 + 1),
          // Keep the two measurements clear of their shared corner.
          Math.max(w / (horizontal.length * 0.65 + 3.5), h / (vertical.length * 0.65 + 3.5)),
        )
        const inset = edgeSize * 0.85
        const labelSize = Math.min(18, depth / 3, (span - 4 * edgeSize) / (label.length * 0.75 + 1))
        // On narrow rails, shift the name just enough to clear the parallel dimension.
        const clearance = Math.max(0, edgeSize * 1.7 + labelSize * 0.7 - depth / 2)
        const labelX = x + w / 2 + (rotateLabel ? clearance : 0)
        const labelY = y + h / 2 + (rotateLabel ? 0 : clearance)
        const active = selected === part.row
        return (
          <g
            key={i}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch' && !event.buttons) highlight(part.row)
            }}
            onPointerLeave={() => highlight(null)}
            className="part"
            opacity={selected === null || active ? 1 : 0.55}
          >
            <title>
              {label} · {horizontal} × {vertical}
            </title>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill={color(part.row)}
              fillOpacity=".68"
              stroke={active ? '#005640' : '#415654'}
              strokeWidth={active ? 2.8 : 1.25}
            />
            {edgeSize >= 8 && (
              <g fontSize={edgeSize} fontWeight="500">
                <text x={x + w / 2} y={y + inset}>
                  {horizontal}
                </text>
                <text transform={`translate(${x + inset} ${y + h / 2}) rotate(-90)`}>
                  {vertical}
                </text>
              </g>
            )}
            {labelSize >= 9 && (
              <text
                transform={`translate(${labelX} ${labelY}) rotate(${rotateLabel ? -90 : 0})`}
                fontWeight="650"
                fontSize={labelSize}
              >
                {label}
              </text>
            )}
          </g>
        )
      })}
      <rect
        width={width}
        height={height}
        fill="none"
        stroke="#304442"
        strokeWidth="1.75"
        pointerEvents="none"
      />
    </svg>
  )
}

function PieceList({ plan, sheet }: View) {
  const counts = new Map<string, number>()
  function add(label: string, piece: Rectangle) {
    const description = label + ' · ' + size(piece.width, piece.height)
    counts.set(description, (counts.get(description) ?? 0) + 1)
  }
  for (const part of sheet.parts) {
    add('#' + (part.row + 1) + ' ' + plan.job.panels[part.row]?.label, part)
  }
  for (const offcut of sheet.offcuts) add('Offcut', offcut)
  return (
    <ul className="pieces">
      {Array.from(counts, ([description, count]) => (
        <li key={description}>
          {description} · Qty {count}
        </li>
      ))}
    </ul>
  )
}

function Cuts({ sheet, heading }: { sheet: Layout; heading?: string }) {
  return (
    <div className="cuts">
      {!sheet.cuts.length ? (
        <p>This sheet already matches the requested panel.</p>
      ) : (
        <table>
          <thead>
            {heading && (
              <tr>
                <th colSpan={4}>{heading}</th>
              </tr>
            )}
            <tr>
              <th>Cut</th>
              <th>Piece size</th>
              <th>Direction</th>
              <th>Cut position</th>
            </tr>
          </thead>
          <tbody>
            {sheet.cuts.map(({ axis, offset, piece }, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{size(piece.width, piece.height)}</td>
                <td>{axis === 'vertical' ? 'Vertical' : 'Horizontal'}</td>
                <td>
                  {inches(offset)}″ from {axis === 'vertical' ? 'left' : 'top'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function Summary({ plan }: { plan: Plan }) {
  const utilization = plan.area ? (100 * plan.used) / plan.area : 0
  return (
    <div className="summary">
      <div className="usage">
        <div>
          Utilization<strong>{utilization.toFixed(1)}%</strong>
        </div>
        <div className="bar" aria-hidden="true">
          <div style={{ width: utilization + '%' }} />
        </div>
      </div>
      <div>
        Waste<strong>{(plan.area ? 100 - utilization : 0).toFixed(1)}%</strong>
      </div>
      <div>
        Sheets used<strong>{plan.layouts.length}</strong>
      </div>
      <div>
        Total cuts<strong>{plan.cuts}</strong>
      </div>
    </div>
  )
}

function SheetCanvas({ zoom, ...view }: View & Selection & { zoom: number }) {
  const scale = zoom / 100
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  return (
    <div
      className="canvas"
      style={{ touchAction: zoom > 100 ? 'pinch-zoom' : 'pan-y pinch-zoom' }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        drag.current = {
          id: event.pointerId,
          x: event.clientX / scale - offset.x,
          y: event.clientY / scale - offset.y,
        }
      }}
      onPointerMove={(event) => {
        const start = drag.current
        if (!start || start.id !== event.pointerId || !(event.buttons & 1)) return
        const canvas = event.currentTarget
        const x = event.clientX / scale - start.x,
          y = event.clientY / scale - start.y
        if (!canvas.hasPointerCapture(event.pointerId)) {
          if (Math.hypot(x - offset.x, y - offset.y) * scale < 3) return
          canvas.setPointerCapture(event.pointerId)
          view.highlight(null)
        }
        const limit = (value: number, extent: number) => {
          const max = extent / 2
          return Math.min(max, Math.max(-max, value))
        }
        setOffset({ x: limit(x, canvas.clientWidth), y: limit(y, canvas.clientHeight) })
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) drag.current = null
      }}
    >
      <div
        className="zoomed"
        style={{ transform: `scale(${scale}) translate(${offset.x}px, ${offset.y}px)` }}
      >
        <Diagram {...view} />
      </div>
    </div>
  )
}

export function Results({ plan, project, stale, ...selection }: ViewProps) {
  const [reset, setReset] = useState(0)
  const [list, setList] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [zoom, setZoom] = useState(100)
  function fit() {
    setZoom(100)
    setReset((value) => value + 1)
  }
  const { missing } = plan
  const issues = missing > 0 && (
    <div className="warning" role="alert">
      <strong>Incomplete · {missing} unplaced</strong>
      {plan.unplaced.map((n, i) => {
        const row = project.panels[i]
        return n && row ? (
          <span key={i}>
            {plan.job.panels[i]?.label} · {size(parseInches(row.length), parseInches(row.width))} ·
            Qty {n}
          </span>
        ) : null
      })}
    </div>
  )
  return (
    <div className={'results' + (stale ? ' stale' : '')}>
      {stale && (
        <div className="warning" role="status">
          <TriangleAlert />
          Inputs changed. Calculate again to update this plan.
        </div>
      )}
      {issues}
      <section
        className={'workspace card' + (expanded ? ' expanded' : '')}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setExpanded(false)
        }}
      >
        <div className="toolbar">
          <div className="tabs">
            <button aria-pressed={!list} onClick={() => setList(false)}>
              <LayoutDashboard />
              Layout
            </button>
            <button aria-pressed={list} onClick={() => setList(true)}>
              <ListOrdered />
              Cut list
            </button>
          </div>
          <div className="tools">
            {!list && plan.layouts.length > 0 && (
              <>
                <button
                  aria-label="Zoom out"
                  disabled={zoom <= 50}
                  onClick={() => setZoom(zoom - 10)}
                >
                  <Minus />
                </button>
                <button className="zoom" aria-label="Reset zoom" onClick={fit}>
                  {zoom}%
                </button>
                <button
                  aria-label="Zoom in"
                  disabled={zoom >= 250}
                  onClick={() => setZoom(zoom + 10)}
                >
                  <Plus />
                </button>
                <button aria-label="Fit to view" onClick={fit}>
                  <Scan />
                </button>
              </>
            )}
            <button
              aria-label={expanded ? 'Exit expanded view' : 'Expand view'}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        {plan.layouts.length ? (
          <div className="sheets" key={list ? 'cuts' : 'layout'}>
            {plan.layouts.map((sheet, index) => {
              const stock = plan.job.stock[sheet.stock]
              if (!stock) return null
              return (
                <section className="sheet" key={index} aria-label={'Sheet ' + (index + 1)}>
                  <div className="sheet-info">
                    <strong>
                      Sheet {index + 1} of {plan.layouts.length}
                    </strong>
                    <span>
                      {plan.job.material} &nbsp;·&nbsp; {size(stock.length, stock.width)}
                    </span>
                    {index === 0 && !missing && (
                      <em>
                        <CheckCircle2 />
                        {plan.placed === 1
                          ? '1 panel placed'
                          : 'All ' + plan.placed + ' panels placed'}
                      </em>
                    )}
                  </div>
                  {list ? (
                    <Cuts sheet={sheet} />
                  ) : (
                    <SheetCanvas key={reset} zoom={zoom} plan={plan} sheet={sheet} {...selection} />
                  )}
                  <div className="legend">
                    {plan.job.panels.map(
                      (panel, i) =>
                        sheet.parts.some((p) => p.row === i) && (
                          <button
                            key={i}
                            onClick={() => selection.highlight(selection.selected === i ? null : i)}
                            aria-pressed={selection.selected === i}
                          >
                            <i style={{ background: color(i) }} />
                            {panel.label}
                          </button>
                        ),
                    )}
                    <span>
                      <i className="hatch" />
                      Offcut
                    </span>
                    <span className="direction">
                      <ArrowRight />
                      Grain
                    </span>
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div className="message">No panels placed. Check sheet sizes and grain settings.</div>
        )}
      </section>
      <Summary plan={plan} />
      {!stale && (
        <div className="paper">
          {plan.layouts.map((item, i) => (
            <article key={i} className={missing ? 'incomplete' : undefined}>
              <h2>
                {project.name} · Sheet {i + 1} of {plan.layouts.length}
              </h2>
              <p>
                {plan.job.material} · Kerf {inches(plan.job.kerf)}″ · Grain →
              </p>
              {issues}
              <Diagram sheet={item} plan={plan} selected={null} highlight={() => {}} />
              <PieceList sheet={item} plan={plan} />
              <Cuts
                sheet={item}
                heading={
                  `Sheet ${i + 1} of ${plan.layouts.length} · ${plan.job.material}` +
                  (missing ? ` · Incomplete · ${missing} unplaced` : '')
                }
              />
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

type ViewProps = Selection & { project: Project; plan: Plan; stale: boolean }
