import assert from 'node:assert/strict';

const box = ({x, y, width, height}) => [x, y, width, height];
const area = ([, , w, h]) => w * h;

// Replay each cut from the original stock. Never trust a child's coordinates
// until they agree with the two pieces produced by its parent.
export function replay(problem, candidate) {
  const {trees, solution, unplaced_quantities} = candidate.raw;
  const stock = new Map(problem.sheets.map(s => [s.name, s.quantity]));
  const missing = problem.demands.map(d => d.quantity);
  let cuts = 0, waste = 0, kerfArea = 0;
  assert.equal(trees.length, solution.layouts.length);
  assert.equal(trees.length, candidate.sheets);

  for (const [i, {nodes}] of trees.entries()) {
    const layout = solution.layouts[i];
    const sheet = problem.sheets.find(s => s.name === layout.sheet_name);
    assert.ok(sheet && stock.get(sheet.name) > 0, 'stock exhausted');
    stock.set(sheet.name, stock.get(sheet.name) - 1);
    const seen = new Set();
    const placements = [...layout.placements];

    function visit(id, piece) {
      assert.ok(!seen.has(id) && nodes[id], 'invalid or reused piece');
      seen.add(id);
      const {region, action} = nodes[id];
      assert.deepEqual(box(region), piece);
      const [x, y, w, h] = piece;
      if (action.kind === 'part') {
        const demand = problem.demands[action.demand_index];
        assert.ok(--missing[action.demand_index] >= 0, 'extra panel');
        assert.ok(!action.rotated || demand.can_rotate, 'grain violation');
        const dimensions = [demand.width, demand.height];
        assert.deepEqual([w, h], action.rotated ? dimensions.reverse() : dimensions);
        const index = placements.findIndex(p => p.name === demand.name &&
          p.rotated === action.rotated && box(p).every((v, j) => v === piece[j]));
        assert.ok(index >= 0, 'panel missing from diagram');
        placements.splice(index, 1);
        return;
      }
      if (action.kind === 'waste') {
        waste += area(piece);
        return;
      }
      assert.equal(action.kind, 'cut');
      cuts++;
      const {axis, offset, children} = action;
      assert.ok(axis === 'vertical' || axis === 'horizontal');
      const vertical = axis === 'vertical';
      const end = offset + sheet.kerf;
      assert.ok(offset >= 0 && end <= (vertical ? w : h), 'cut outside piece');
      const loss = sheet.kerf * (vertical ? h : w);
      kerfArea += loss;
      waste += loss;
      const pieces = (vertical
        ? [[x,y,offset,h], [x+end,y,w-end,h]]
        : [[x,y,w,offset], [x,y+end,w,h-end]])
        .filter(part => area(part) > 0);
      assert.equal(children.length, pieces.length);
      pieces.forEach((part, j) => visit(children[j], part));
    }

    visit(0, [0, 0, sheet.width, sheet.height]);
    assert.equal(seen.size, nodes.length);
    assert.equal(placements.length, 0);
  }
  assert.deepEqual(missing, unplaced_quantities);
  assert.equal(cuts, candidate.cuts);
  assert.equal(kerfArea, solution.total_kerf_area);
  assert.equal(waste, candidate.waste);
  return missing;
}
