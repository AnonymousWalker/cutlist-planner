# Cutlist Planner

Plan rectangular panels from available stock sheets using straight, edge-to-edge cuts. See the [first-release brief](docs/first-release.md), [glossary](GLOSSARY.md) and [architecture decision](docs/adr/0002-pragmatic-layered-architecture.md).

## Verify offline calculation

Use Node.js 20 or later and Chrome. The [experiment](docs/optimizer-validation.md) calculates ten jobs in a worker after disconnecting the browser, then independently replays the cuts.

```sh
cd experiments/optimizer
npm ci --ignore-scripts
npm test
```
