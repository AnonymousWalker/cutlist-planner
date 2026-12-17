# Cutlist Planner

Cutlist Planner turns a list of rectangular panels and available sheets into a dimensioned layout, ordered guillotine cuts and a printable plan. The initial workspace contains a nine-panel base cabinet you can edit. All calculation and storage happen in the browser.

## Run locally

Use Node.js 24.x. Run `corepack enable pnpm` once to use the pnpm version pinned in [package.json](package.json).

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open the local URL printed by Vite. Edit a panel, choose **Least waste** or **Fewest cuts**, then select **Calculate plan**. Use the grain control on a panel to allow rotation or lock its orientation. Hover a panel row to find its pieces in the diagram. Hover over a panel or offcut to see its dimensions. The printout lists sizes and quantities for each sheet.

The planner tries to group panels on each sheet while keeping their grain orientation. **Least waste** breaks ties by preserving the largest single offcut, then by making fewer cuts. **Fewest cuts** breaks ties by waste, then by the largest offcut. Both modes prefer fewer offcuts if everything else ties.

The browser saves one working draft automatically. Use **Save as** to download a project before replacing it, or **Open** to transfer a project from another device. The file stores the inputs and settings. Reopening recalculates the layout, so keep a printout of the original sequence for a job in progress.

## Codebase

[Pragmatic Layered Architecture](docs/adr/0002-pragmatic-layered-architecture.md) keeps the calculation rules independent of React, browser storage and the WebAssembly package. [The entry point](src/main.tsx) wires the dependencies together.

| Location | Responsibility |
| --- | --- |
| [Presentation](src/presentation) | React components, responsive CSS, SVG layouts, print views and input events |
| [Application](src/application) | Strict TypeScript types, Zod draft schema, inch conversion, grain rules, job validation, plan ranking and storage contracts |
| [Infrastructure](src/infrastructure) | Browser storage, JSON files and the Web Worker that runs the staged WebAssembly optimizer |
| [Tests](tests) | Vitest unit and lint rule tests, plus Playwright tests of the production build |
| [Experiment](experiments/optimizer) | Independent offline solver and cut replay harness with its own dependencies |

Vite bundles the worker, WebAssembly and fonts into the static build. Once the optimizer loads, subsequent calculations can run offline. A fresh offline page load is outside the scaffold's scope.

## Verify and build

```sh
pnpm run check
pnpm run format:check
```

The check runs Oxlint and Vitest, type-checks the application, builds it and launches Playwright against a temporary preview server on port 4173. Run `pnpm run lint` to check [layer boundaries](docs/adr/0002-pragmatic-layered-architecture.md#enforce-dependencies) separately. Install Chrome or point `CHROME_PATH` at a Chromium executable. To build without launching a browser, run `pnpm run build`. Serve the resulting `dist/` directory at the web root with WebAssembly files served as `application/wasm`.

## Deploy to Vercel

Import the repository with the Vite preset and the repository root as the project directory. [vercel.json](vercel.json) uses Corepack to install the locked dependencies and build `dist/` with the pinned pnpm version. Leave the install and build overrides in the dashboard unset. The planner needs no environment variables.

After deployment, calculate the sample cabinet to verify the worker and WebAssembly load.

## Scaffold limits

- One material per project. Grain runs along the stock length. Dimensions use exact 1/64-inch increments. The preview accepts up to 100 panel rows, 30 stock rows, 500 panels total, 500 copies per row and dimensions up to 1,000 inches.
- With kerf enabled, both dimensions of each stock sheet must exceed twice the kerf. The solver samples a limited set of layouts. A different layout may save material or cuts. See the [validation report](docs/optimizer-validation.md).
- Complete layouts always win. If all candidates are partial, the scaffold uses the first full-inventory result as a baseline and compares alternatives that leave the same panels unplaced. Ranking different subsets remains an open decision.
- Drafts with changed inputs need recalculation before printing. The scaffold has no account, cloud sync or server fallback.

See the [first-release brief](docs/first-release.md) for product scope and the [pull request plan](docs/pr-plan.md) for review order, dependencies and acceptance checks.
