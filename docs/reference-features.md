# CutList Optimizer web features

These observations come from the [public web app](https://www.cutlistoptimizer.com/) on December 14, 2026. They describe the reference product. Release scope remains open.

| Area | What the public interface shows |
| --- | --- |
| Job entry | Separate panel and stock sheet tables with length, width and quantity. The panel menu supports saved lists, CSV and Excel import and export, a CSV template and clipboard transfer. |
| Measurements | Generic units, millimeters, centimeters, meters, decimal and fractional inches, and feet with decimal or fractional inches. Users can change dimension order and decimal places. |
| Planning | Kerf, a one-sheet option, labels, materials, edge banding and grain direction. Identical sheet layouts can be grouped. |
| Pro settings | Users can favor lower waste, fewer cuts or smaller stock sheets. They can also favor a cut direction, limit narrow leftover strips and trim selected sheet edges. The edge trim allowance includes the kerf. |
| Results | Whole-job and per-sheet summaries cover area, offcuts, trim, cut count, cut length and banding. The app lists panels that did not fit and flags results when inputs change. |
| Workshop | An ordered cut sequence and a guided mode with start, resume and restart controls. |
| Projects and reports | Save, save as, load, export results and export labels. |
| Accounts and payments | Sign-in, account deletion, plan upgrades, subscriptions, a short-term pass and invoices. |

## Evidence limits

The settings and panel menu were inspected while signed out. Result, account and payment controls also appear in the public page markup. No paid workflow, saved-project synchronization or solver output was tested. The table is a starting inventory for comparison, not a complete acceptance test.
