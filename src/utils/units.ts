const UNIT_MULTIPLIERS: Record<string, number> = {
  p: 1e-12,
  n: 1e-9,
  u: 1e-6,
  'µ': 1e-6,
  'μ': 1e-6, // Greek mu U+03BC vs micro sign U+00B5
  m: 1e-3,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  G: 1e9,
}

/**
 * Parse an engineering-formatted value (e.g. "1 kΩ", "100µF", "4.7m", "1e-6", "5 V")
 * into its base numeric value. Returns null if invalid.
 */
export function parseEngineeringValue(input: string | number | boolean | undefined): number | null {
  if (input === undefined || input === null || typeof input === 'boolean') return null
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : null
  }

  const raw = String(input).trim()
  if (!raw) return null

  // Strip known unit suffixes like Ω, Ohm, F, H, V, A, W, Hz, s, %
  const cleaned = raw
    .replace(/(ohms?|Ω|volt[s]?|amp[s]?|farad[s]?|henry|henries|watt[s]?|hz|sec|s|%)/gi, '')
    .trim()

  // Handle scientific notation directly (e.g. 1e-6, 2.5E3)
  const sciMatch = cleaned.match(/^([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)$/)
  if (sciMatch) {
    const val = Number(sciMatch[1])
    return Number.isFinite(val) ? val : null
  }

  // Handle number followed by SI prefix (e.g. 10k, 4.7 µ, 100n, 2.2M)
  const prefixMatch = cleaned.match(/^([+-]?\d*\.?\d+)\s*([pnuµμmkKMGT])$/)
  if (prefixMatch) {
    const num = Number(prefixMatch[1])
    const prefix = prefixMatch[2]
    const mult = UNIT_MULTIPLIERS[prefix]
    if (!Number.isFinite(num) || !mult) return null
    return num * mult
  }

  return null
}

/**
 * Format a numeric value in clean engineering notation with the given unit.
 */
export function formatEngineeringValue(value: number, unit = '', decimals = 3): string {
  if (!Number.isFinite(value)) return `— ${unit}`.trim()
  if (value === 0) return `0 ${unit}`.trim()

  const abs = Math.abs(value)
  const prefixes: [number, string][] = [
    [1e9, 'G'],
    [1e6, 'M'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'µ'],
    [1e-9, 'n'],
    [1e-12, 'p'],
  ]

  for (const [scale, prefix] of prefixes) {
    if (abs >= scale * 0.999999) {
      const scaled = value / scale
      const fixed = Number(scaled.toFixed(decimals))
      return `${fixed} ${prefix}${unit}`.trim()
    }
  }

  return `${value.toExponential(2)} ${unit}`.trim()
}

export function validatePositiveEngineeringValue(
  input: string | number | boolean | undefined,
  fieldLabel: string,
  allowZero = false
): string | null {
  const num = parseEngineeringValue(input)
  if (num === null) {
    return `${fieldLabel}: invalid engineering value (e.g., 1k, 100µ, 4.7m)`
  }
  if (!allowZero && num <= 0) {
    return `${fieldLabel}: must be greater than 0`
  }
  if (allowZero && num < 0) {
    return `${fieldLabel}: cannot be negative`
  }
  return null
}

export function formatVoltage(v: number): string {
  return formatEngineeringValue(v, 'V', 3)
}

export function formatCurrent(i: number): string {
  return formatEngineeringValue(i, 'A', 3)
}

export function formatPower(p: number): string {
  return formatEngineeringValue(p, 'W', 3)
}

export function formatResistance(r: number): string {
  return formatEngineeringValue(r, 'Ω', 3)
}

export function formatFrequency(f: number): string {
  return formatEngineeringValue(f, 'Hz', 3)
}

export function formatTime(t: number): string {
  return formatEngineeringValue(t, 's', 3)
}
