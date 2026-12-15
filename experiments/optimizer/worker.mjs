import init, { solve2dStaged, version } from './bin_packing_wasm.js';
import { comparePlans } from './priorities.mjs';

await init();

// The staged solver optimizes for sheet count or cost. Sample multiple legal
// inventories and first-cut directions to expose alternatives to the caller.
function generate(problem) {
  const inventories = [problem.sheets];
  if (problem.sheets.length > 1) {
    for (const sheet of problem.sheets) inventories.push([sheet]);
  }
  const candidates = [];
  for (const sheets of inventories) {
    for (const first_axis of ['any', 'horizontal', 'vertical']) {
      const raw = solve2dStaged({
        packing: { problem: { ...problem, sheets } },
        rules: { first_axis },
      }, { beam_width: 12, max_states: 4000 });
      const cuts = raw.trees.reduce((n, tree) =>
        n + tree.nodes.filter(node => node.action.kind === 'cut').length, 0);
      candidates.push({
        cuts,
        waste: raw.solution.total_waste_area,
        unplaced: raw.unplaced_quantities,
        missing: raw.unplaced_quantities.reduce((sum, n) => sum + n, 0),
        sheets: raw.solution.sheet_count,
        raw,
      });
    }
  }
  return candidates;
}

self.onmessage = ({data}) => {
  try {
    const candidates = generate(data);
    postMessage({ candidates, ...comparePlans(candidates) });
  } catch (error) {
    postMessage({error: String(error)});
  }
};
postMessage({ version: version() });
