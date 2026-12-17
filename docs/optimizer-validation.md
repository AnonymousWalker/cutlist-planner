# Offline optimizer validation

**Recommendation** — Use the staged solver from [Bin Packing](https://github.com/0xdoublesharp/bin-packing) as the first browser candidate generator. Keep plan ranking in the application. The experiment verified calculation after the page and worker loaded. It did not test opening the app from a cold start offline.

## What ran

On December 14, 2026, the [test harness](../experiments/optimizer/check.mjs) loaded the 2D WebAssembly build of `@0xdoublesharp/bin-packing-wasm` 0.8.0 in a dedicated worker in headless Chrome 153 on Linux. It put the browser context offline, checked that an uncached fetch failed, then submitted ten jobs. No network requests occurred during the solves.

The [worker](../experiments/optimizer/worker.mjs) called `solve2dStaged` with automatic, horizontal and vertical first-cut choices. For mixed stock it also tried each sheet size separately. The staged solver returns a physical cut tree directly. Traversing each parent before its children gives a usable sequence without a separate scheduling package.

The [independent replay](../experiments/optimizer/replay.mjs) started with the supplied sheets and split each piece at the reported offset, subtracting kerf. It checked the resulting rectangles against the tree and diagram, verified dimensions, rotation and quantities, and recomputed waste and kerf area. **All 36 candidate runs passed**, including repeated layouts. A deliberately corrupted offset failed replay as expected.

## Observations

| Job | Result |
| --- | --- |
| Two 24-inch pieces from a 48-inch strip | Both fit with zero kerf. With 1/8-inch kerf only one fit. Both fit on a 48 1/8-inch strip with kerf enabled. |
| Panel requiring a quarter turn | Unplaced when locked. Exact fit when rotation was allowed. |
| 20 panels on two available sheets | Placed 18 and reported two unplaced. |
| Cabinet with sides, shelves and caps | All nine panels placed on two sheets. |
| 80 panels in two sizes | All placed on six sheets with 101 cuts. |
| Seven panels on identical stock | Least waste selected one sheet, 14 cuts and 300 in² waste. Fewest cuts selected two sheets, 13 cuts and 1,452 in² waste. |
| Two 24 × 12-inch panels with mixed stock | Least waste selected one sheet, four cuts and 74 in² waste. Fewest cuts selected two sheets, two cuts and 192 in² waste. |

## Limits

The [priority comparison](../experiments/optimizer/priorities.mjs) finds the best of the candidates offered. The worker used a beam width of 12 and a 4,000-state budget per search. The solver flagged 19 of 36 searches as truncated. That flag concerns the search, not the validity or completeness of the output.

The mixed-stock job shows a missed improvement. A 50 × 13-inch sheet can yield a 50 × 12-inch strip in one cut. Two more cuts yield the two 24 × 12-inch panels, with room for 1/8-inch kerfs. The solver used four cuts on that sheet. Present the two modes as preferences and avoid promising an optimum.

This check used integer eighths of an inch. It tested orientation locks, leaving grain-to-axis mapping in the UI and application for implementation. It did not measure tablet performance, test other browsers, compare real shop orders against CutList Optimizer, or decide how to rank partial plans with different missing items. No job data was sent to an optimizer service.

## Reproduce

Use [the planner's Node.js and pnpm setup](../README.md#run-locally) and install Chrome. Set `CHROME_PATH` to use another Chromium executable. The experiment has its own `pnpm-lock.yaml` and runs on a temporary loopback port.

```sh
cd experiments/optimizer
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```
