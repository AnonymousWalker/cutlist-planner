# Cutlist Planner Q&A

## Round 1 — Product vision

Under each **Your answer** heading, write “Yes” to accept the recommendation, describe what you’d change, or leave it blank for now.

### Q1. Feature scope

Should the web app include every planning feature in [CutList Optimizer](https://www.cutlistoptimizer.com/), including Pro tools?

**Recommendation** — Yes. Include advanced optimization settings, guided cutting and exports.

**Your answer**
Yes.

### Q2. Business model

Should we build a commercial web app that competes with CutList Optimizer?

**Recommendation** — Yes. Offer guest access and accounts with cloud saves. Add paid plans later.

**Your answer**
Yes, later. We can have it as a stretch goal

### Q3. Interface

Should the app have its own visual identity while keeping familiar workflows?

**Recommendation** — Yes. Pair spreadsheet-style entry with interactive cutting diagrams designed for desktops and workshop tablets.

**Your answer**
Yes.

### Q4. Optimization results

Both apps fit all 30 panels on three sheets with similar waste. Is a different layout acceptable?

**Recommendation** — Yes. Allow different layouts. Test our optimizer on real jobs for valid cuts, material use, cut count and calculation time.

**Your answer**
Yes.

### Q5. Target audience

Should we design primarily for cabinetmakers, professional carpenters and small woodworking shops while keeping the app accessible to hobbyists?

**Recommendation** — Yes. Prioritize accuracy, repeatable results and large jobs. Keep simple projects easy to enter.

**Your answer**
Simple to use, complex as needed with extra options available

### What we agreed in Round 1

- Aim to support all [reference planning features](reference-features.md), including Pro tools. Commercialization is a stretch goal.
- Give the app its own look. Keep spreadsheet-style entry and interactive diagrams usable on desktops and tablets.
- Make simple jobs easy to enter and reveal advanced options when needed.
- Allow different layouts. Compare plans on real jobs by checking that the cuts work, then measuring material use, cut count and calculation time.

## Round 2 — First release and workshop use

Write beneath each **Your answer** line. “Yes” accepts the recommendation. Feel free to change part of it or skip a question.

### Q6. Who comes first?

If a shortcut for a busy cabinet shop makes the first job harder for a beginner, should the simpler workflow take priority on the main screen?

**Recommendation** — Yes. Let someone plan a bookshelf by entering panel sizes, stock sizes and quantities, then confirming the kerf. Keep advanced settings one click away and show which ones are active.

**Your answer**
Yes.

### Q7. First usable release

Should we release a complete basic workflow before every Pro feature is ready?

**Recommendation** — Yes. Start with panel and stock entry, kerf, grain direction, calculation, a dimensioned diagram, an ordered cut list, a waste summary and a printable plan. Save advanced optimization controls, guided cutting and specialized exports for later releases. All remain in scope.

**Your answer**
Yes

### Q8. Saving projects

If someone plans a job on a laptop and takes a tablet into the shop, is transferring a project file acceptable for the first release?

**Recommendation** — Yes. Let guests save automatically in their browser and download a project file they can reopen on another device. Defer accounts and automatic cloud sync. If you want sync from day one, say so here.

**Your answer**
Sure.

### Q9. Working offline

If the workshop loses internet access after the app has loaded, should the user still be able to change a panel size and recalculate the plan?

**Recommendation** — Yes. Keep editing, calculation and viewing available offline. This makes the app useful in a workshop with unreliable Wi-Fi, though a large job may take longer on a tablet.

**Your answer**
This depends on the lib algorithm used. If it's availble in the front-end and compatible with the programming language, then yes.

### Q10. Cuts the workshop can make

Should every cut run straight from one edge of the current piece to the opposite edge?

**Recommendation** — Yes. This is called a guillotine cut. After cutting a strip from a sheet, the next cut can cross just that strip. Exclude layouts that require cutting a rectangle out of the middle of an intact sheet, even if they save material.

**Your answer**
Yes.

### Q11. Default optimization priority

Two plans produce every requested panel. One wastes 8% of the material and takes 24 cuts. The other wastes 10% and takes 16 cuts. Should the first plan win by default?

**Recommendation** — Yes. Favor less waste by default, then fewer cuts when waste is equal. Let users choose fewer cuts as their priority when shop time matters more.

**Your answer**
Yes and make the toggle between cut count and waste clearly visible.

### Q12. When some panels do not fit

If the available stock fits only 18 of 20 panels, should the app still show the partial plan?

**Recommendation** — Yes. Mark it incomplete, list the two missing panels with their dimensions and quantities, and carry that warning into any printout or export. Never assume the shop has extra sheets.

**Your answer**
Yes.

### What we agreed in Round 2

- Keep the main screen simple. Make advanced options easy to find and show which are active. Keep the toggle between **Least waste** and **Fewest cuts** clearly visible. The default is least waste, with fewer cuts breaking ties.
- The first release covers panel and stock entry, kerf, grain direction, calculation, dimensioned diagrams, an ordered cut list, a waste summary and printing. Guided cutting, other advanced controls and specialized exports can follow.
- Let guests save automatically in the browser and transfer projects by file. Accounts and automatic cloud sync can wait.
- Require [guillotine cuts](adr/0001-guillotine-cuts.md). Respect the stock quantities entered. Show partial plans, identify missing panels and carry the incomplete warning into printouts and exports.
- **Open condition from Q9** — Support offline recalculation if the chosen optimizer works in the browser with the selected language. No language or library has been chosen.

### Feasibility note for Q9

[Bin Packing](https://github.com/0xdoublesharp/bin-packing) documents a browser build, kerf, rotation rules and guillotine layouts. Its current overview moves cut sequencing to a separate package, while the [WebAssembly guide](https://github.com/0xdoublesharp/bin-packing/blob/main/bindings/wasm/README.md) also describes an earlier combined interface. Before committing to offline calculation, test compatible versions in a browser with the network disconnected. Check finite stock, both priorities and every cut in the returned sequence. This is a candidate, not a selection.

## Round 3 — Measurements, cutting rules and saved plans

Write beneath each **Your answer** line. “Yes” accepts the recommendation. Change any detail you like.

### Q13. Measurements

Should the first release accept both metric and imperial dimensions, including fractions such as `23 5/8"`?

**Recommendation** — Yes. Let each project use millimeters or inches, accept decimal and fractional inches, and show the unit on the diagram and printout. Changing display units should preserve the original dimensions. Add the remaining reference formats later.

**Your answer**
imperial for now. fractional inches as default. we'll support metric later

### Q14. Kerf on the first job

Should the app ask for the cut width before calculating a new user's first plan?

**Recommendation** — Yes. Require a value, allow an explicit zero, and remember the last value with its unit for the next job. On a 1,000 mm strip, two 499 mm pieces leave only 2 mm for the cut. They cannot both fit with a 3 mm kerf.

**Your answer**
Default the kerf thickness (if enabled) to 1/8" like the original website does.

### Q15. Grain and rotation

If a cabinet door must follow the grain but a shelf can turn sideways, should the user be able to specify that in the same job?

**Recommendation** — Yes. Allow rotation by 90° by default. When grain matters, show a grain arrow on the stock and let each panel row specify grain along its length, along its width or unrestricted. Leave a panel unplaced if the only way to fit it violates its grain rule.

**Your answer**
Yes, user should be able to rotate their desired panel orientation

### Q16. Mixing materials

Should the first release allow just one material and thickness per project, with separate jobs for 18 mm plywood and 6 mm backing?

**Recommendation** — Yes. Label the material and thickness once for the whole project and show them on the printout. Allow different sheet sizes within that project. Add automatic grouping by material and thickness later.

**Your answer**
Yes.

### Q17. What counts as waste?

Two plans use the same sheets and make the same panels. One leaves a single large offcut and the other leaves several small scraps. Should they tie on waste?

**Recommendation** — Yes for the first release. Count the area of used sheets that does not become requested panels, including kerf and offcuts. Exclude untouched sheets. Show offcut dimensions so the user can judge reuse. Break the tie by cut count.

**Your answer**
Yes

### Q18. Fewest cuts versus extra sheets

One complete plan takes 12 cuts on two sheets. Another takes 10 cuts on three sheets. Should **Fewest cuts** be allowed to choose the three-sheet plan?

**Recommendation** — Yes. In that mode, favor fewer cuts, then less waste. Show the sheet count and waste next to the cut count so the extra material is obvious. In either mode, prefer completing the job over saving cuts or material.

**Your answer**
Yes

### Q19. Choosing a partial plan

When stock is short, one layout fits four small shelves and another fits one large door. Should the app prefer the four shelves even if the door uses more area?

**Recommendation** — Yes. Maximize the number of panels placed before applying the selected optimization priority. List what was left out. Say “unplaced” unless the app can prove a panel cannot fit.

**Your answer**


### Q20. Reopening a project in the workshop

If someone has already made the first three cuts, should opening the project on a tablet reproduce the exact diagram and cut order they started with?

**Recommendation** — Yes. Save the calculated plan alongside the inputs. Reopen it without recalculating. If the user changes an input or priority, mark the old result as out of date and require a fresh calculation before printing it as current.

**Your answer**


### Q21. If browser calculation falls short

If no suitable browser library passes the checks above, would an internet connection be acceptable for new calculations in the first release?

**Recommendation** — Yes, as a fallback. Keep editing and viewing saved plans available after the app loads. Clearly indicate when recalculation needs a connection and ask before sending a job to a server.

**Your answer**

### What we agreed in Round 3

- Use imperial measurements first, with fractional inches as the default. Add metric later. When kerf is enabled, default to 1/8 inch.
- Let users rotate panels and control grain orientation. Keep one material and thickness per project while allowing multiple stock sizes.
- Count kerf and offcuts as waste and exclude unused sheets. Show offcut dimensions.
- Prefer complete plans. **Fewest cuts** may use an extra sheet to reduce cuts. Break ties in that mode by choosing less waste.

The interview closed after Round 3. Q19–Q21 were left unanswered. The [first-release brief](first-release.md) records the agreed scope and separates those open decisions.
