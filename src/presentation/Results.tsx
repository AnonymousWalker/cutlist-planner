import { Layers, Scissors, TriangleAlert, CheckCircle2 } from 'lucide-react'
import type { Plan } from '../application/planning'
import type { Project } from '../application/project'
type Selection = { selected: number | null; highlight: (row: number | null) => void }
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

export function Results({ plan, project, stale }: ViewProps) {
  const { missing } = plan
  const issues = missing > 0 && (
    <div className="warning" role="alert">
      <strong>Incomplete · {missing} unplaced</strong>
      {plan.unplaced.map((n, i) => {
        const row = project.panels[i]
        return n && row ? (
          <span key={i}>
            {row.label || 'Panel ' + (i + 1)} · {row.length}″ × {row.width}″ · Qty {n}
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
      {!missing && (
        <div className="sheet-info card">
          <em>
            <CheckCircle2 />
            {plan.placed === 1 ? '1 panel placed' : 'All ' + plan.placed + ' panels placed'}
          </em>
        </div>
      )}
      {!plan.placed && (
        <div className="message">No panels placed. Check sheet sizes and grain settings.</div>
      )}
    </div>
  )
}

type ViewProps = Selection & { project: Project; plan: Plan; stale: boolean }
