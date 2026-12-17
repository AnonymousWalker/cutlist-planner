# Cutlist Planner pull request plan

Start with **S1** if the repository is empty. If the [working scaffold](../README.md) is already on the base branch, skip S1–S6 and start with **R1**. These IDs describe proposed reviews. GitHub assigns PR numbers when they are opened.

## Existing scaffold

The workspace contains all six changes together. The table describes how to split them for review. Each PR includes its own tests and the relevant parts of shared files such as `App.tsx`, `style.css` and `planner.spec.ts`. Introduce dependencies, scripts and README instructions when they first work.

| ID and proposed title | Depends on | Include in the review | Acceptance check |
| --- | --- | --- | --- |
| **S1 · Document the workshop rules and prove offline calculation** | None | [First-release brief](first-release.md), [glossary](../GLOSSARY.md), interview, reference inventory, ADRs and the isolated [optimizer experiment](../experiments/optimizer). | From the experiment directory, run `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm test`. Disconnect after loading, replay the plans and reject a corrupted cut. |
| **S2 · Validate jobs and rank cutting plans** | S1 | Root tooling, [application rules](../src/application), [layer checks](../tests/layers.test.ts) and [unit tests](../tests/planning.test.ts). Keep a minimal Vite entry point so the build works before the editor lands. | Run `pnpm test` and `pnpm run build`. Verify fractional inches, grain locks, disabled kerf and preference for a complete plan. |
| **S3 · Calculate an editable job in the browser** | S2 | [Editor](../src/presentation/Editor.tsx), cabinet example, [solver adapter](../src/infrastructure/solver.ts), worker, [startup wiring](../src/main.tsx) and the results summary. Show errors and unplaced items. | Calculate the nine-panel example. Disconnect, edit a panel and recalculate. Test the priority toggle and grain restrictions through the editor before file import exists. |
| **S4 · Inspect each sheet and follow its cuts** | S3 | [Diagram and cut list](../src/presentation/Results.tsx), zoom, drag-to-pan, vertically stacked sheets, hover highlighting, dimension labels and layout styles. | Scroll through sheets in both views. Match the cut count to the total across sheets. Verify the priority fixture gives one sheet with 14 cuts or two sheets with 13 cuts. |
| **S5 · Print a current plan with shortage warnings** | S4 | Printable diagrams and cut lists, material, incomplete warnings and stale-result handling. | Change a dimension and confirm printing is disabled. Recalculate a partial plan and verify the missing quantities appear in print. |
| **S6 · Save drafts and transfer project files** | S3 | [Browser storage and file adapter](../src/infrastructure/projects.ts), project controls, restore errors and file round-trip tests. Move shared browser fixtures to file import here. | Reload a draft, export and reopen it, then reject a malformed file without replacing the active project. Reopening currently recalculates the plan. |

**Suggested merge order** is S1 → S2 → S3 → S4 → S5 → S6. S6 can start after S3. If it lands early, coordinate edits to the app header and browser tests with S5.

## First-release follow-ups

These are proposed changes beyond the scaffold. Each should deliver one observable result across the [layers](adr/0002-pragmatic-layered-architecture.md) it needs.

### R1 · Verify the cut sequence delivered to the workshop

**Branch** `test/production-cut-replay` · **Base** scaffold

The [existing replay](../experiments/optimizer/replay.mjs) checks raw solver trees. The app walks those trees and converts them to ordered cuts in [solver.ts](../src/infrastructure/solver.ts). Exercise that conversion with the actual worker and independently replay the resulting cuts.

- [ ] Start from each original sheet. Every cut must consume an available piece and account for kerf. Match the remaining pieces to the displayed panels and offcuts.
- [ ] Cover an exact fit, a grain lock, mixed stock sizes and 18 of 20 panels placed. Compare panel counts, remaining stock and waste under both priorities.
- [ ] Demonstrate that a wrong offset or a child cut moved ahead of its parent fails the check. Keep the replay independent of the code producing the sequence.

### R2 · Explain invalid inputs without losing the job

