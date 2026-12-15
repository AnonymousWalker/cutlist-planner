import { useId, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListOrdered,
  Maximize2,
  Minimize2,
  Scissors,
  Layers,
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
          <rect width="8" height="8" fill="#f7f8fa" />
          <path d="M-1 1L1 -1M0 8L8 0M7 9L9 7" stroke="#cfd5df" strokeWidth="1.2" />
        </pattern>
      </defs>
      <g className="dimensions">
        <path
          d={`M0 -12V-31M0 -22H${width / 2 - 36} M${width / 2 + 36} -22H${width}M${width} -31V-12 M-12 0H-31M-22 0V${height / 2 - 36} M-22 ${height / 2 + 36}V${height}M-31 ${height}H-12`}
          stroke="#8996a9"
          fill="none"
        />
        <text x={width / 2} y="-22">
          {inches(stock.length)}″
        </text>
        <text transform={`translate(-22 ${height / 2}) rotate(-90)`}>{inches(stock.width)}″</text>
      </g>
      <rect width={width} height={height} fill="white" />
      {sheet.offcuts.map((r, i) => (
        <rect key={i} {...rect(r)} fill={'url(#' + hatch + ')'} stroke="#a3adbd" strokeWidth=".75">
          <title>Offcut · {size(r.width, r.height)}</title>
        </rect>
      ))}
      {sheet.parts.map((part, i) => {
        const { x, y, width: w, height: h } = rect(part)
        const label = plan.job.panels[part.row]?.label ?? ''
        const dims = size(part.width, part.height)
        const vertical = h > w * 1.45
        const space = vertical ? h : w,
          depth = vertical ? w : h
        const textSize = Math.min(
          17,
          space / (Math.max(label.length, dims.length) * 0.6 + 1),
          depth / 2.9,
        )
        const active = selected === part.row
        return (
          <g
            key={i}
            onMouseEnter={() => highlight(part.row)}
            onMouseLeave={() => highlight(null)}
            onClick={() => highlight(active ? null : part.row)}
            className="part"
            opacity={selected === null || active ? 1 : 0.55}
          >
            <title>
              {label} · {dims}
            </title>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill={color(part.row)}
              fillOpacity=".83"
              stroke={active ? '#234aba' : '#475b71'}
              strokeWidth={active ? 2.8 : 1.25}
            />
            {textSize >= 9 && (
              <g transform={`translate(${x + w / 2} ${y + h / 2}) rotate(${vertical ? -90 : 0})`}>
                <text y={-textSize * 0.65} fontWeight="650" fontSize={textSize}>
                  {label}
                </text>
                <text y={textSize * 0.65} fontSize={textSize * 0.9}>
                  {dims}
                </text>
              </g>
            )}
          </g>
        )
      })}
      <rect
        width={width}
        height={height}
        fill="none"
        stroke="#44566c"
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
    <div className="summary card">
      <div>
        <span className="stat-icon blue">
          <Layers />
        </span>
        <div>
          Sheets used<strong>{plan.layouts.length}</strong>
        </div>
      </div>
      <div>
        <span className="stat-icon green">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" fill="none" stroke="#b9e7db" strokeWidth="3" />
            <circle
              cx="12"
              cy="12"
              r="9"
              pathLength="100"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray={utilization + ' 100'}
              transform="rotate(-90 12 12)"
            />
          </svg>
        </span>
        <div>
          Utilization<strong>{utilization.toFixed(1)}%</strong>
        </div>
      </div>
      <div>
        <span className="stat-icon orange">
          <i className="hatch" />
        </span>
        <div>
          Waste<strong>{(plan.area ? 100 - utilization : 0).toFixed(1)}%</strong>
        </div>
      </div>
      <div>
        <span className="stat-icon purple">
          <Scissors />
        </span>
        <div>
          Total cuts<strong>{plan.cuts}</strong>
        </div>
      </div>
    </div>
  )
}

export function Results({ plan, project, stale, ...selection }: ViewProps) {
  const [index, setIndex] = useState(0)
  const [list, setList] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [zoom, setZoom] = useState(100)
  const sheet = plan.layouts[index]
  const stock = sheet && plan.job.stock[sheet.stock]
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
      <Summary plan={plan} />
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
            {!list && sheet && (
              <>
                <button
                  aria-label="Zoom out"
                  disabled={zoom <= 50}
                  onClick={() => setZoom(zoom - 25)}
                >
                  <Minus />
                </button>
                <button className="zoom" aria-label="Reset zoom" onClick={() => setZoom(100)}>
                  {zoom}%
                </button>
                <button
                  aria-label="Zoom in"
                  disabled={zoom >= 250}
                  onClick={() => setZoom(zoom + 25)}
                >
                  <Plus />
                </button>
                <button aria-label="Fit to view" onClick={() => setZoom(100)}>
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
        {sheet && stock ? (
          <>
            <div className="sheet-info">
              <button
                aria-label="Previous sheet"
                disabled={index === 0}
                onClick={() => setIndex(index - 1)}
              >
                <ChevronLeft />
              </button>
              <strong>
                Sheet {index + 1} of {plan.layouts.length}
              </strong>
              <button
                aria-label="Next sheet"
                disabled={index === plan.layouts.length - 1}
                onClick={() => setIndex(index + 1)}
              >
                <ChevronRight />
              </button>
              <span>
                {plan.job.material} &nbsp;·&nbsp; {size(stock.length, stock.width)}
              </span>
              {!missing && (
                <em>
                  <CheckCircle2 />
                  {plan.placed === 1 ? '1 panel placed' : 'All ' + plan.placed + ' panels placed'}
                </em>
              )}
            </div>
            {list ? (
              <Cuts sheet={sheet} />
            ) : (
              <div className="canvas">
                <div className="zoomed" style={{ width: zoom + '%', height: zoom + '%' }}>
                  <Diagram plan={plan} sheet={sheet} {...selection} />
                </div>
              </div>
            )}
            <details className="piece-details" key={index}>
              <summary>Panel and offcut dimensions</summary>
              <PieceList plan={plan} sheet={sheet} />
            </details>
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
          </>
        ) : (
          <div className="message">No panels placed. Check sheet sizes and grain settings.</div>
        )}
      </section>
      {!stale && (
        <div className="paper">
          {plan.layouts.map((item, i) => (
            <article key={i} className={missing ? 'incomplete' : undefined}>
              <h2>
                {project.name} · Sheet {i + 1} of {plan.layouts.length}
              </h2>
              <p>
                {plan.job.material} · {inches(plan.job.thickness)}″ thick · Kerf{' '}
                {inches(plan.job.kerf)}″ · Grain →
              </p>
              {issues}
              <Diagram sheet={item} plan={plan} selected={null} highlight={() => {}} />
              <PieceList sheet={item} plan={plan} />
              <Cuts
                sheet={item}
                heading={
                  `Sheet ${i + 1} of ${plan.layouts.length} · ${plan.job.material} · ${inches(plan.job.thickness)}″ thick` +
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
