# Cutlist Planner — first release

A woodworker can enter the pieces they need and the sheets they have, compare cutting priorities, and print a plan they can follow in the workshop. The first job should be easy to enter. Keep advanced settings one click away and show which settings are active.

This brief summarizes the [three interview rounds](Cutlist-Planner-QA.md). The [glossary](../GLOSSARY.md) defines the cutting terms.

The codebase follows [Pragmatic Layered Architecture](adr/0002-pragmatic-layered-architecture.md).

## Enter a job

- Use spreadsheet-style panel and stock tables with length, width and quantity. Give the app its own visual design for desktop and tablet use.
- Use imperial measurements with **fractional inches** as the default. Show units on diagrams and printouts.
- Set one material per project. Allow several stock sizes and respect the available quantity of each. Print the material with the plan.
- Make kerf optional. When enabled, default to **1/8 inch**. When disabled, allow no width for material lost to the cut.
- Let users rotate a panel by 90° and choose grain along its length, along its width or unrestricted. Each click cycles from Any to Vertical (width), Horizontal (length) and back to Any. Show stock grain with an arrow. Allow rotation by default and enforce the chosen grain direction even when that leaves a panel unplaced.

## Compare plans

Every layout needs a valid [guillotine cut sequence](adr/0001-guillotine-cuts.md). Prefer a complete plan over any partial plan. Keep the priority toggle visible on the main screen.

| Priority | First comparison | Tie-breaker |
| --- | --- | --- |
| **Least waste** (default) | Less wasted area | Larger single offcut, then fewer cuts |
| **Fewest cuts** | Fewer cuts, even if another sheet is used | Less wasted area, then a larger single offcut |

If all comparisons tie, prefer fewer offcuts. Compare offcuts by area. Both priorities can select the same plan.

Waste equals the total area of sheets used minus the area of panels placed. It includes kerf and offcuts. Untouched sheets contribute nothing. Show offcut dimensions so the user can judge what to keep.

## Use the result

- Show an interactive, dimensioned diagram for each sheet and an ordered cut list. Show sheets used, waste and cut count together. Provide a printable plan.
- Mark a partial plan **Incomplete** and list unplaced dimensions and quantities. Keep the warning on printouts and exports.
- Autosave guest projects in the browser. Let users download a project file and reopen it on another device without an account.
- Support offline recalculation after the app loads. The [optimizer experiment](optimizer-validation.md) verified this workflow in desktop Chrome. Tablet performance and other browsers remain untested.

## Example acceptance checks

| Scenario | Expected result |
| --- | --- |
| Cut two 24-inch lengths from a 48-inch strip with a 1/8-inch kerf. | They cannot both fit. The separating cut needs an extra 1/8 inch. |
| A panel fits only after a quarter turn that violates its grain setting. | Leave it unplaced. Allow the turn when the user removes the restriction. |
| One complete plan takes 12 cuts on two identical sheets. Another takes 10 cuts on three sheets of the same size. | Least waste favors two sheets. Fewest cuts favors three. |
| A plan places 18 of 20 requested panels. | Show the plan and identify both missing panels on screen and in print. |

Compare representative jobs with the reference planner using cut validity, material use, cut count and calculation time. Different arrangements are acceptable.

## Deferred decisions

The last three answers were blank. These choices remain open.

- **Q19** — How to rank partial plans when none can fulfill the entire job.
- **Q20** — Whether to save the exact layout and cut order, and how to handle a saved result after inputs change.
- **Q21** — Whether to offer server calculation if the browser optimizer falls short.

## Later releases

The long-term goal covers all [reference planning features](reference-features.md), including Pro tools. Metric units, mixed-material projects, additional optimization controls, guided cutting and specialized exports can follow the first release. Accounts and cloud sync are deferred. Commercialization is a stretch goal.