**Branch** `feat/job-input-feedback` · **Base** scaffold · **Can run alongside R1**

- [ ] Point to the affected row and field for invalid dimensions, quantities or kerf. Preserve all entered values and explain the supported precision.
- [ ] Correct an invalid fraction and recalculate without retyping other rows. Show that two 24-inch pieces fit a 48-inch strip only with kerf disabled.
- [ ] Cover keyboard entry and a narrow touch viewport in the browser tests.

### R3 · Keep large calculations recoverable

**Branch** `feat/calculation-recovery` · **Base** R1

- [ ] Allow cancellation without losing the draft. Discard a late result from a cancelled job.
- [ ] Recover from an interrupted worker and calculate a second job. Check what happens if the browser is offline when the worker restarts.
- [ ] Exercise the 80-panel fixture and record elapsed time, browser and device. Keep the geometry checks from R1.

### R4 · Make diagrams and printouts readable in the shop

**Branch** `feat/workshop-output` · **Base** R1 · **Can run alongside R3**

- [ ] Make offcut dimensions accessible by touch and keyboard. Give narrow panels a readable dimension reference even when their labels do not fit.
- [ ] Check a multi-sheet printout for page breaks, cut order, units, material and the shortage warning on every affected page.
- [ ] Verify a complete and a partial job on a tablet. Record whether the check used a physical device or browser emulation.

### R5 · Compare representative jobs before release

**Branch** `test/release-comparison` · **Base** R1–R4

- [ ] Record the same non-sensitive inputs and settings for a cabinet, a grain-constrained job and a stock shortage in both planners. Record any settings that could not be matched.
- [ ] Compare fulfilled quantities, sheet area used, waste, cut count and calculation time. Use R1 to check our cut sequences. Different arrangements are acceptable.
- [ ] Run the production build and offline browser suite. Report untested environments and any trade-offs in the release notes.

## Decisions kept separate

The [interview](Cutlist-Planner-QA.md) left three questions open. The following changes can each become a separate PR once the product choice is settled.

| Question | Current behavior | Decision that changes the implementation |
| --- | --- | --- |
| Q19 · Partial plans | Compare plans leaving the same items unplaced as the first full-inventory candidate. | Choose a rule for comparing different missing panels, such as four shelves against one door. |
| Q20 · Saved results | Store inputs, recalculate on open and block printing after edits. | Decide whether to preserve a verified layout and cut sequence across devices and solver upgrades. Resolve before adding guided cutting progress. |
| Q21 · Server fallback | Calculate locally. | Revisit only if browser evidence warrants it. Decide what project data may leave the device before adding a service. |

## Later feature parity

Use the [reference inventory](reference-features.md) to scope each subsequent PR. This order is a recommendation for later releases.

| Proposed PR | Depends on | Demonstration |
| --- | --- | --- |
| P1 · Import and export panel lists as CSV | S6 | Round-trip labels, fractions and quantities. Preview errors before replacing rows. |
| P2 · Paste spreadsheet rows and support Excel files | P1 | Reuse the same row validation for pasted cells and workbooks. |
| P3 · Support metric dimensions | S2, S6 | Preserve dimensions across unit changes and reopen existing inch-based files. |
| P4 · Separate stock by material | S6, R1 | A job with plywood and backing never places a panel on incompatible stock. |
| P5 · Add edge trim and minimum strip settings | R1 | Replay a trimmed sheet without counting kerf twice. |
| P6 · Add one-sheet and cut-direction controls | R1 | Respect the sheet limit and distinguish a preferred direction from a hard constraint. |
| P7 · Track edge banding and export labels | P4 | Rotated panels retain the intended banded edges and correct totals. |
| P8 · Guide and resume workshop cuts | R4, Q20 | Resume the exact saved sequence on the correct piece and sheet. |

Accounts, cloud sync and billing remain deferred. The first release can ship without them.

## Verification

Once the browser suite is in place, run `pnpm run check` and `pnpm run format:check` from the root. Include the smallest job that demonstrates the change in the PR description. For solver changes, rerun the [independent experiment](optimizer-validation.md) as well.
