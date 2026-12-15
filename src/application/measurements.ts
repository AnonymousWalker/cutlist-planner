// Keep geometry exact through the solver and convert only at display time.
export const unitsPerInch = 64

export function parseInches(input: string): number {
  const text = input.trim().replace(/["″]$/, '').trim()
  const mixed = /^(?:(\d+)[ -]+)?(\d+)\/(\d+)$/.exec(text)
  if (mixed) {
    const whole = Number(mixed[1] ?? 0)
    const numerator = Number(mixed[2])
    const denominator = Number(mixed[3])
    if (
      denominator > 0 &&
      unitsPerInch % denominator === 0 &&
      Number.isSafeInteger(numerator) &&
      (!mixed[1] || numerator < denominator)
    ) {
      return whole * unitsPerInch + numerator * (unitsPerInch / denominator)
    }
  }
  if (/^(?:\d+|\d*\.\d{1,6})$/.test(text)) {
    const ticks = Number(text) * unitsPerInch
    if (Number.isSafeInteger(ticks)) return ticks
  }
  throw new Error('Use inches to 1/64 precision, such as 12 or 12 1/2.')
}

export function inches(ticks: number) {
  const whole = Math.floor(ticks / unitsPerInch)
  let numerator = ticks % unitsPerInch
  if (!numerator) return String(whole)
  let denominator = unitsPerInch
  while (numerator % 2 === 0) {
    numerator /= 2
    denominator /= 2
  }
  return (whole ? whole + ' ' : '') + numerator + '/' + denominator
}
