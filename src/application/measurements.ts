// Keep geometry exact through the solver and convert only at display time.
export const unitsPerInch = 64

export function parseInches(input: string): number {
  const text = input.trim().replace(/["″]$/, '').trim()
  const fraction = /^(?:(\d+)(?: +| *- *))?(\d+)\/(\d+)$/.exec(text)
  const decimal = /^(\d*)(?:\.(\d{1,6})0*)?$/.exec(text)
  const measurement = fraction ?? decimal
  if (measurement && text) {
    const [, whole = '', digits = '0', divisor] = measurement
    const numerator = BigInt(digits)
    const denominator = divisor === undefined ? 10n ** BigInt(digits.length) : BigInt(divisor)
    const scale = BigInt(unitsPerInch)
    const fractionTicks = numerator * scale
    if (
      denominator > 0n &&
      (!fraction || !whole || numerator < denominator) &&
      fractionTicks % denominator === 0n
    ) {
      const ticks = Number(BigInt(whole || '0') * scale + fractionTicks / denominator)
      if (Number.isSafeInteger(ticks)) return ticks
    }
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
