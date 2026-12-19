import { formatEngineeringValue, parseEngineeringValue } from '../utils/units'

export type CalculatorId =
  | 'ohms_law'
  | 'resistor_color_code'
  | 'series_resistor'
  | 'parallel_resistor'
  | 'voltage_divider'
  | 'capacitive_reactance'
  | 'inductive_reactance'
  | 'rc_time_constant'
  | 'rlc_resonance'
  | 'frequency_wavelength'
  | 'decibel'
  | 'op_amp_gain'
  | 'led_resistor'
  | 'transistor_current'

export interface CalculatorResultItem {
  label: string
  value: string
  colorSwatch?: string[]
}

export interface CalculatorInputField {
  key: string
  label: string
  placeholder: string
  type?: 'text' | 'select'
  options?: string[]
  defaultValue?: string
}

export interface CalculatorSpec {
  id: CalculatorId
  title: string
  formula: string
  inputs: CalculatorInputField[]
  compute: (values: Record<string, string>) => { results: CalculatorResultItem[]; error?: string }
}

const COLOR_NAMES = ['Black', 'Brown', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet', 'Gray', 'White']
const COLOR_HEX: Record<string, string> = {
  Black: '#1e293b',
  Brown: '#78350f',
  Red: '#dc2626',
  Orange: '#ea580c',
  Yellow: '#eab308',
  Green: '#16a34a',
  Blue: '#2563eb',
  Violet: '#7c3aed',
  Gray: '#64748b',
  White: '#f8fafc',
  Gold: '#ca8a04',
  Silver: '#cbd5e1',
}

export function computeResistorColorBands(resistanceOhms: number, tolerancePct: number): string[] {
  if (resistanceOhms <= 0 || !Number.isFinite(resistanceOhms)) return []
  let exp = Math.floor(Math.log10(resistanceOhms)) - 1
  if (exp < -2) exp = -2
  if (exp > 9) exp = 9
  const sig = Math.round(resistanceOhms / Math.pow(10, exp))
  let d1 = Math.floor(sig / 10)
  let d2 = sig % 10
  if (d1 >= 10) {
    d1 = 1
    d2 = 0
    exp += 1
  }
  const multColor =
    exp === -1 ? 'Gold' : exp === -2 ? 'Silver' : COLOR_NAMES[Math.max(0, Math.min(9, exp))]
  const tolColor =
    tolerancePct === 1
      ? 'Brown'
      : tolerancePct === 2
      ? 'Red'
      : tolerancePct === 10
      ? 'Silver'
      : 'Gold'
  return [COLOR_NAMES[d1] || 'Black', COLOR_NAMES[d2] || 'Black', multColor, tolColor]
}

export const ECE_CALCULATORS: CalculatorSpec[] = [
  {
    id: 'ohms_law',
    title: "Ohm's Law",
    formula: 'V = I × R,  P = V × I',
    inputs: [
      { key: 'v', label: 'Voltage (V)', placeholder: 'e.g. 5 (leave blank to solve)' },
      { key: 'i', label: 'Current (A)', placeholder: 'e.g. 5m (leave blank to solve)' },
      { key: 'r', label: 'Resistance (Ω)', placeholder: 'e.g. 1k (leave blank to solve)' },
    ],
    compute: vals => {
      const v = vals.v?.trim() ? parseEngineeringValue(vals.v) : null
      const i = vals.i?.trim() ? parseEngineeringValue(vals.i) : null
      const r = vals.r?.trim() ? parseEngineeringValue(vals.r) : null
      const count = [v, i, r].filter(x => x !== null).length
      if (count < 2) return { results: [], error: 'Enter any two values to solve the third.' }
      if (v !== null && r !== null && i === null) {
        if (r <= 0) return { results: [], error: 'Resistance must be > 0.' }
        const curr = v / r
        return {
          results: [
            { label: 'Current (I)', value: formatEngineeringValue(curr, 'A') },
            { label: 'Power (P)', value: formatEngineeringValue(v * curr, 'W') },
          ],
        }
      }
      if (i !== null && r !== null && v === null) {
        const volt = i * r
        return {
          results: [
            { label: 'Voltage (V)', value: formatEngineeringValue(volt, 'V') },
            { label: 'Power (P)', value: formatEngineeringValue(volt * i, 'W') },
          ],
        }
      }
      if (v !== null && i !== null) {
        if (i === 0) return { results: [], error: 'Current cannot be 0 when solving for R.' }
        const res = v / i
        return {
          results: [
            { label: 'Resistance (R)', value: formatEngineeringValue(res, 'Ω') },
            { label: 'Power (P)', value: formatEngineeringValue(v * i, 'W') },
          ],
        }
      }
      return { results: [], error: 'Leave one field blank to calculate it.' }
    },
  },
  {
    id: 'resistor_color_code',
    title: 'Resistor Color Code',
    formula: 'R = (10·D1 + D2) × 10^M ± Tol%',
    inputs: [
      { key: 'r', label: 'Resistance (Ω)', placeholder: 'e.g. 4.7k or 1000', defaultValue: '1k' },
      { key: 'tol', label: 'Tolerance (%)', placeholder: '5', type: 'select', options: ['1', '2', '5', '10'], defaultValue: '5' },
    ],
    compute: vals => {
      const r = parseEngineeringValue(vals.r)
      const tol = Number(vals.tol || 5)
      if (!r || r <= 0) return { results: [], error: 'Enter a valid positive resistance (e.g. 1k, 470).' }
      const bands = computeResistorColorBands(r, tol)
      return {
        results: [
          {
            label: '4-Band Code',
            value: bands.join(' - '),
            colorSwatch: bands.map(b => COLOR_HEX[b] || '#94a3b8'),
          },
          { label: 'Nominal Value', value: formatEngineeringValue(r, 'Ω') },
          { label: 'Tolerance', value: `±${tol}%` },
        ],
      }
    },
  },
  {
    id: 'series_resistor',
    title: 'Series Resistors',
    formula: 'R_total = R1 + R2 + R3 + ...',
    inputs: [
      { key: 'list', label: 'Resistor Values (comma separated, Ω)', placeholder: 'e.g. 1k, 2.2k, 470', defaultValue: '1k, 1k' },
    ],
    compute: vals => {
      const parts = (vals.list || '').split(',').map(s => parseEngineeringValue(s)).filter((n): n is number => n !== null && n > 0)
      if (parts.length === 0) return { results: [], error: 'Enter comma-separated positive values (e.g. 1k, 2.2k).' }
      const total = parts.reduce((a, b) => a + b, 0)
      return {
        results: [
          { label: 'Count', value: `${parts.length} resistors` },
          { label: 'Total Resistance (Req)', value: formatEngineeringValue(total, 'Ω') },
        ],
      }
    },
  },
  {
    id: 'parallel_resistor',
    title: 'Parallel Resistors',
    formula: '1 / Req = 1/R1 + 1/R2 + ...',
    inputs: [
      { key: 'list', label: 'Resistor Values (comma separated, Ω)', placeholder: 'e.g. 1k, 1k', defaultValue: '1k, 1k' },
    ],
    compute: vals => {
      const parts = (vals.list || '').split(',').map(s => parseEngineeringValue(s)).filter((n): n is number => n !== null && n > 0)
      if (parts.length === 0) return { results: [], error: 'Enter comma-separated positive values (e.g. 1k, 1k).' }
      const gTotal = parts.reduce((sum, r) => sum + 1 / r, 0)
      const req = 1 / gTotal
      return {
        results: [
          { label: 'Count', value: `${parts.length} resistors` },
          { label: 'Equivalent Resistance (Req)', value: formatEngineeringValue(req, 'Ω') },
        ],
      }
    },
  },
  {
    id: 'voltage_divider',
    title: 'Voltage Divider',
    formula: 'Vout = Vin × R2 / (R1 + R2)',
    inputs: [
      { key: 'vin', label: 'Input Voltage (Vin, V)', placeholder: '10', defaultValue: '10' },
      { key: 'r1', label: 'Top Resistor (R1, Ω)', placeholder: '1k', defaultValue: '1k' },
      { key: 'r2', label: 'Bottom Resistor (R2, Ω)', placeholder: '1k', defaultValue: '1k' },
    ],
    compute: vals => {
      const vin = parseEngineeringValue(vals.vin)
      const r1 = parseEngineeringValue(vals.r1)
      const r2 = parseEngineeringValue(vals.r2)
      if (vin === null || !r1 || !r2 || r1 <= 0 || r2 <= 0) {
        return { results: [], error: 'Enter valid Vin and positive R1, R2.' }
      }
      const vout = (vin * r2) / (r1 + r2)
      const i = vin / (r1 + r2)
      return {
        results: [
          { label: 'Output Voltage (Vout)', value: formatEngineeringValue(vout, 'V') },
          { label: 'Divider Current (I)', value: formatEngineeringValue(i, 'A') },
          { label: 'Total Resistance', value: formatEngineeringValue(r1 + r2, 'Ω') },
          { label: 'Total Power', value: formatEngineeringValue(vin * i, 'W') },
        ],
      }
    },
  },
  {
    id: 'capacitive_reactance',
    title: 'Capacitive Reactance',
    formula: 'Xc = 1 / (2π f C)',
    inputs: [
      { key: 'f', label: 'Frequency (Hz)', placeholder: '1k', defaultValue: '1k' },
      { key: 'c', label: 'Capacitance (F)', placeholder: '100n', defaultValue: '100n' },
    ],
    compute: vals => {
      const f = parseEngineeringValue(vals.f)
      const c = parseEngineeringValue(vals.c)
      if (!f || !c || f <= 0 || c <= 0) return { results: [], error: 'Frequency and Capacitance must be > 0.' }
      const xc = 1 / (2 * Math.PI * f * c)
      return {
        results: [{ label: 'Capacitive Reactance (Xc)', value: formatEngineeringValue(xc, 'Ω') }],
      }
    },
  },
  {
    id: 'inductive_reactance',
    title: 'Inductive Reactance',
    formula: 'XL = 2π f L',
    inputs: [
      { key: 'f', label: 'Frequency (Hz)', placeholder: '1k', defaultValue: '1k' },
      { key: 'l', label: 'Inductance (H)', placeholder: '10m', defaultValue: '10m' },
    ],
    compute: vals => {
      const f = parseEngineeringValue(vals.f)
      const l = parseEngineeringValue(vals.l)
      if (!f || !l || f <= 0 || l <= 0) return { results: [], error: 'Frequency and Inductance must be > 0.' }
      const xl = 2 * Math.PI * f * l
      return {
        results: [{ label: 'Inductive Reactance (XL)', value: formatEngineeringValue(xl, 'Ω') }],
      }
    },
  },
  {
    id: 'rc_time_constant',
    title: 'RC Time Constant',
    formula: 'τ = R × C,  fc = 1 / (2πRC)',
    inputs: [
      { key: 'r', label: 'Resistance (Ω)', placeholder: '1k', defaultValue: '1k' },
      { key: 'c', label: 'Capacitance (F)', placeholder: '100µ', defaultValue: '100µ' },
    ],
    compute: vals => {
      const r = parseEngineeringValue(vals.r)
      const c = parseEngineeringValue(vals.c)
      if (!r || !c || r <= 0 || c <= 0) return { results: [], error: 'Resistance and Capacitance must be > 0.' }
      const tau = r * c
      const fc = 1 / (2 * Math.PI * tau)
      return {
        results: [
          { label: 'Time Constant (τ)', value: formatEngineeringValue(tau, 's') },
          { label: '5τ Settling Time (99.3%)', value: formatEngineeringValue(5 * tau, 's') },
          { label: 'Cutoff Frequency (fc)', value: formatEngineeringValue(fc, 'Hz') },
        ],
      }
    },
  },
  {
    id: 'rlc_resonance',
    title: 'RLC Resonance',
    formula: 'f₀ = 1 / (2π√(LC)),  Q = (1/R)√(L/C)',
    inputs: [
      { key: 'r', label: 'Resistance (Ω)', placeholder: '100', defaultValue: '100' },
      { key: 'l', label: 'Inductance (H)', placeholder: '100m', defaultValue: '100m' },
      { key: 'c', label: 'Capacitance (F)', placeholder: '10µ', defaultValue: '10µ' },
    ],
    compute: vals => {
      const r = parseEngineeringValue(vals.r)
      const l = parseEngineeringValue(vals.l)
      const c = parseEngineeringValue(vals.c)
      if (!r || !l || !c || r <= 0 || l <= 0 || c <= 0) {
        return { results: [], error: 'R, L, and C must all be > 0.' }
      }
      const f0 = 1 / (2 * Math.PI * Math.sqrt(l * c))
      const q = (1 / r) * Math.sqrt(l / c)
      const bw = f0 / q
      return {
        results: [
          { label: 'Resonant Frequency (f₀)', value: formatEngineeringValue(f0, 'Hz') },
          { label: 'Quality Factor (Q)', value: q.toFixed(3) },
          { label: 'Bandwidth (Δf)', value: formatEngineeringValue(bw, 'Hz') },
        ],
      }
    },
  },
  {
    id: 'frequency_wavelength',
    title: 'Frequency & Wavelength',
    formula: 'λ = c / f,  T = 1 / f',
    inputs: [
      { key: 'f', label: 'Frequency (Hz)', placeholder: '100M', defaultValue: '100M' },
      { key: 'medium', label: 'Medium', placeholder: 'Vacuum', type: 'select', options: ['Vacuum / Air', 'Coax (0.66c)', 'FR-4 PCB (0.47c)'], defaultValue: 'Vacuum / Air' },
    ],
    compute: vals => {
      const f = parseEngineeringValue(vals.f)
      if (!f || f <= 0) return { results: [], error: 'Frequency must be > 0.' }
      const c = 299792458
      const factor = vals.medium?.includes('0.66') ? 0.66 : vals.medium?.includes('0.47') ? 0.47 : 1
      const lambda = (c * factor) / f
      return {
        results: [
          { label: 'Wavelength (λ)', value: formatEngineeringValue(lambda, 'm') },
          { label: 'Period (T)', value: formatEngineeringValue(1 / f, 's') },
        ],
      }
    },
  },
  {
    id: 'decibel',
    title: 'Decibel (dB) Calculator',
    formula: 'dB(Power) = 10·log10(P2/P1),  dB(Volt) = 20·log10(V2/V1)',
    inputs: [
      { key: 'mode', label: 'Quantity', placeholder: 'Power', type: 'select', options: ['Power Ratio (10·log10)', 'Voltage Ratio (20·log10)'], defaultValue: 'Power Ratio (10·log10)' },
      { key: 'x1', label: 'Reference (P1 or V1)', placeholder: '1', defaultValue: '1' },
      { key: 'x2', label: 'Measured (P2 or V2)', placeholder: '2', defaultValue: '2' },
    ],
    compute: vals => {
      const x1 = parseEngineeringValue(vals.x1)
      const x2 = parseEngineeringValue(vals.x2)
      if (!x1 || !x2 || x1 <= 0 || x2 <= 0) return { results: [], error: 'Both values must be > 0.' }
      const isVolt = vals.mode?.includes('Voltage')
      const db = (isVolt ? 20 : 10) * Math.log10(x2 / x1)
      return {
        results: [
          { label: 'Ratio', value: (x2 / x1).toFixed(4) },
          { label: 'Gain / Attenuation', value: `${db >= 0 ? '+' : ''}${db.toFixed(3)} dB` },
        ],
      }
    },
  },
  {
    id: 'op_amp_gain',
    title: 'Op-Amp Gain',
    formula: 'Inverting: −Rf/Rin,  Non-Inverting: 1 + Rf/Rin',
    inputs: [
      { key: 'rf', label: 'Feedback Resistor (Rf, Ω)', placeholder: '10k', defaultValue: '10k' },
      { key: 'rin', label: 'Input Resistor (Rin, Ω)', placeholder: '1k', defaultValue: '1k' },
      { key: 'vin', label: 'Input Voltage (Vin, V)', placeholder: '1', defaultValue: '1' },
    ],
    compute: vals => {
      const rf = parseEngineeringValue(vals.rf)
      const rin = parseEngineeringValue(vals.rin)
      const vin = parseEngineeringValue(vals.vin) ?? 1
      if (!rf || !rin || rf <= 0 || rin <= 0) return { results: [], error: 'Rf and Rin must be > 0.' }
      const avInv = -(rf / rin)
      const avNonInv = 1 + rf / rin
      return {
        results: [
          { label: 'Inverting Gain', value: avInv.toFixed(3) },
          { label: 'Inverting Vout', value: formatEngineeringValue(avInv * vin, 'V') },
          { label: 'Non-Inverting Gain', value: `+${avNonInv.toFixed(3)}` },
          { label: 'Non-Inverting Vout', value: formatEngineeringValue(avNonInv * vin, 'V') },
        ],
      }
    },
  },
  {
    id: 'led_resistor',
    title: 'LED Resistor Calculator',
    formula: 'R = (Vs − Vf) / I_LED',
    inputs: [
      { key: 'vs', label: 'Supply Voltage (Vs, V)', placeholder: '5', defaultValue: '5' },
      { key: 'vf', label: 'LED Forward Voltage (Vf, V)', placeholder: '2.0', defaultValue: '2.0' },
      { key: 'iled', label: 'Target LED Current (A)', placeholder: '10m', defaultValue: '10m' },
    ],
    compute: vals => {
      const vs = parseEngineeringValue(vals.vs)
      const vf = parseEngineeringValue(vals.vf)
      const iled = parseEngineeringValue(vals.iled)
      if (vs === null || vf === null || !iled || iled <= 0) {
        return { results: [], error: 'Enter valid Vs, Vf, and positive I_LED.' }
      }
      if (vs <= vf) return { results: [], error: 'Supply voltage Vs must exceed LED Vf.' }
      const r = (vs - vf) / iled
      const p = (vs - vf) * iled
      return {
        results: [
          { label: 'Required Resistor (R)', value: formatEngineeringValue(r, 'Ω') },
          { label: 'Resistor Power', value: formatEngineeringValue(p, 'W') },
          { label: 'Recommended Rating', value: formatEngineeringValue(p * 2, 'W') },
        ],
      }
    },
  },
  {
    id: 'transistor_current',
    title: 'Transistor Current (BJT)',
    formula: 'Ic = β · Ib,  Ie = (β + 1) · Ib',
    inputs: [
      { key: 'ib', label: 'Base Current (Ib, A)', placeholder: '100µ', defaultValue: '100µ' },
      { key: 'beta', label: 'Current Gain (β / hFE)', placeholder: '100', defaultValue: '100' },
    ],
    compute: vals => {
      const ib = parseEngineeringValue(vals.ib)
      const beta = parseEngineeringValue(vals.beta)
      if (ib === null || ib < 0 || !beta || beta <= 0) {
        return { results: [], error: 'Enter non-negative Ib and positive β.' }
      }
      const ic = beta * ib
      const ie = (beta + 1) * ib
      const alpha = beta / (beta + 1)
      return {
        results: [
          { label: 'Collector Current (Ic)', value: formatEngineeringValue(ic, 'A') },
          { label: 'Emitter Current (Ie)', value: formatEngineeringValue(ie, 'A') },
          { label: 'Common-Base Gain (α)', value: alpha.toFixed(4) },
        ],
      }
    },
  },
]
