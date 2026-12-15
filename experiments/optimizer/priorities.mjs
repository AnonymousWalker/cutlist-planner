// Only compare partial layouts with the same unplaced items. Ranking different
// subsets of a job is still an open product decision (Q19).
export function comparePlans(plans) {
  const complete = plans.filter(p => p.missing === 0);
  const pool = complete.length ? complete : plans;
  if (!complete.length && new Set(pool.map(p => p.unplaced.join(','))).size > 1) {
    return { unresolved: true };
  }
  const choose = (primary, secondary) => plans.indexOf(pool.reduce((a, b) =>
    (a[primary] - b[primary] || a[secondary] - b[secondary]) <= 0 ? a : b));
  return { leastWaste: choose('waste', 'cuts'), fewestCuts: choose('cuts', 'waste') };
}
