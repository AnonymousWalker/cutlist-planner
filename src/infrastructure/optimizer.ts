import type { Optimizer } from '../application/planning'
import type { Result } from './optimizer.worker'

// One in-flight job at a time. Keep the initialized module for offline recalculation.
export function createOptimizer(): Optimizer {
  let worker: Worker | undefined
  let busy = false
  return (job) =>
    new Promise((resolve, reject) => {
      if (busy) return reject(new Error('A calculation is already running.'))
      const active = (worker ??= new Worker(new URL('./optimizer.worker.ts', import.meta.url), {
        type: 'module',
      }))
      active.onerror = () => {
        busy = false
        active.terminate()
        worker = undefined
        reject(new Error('The optimizer could not start. Reload the planner and try again.'))
      }
      active.onmessage = ({ data }: MessageEvent<Result>) => {
        busy = false
        if (data.kind === 'failure') reject(new Error(data.message))
        else resolve(data.candidates)
      }
      active.postMessage(job)
      busy = true
    })
}
