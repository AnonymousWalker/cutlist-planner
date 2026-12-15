# Cutlist Planner

Enter rectangular panels, sheet sizes and quantities. Choose **Least waste** or **Fewest cuts**, then select **Calculate plan**. After the worker loads you can recalculate offline. Reloading restores the cabinet example.

Use the sheet controls to inspect each layout and its ordered cut list. Hover a panel row to highlight its pieces.

Print the current plan to take it to the workshop. After changing dimensions, recalculate before printing. Incomplete plans list the missing panels on each printed sheet.

## Run locally

Use Node.js 22.12 or later. Install Chrome for browser tests or set `CHROME_PATH` to a Chromium executable.

```sh
npm ci
npm run check
npm run dev
```

The [application rules](src/application) select a plan from candidates produced by the [optimizer worker](src/infrastructure/optimizer.worker.ts). See the [architecture decision](docs/adr/0002-pragmatic-layered-architecture.md) and [independent offline experiment](docs/optimizer-validation.md).
