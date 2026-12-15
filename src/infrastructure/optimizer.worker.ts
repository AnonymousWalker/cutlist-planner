import init from '@0xdoublesharp/bin-packing-wasm/two-d/web'
import type { Job } from '../application/project'
import type { Candidate } from '../application/planning'
import { generate } from './solver'

export type Result =
  { kind: 'success'; candidates: Candidate[] } | { kind: 'failure'; message: string }

const ready = init()
self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    await ready
    self.postMessage({ kind: 'success', candidates: generate(data) } satisfies Result)
  } catch (error) {
    self.postMessage({
      kind: 'failure',
      message:
        error instanceof Error
          ? error.message
          : 'Could not calculate this layout. Check the dimensions or try fewer panels.',
    } satisfies Result)
  }
}
