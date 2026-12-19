import {
  AcSweepSample,
  ComponentInstance,
  ComponentType,
  NodeId,
  SimulationResult,
  SimulationSettings,
  Wire,
  WireJunction,
} from '../types/circuit'
import { parseEngineeringValue } from '../utils/units'
import { buildNodeGraph } from './nodeGraph'

interface Complex {
  re: number
  im: number
}

const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im })
const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im })
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
const cDiv = (a: Complex, b: Complex): Complex => {
  const denom = b.re * b.re + b.im * b.im
  if (denom < 1e-30) return { re: 0, im: 0 }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  }
}
const cAbs = (a: Complex): number => Math.hypot(a.re, a.im)
const cDeg = (a: Complex): number => (Math.atan2(a.im, a.re) * 180) / Math.PI

function solveComplexLinearSystem(A: Complex[][], b: Complex[]): Complex[] {
  const n = b.length
  if (n === 0) return []
  const M = A.map((row, i) => [...row.map(c => ({ ...c })), { ...b[i] }])

  for (let col = 0; col < n; col++) {
    let pivotRow = col
    let maxVal = cAbs(M[col][col])
    for (let r = col + 1; r < n; r++) {
      const val = cAbs(M[r][col])
      if (val > maxVal) {
        maxVal = val
        pivotRow = r
      }
    }
    if (maxVal < 1e-14) {
      throw new Error(
        'Singular AC circuit matrix. Ensure all reactive branches are connected and a Ground reference exists.'
      )
    }
    if (pivotRow !== col) {
      const tmp = M[col]
      M[col] = M[pivotRow]
      M[pivotRow] = tmp
    }
    const pivot = M[col][col]
    for (let r = col + 1; r < n; r++) {
      const factor = cDiv(M[r][col], pivot)
      if (factor.re === 0 && factor.im === 0) continue
      for (let c = col; c <= n; c++) {
        M[r][c] = cSub(M[r][c], cMul(factor, M[col][c]))
      }
    }
  }

  const x: Complex[] = Array.from({ length: n }, () => ({ re: 0, im: 0 }))
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n]
    for (let c = r + 1; c < n; c++) {
      sum = cSub(sum, cMul(M[r][c], x[c]))
    }
    x[r] = cDiv(sum, M[r][r])
  }
  return x
}

function isAcVoltageSource(type: ComponentType): boolean {
  return (
    type === ComponentType.AcVoltageSource ||
    type === ComponentType.SineSource ||
    type === ComponentType.SquareSource ||
    type === ComponentType.TriangleSource ||
    type === ComponentType.PulseSource ||
    type === ComponentType.FunctionGenerator ||
    type === ComponentType.DcVoltageSource ||
    type === ComponentType.Battery
  )
}

/**
 * Runs small-signal AC phasor frequency sweep across logarithmic decades.
 * Treats AC/Sine/FunctionGenerator/Pulse sources as 1 Vrms (or configured amplitude) AC excitation
 * and DC sources as AC ground (0 V phasor) unless no AC source exists, in which case DC source acts as excitation.
 */
export function simulateAcSweep(
  components: ComponentInstance[],
  wires: Wire[],
  junctions: WireJunction[],
  settings: SimulationSettings
): SimulationResult {
  if (components.length === 0) {
    throw new Error('Circuit is empty. Add components before running AC Sweep.')
  }

  const graph = buildNodeGraph(components, wires, junctions)
  if (!graph.groundNodeId) {
    throw new Error('Missing Ground: add a Ground (GND) reference to run AC Sweep.')
  }

  const nonGroundNodes = graph.nodes.filter(n => !n.isGround).map(n => n.id)
  const nodeIndex = new Map<NodeId, number>()
  nonGroundNodes.forEach((id, idx) => nodeIndex.set(id, idx))
  const N = nonGroundNodes.length

  const hasExplicitAc = components.some(
    c =>
      c.type === ComponentType.AcVoltageSource ||
      c.type === ComponentType.SineSource ||
      c.type === ComponentType.FunctionGenerator ||
      c.type === ComponentType.SquareSource ||
      c.type === ComponentType.TriangleSource ||
      c.type === ComponentType.PulseSource
  )

  const vSources: { comp: ComponentInstance; branchIdx: number; amp: number }[] = []
  const opamps: { comp: ComponentInstance; branchIdx: number }[] = []
  let extra = 0
  for (const c of components) {
    if (isAcVoltageSource(c.type)) {
      const isDcOnly = c.type === ComponentType.DcVoltageSource || c.type === ComponentType.Battery
      const amp =
        isDcOnly && hasExplicitAc
          ? 0
          : parseEngineeringValue(c.properties.amplitude ?? c.properties.voltage) ?? 1
      vSources.push({ comp: c, branchIdx: N + extra++, amp })
    } else if (c.type === ComponentType.OperationalAmplifier) {
      opamps.push({ comp: c, branchIdx: N + extra++ })
    }
  }

  const size = N + extra
  const startFreq = Math.max(0.1, settings.acStartFreq ?? 10)
  const stopFreq = Math.max(startFreq * 10, settings.acStopFreq ?? 100000)
  const ptsPerDecade = Math.max(5, Math.min(40, settings.acPointsPerDecade ?? 15))
  const decades = Math.log10(stopFreq / startFreq)
  const totalPoints = Math.max(10, Math.round(decades * ptsPerDecade))

  const getTermNode = (compId: string, termId: string): number => {
    const nId = graph.terminalNodeMap[`${compId}:${termId}`]
    if (!nId || nId === 'GND') return -1
    return nodeIndex.get(nId) ?? -1
  }

  const acSweepData: AcSweepSample[] = []
  let refVin = 1
  if (vSources.length > 0) {
    const firstActive = vSources.find(s => s.amp > 0)
    if (firstActive) refVin = firstActive.amp
  }

  for (let pIdx = 0; pIdx <= totalPoints; pIdx++) {
    const freq = startFreq * Math.pow(stopFreq / startFreq, pIdx / totalPoints)
    const omega = 2 * Math.PI * freq

    const A: Complex[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ({ re: 0, im: 0 }))
    )
    const z: Complex[] = Array.from({ length: size }, () => ({ re: 0, im: 0 }))

    const stampY = (n1: number, n2: number, y: Complex) => {
      if (n1 >= 0) A[n1][n1] = cAdd(A[n1][n1], y)
      if (n2 >= 0) A[n2][n2] = cAdd(A[n2][n2], y)
      if (n1 >= 0 && n2 >= 0) {
        A[n1][n2] = cSub(A[n1][n2], y)
        A[n2][n1] = cSub(A[n2][n1], y)
      }
    }

    for (let i = 0; i < N; i++) {
      A[i][i] = cAdd(A[i][i], { re: 1e-11, im: 0 })
    }

    for (const comp of components) {
      const p = comp.properties
      switch (comp.type) {
        case ComponentType.Resistor:
        case ComponentType.VariableResistor: {
          const r = Math.max(1e-6, parseEngineeringValue(p.resistance) ?? 1000)
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), { re: 1 / r, im: 0 })
          break
        }
        case ComponentType.Potentiometer: {
          const rTotal = Math.max(1e-6, parseEngineeringValue(p.resistance) ?? 10000)
          const w = Math.min(99, Math.max(1, Number(p.wiperPosition) || 50)) / 100
          const n1 = getTermNode(comp.id, 't1')
          const n2 = getTermNode(comp.id, 't2')
          const nw = getTermNode(comp.id, 't3')
          stampY(n1, nw, { re: 1 / (rTotal * w), im: 0 })
          stampY(nw, n2, { re: 1 / (rTotal * (1 - w)), im: 0 })
          break
        }
        case ComponentType.Capacitor:
        case ComponentType.VariableCapacitor:
        case ComponentType.PolarizedCapacitor: {
          const c = Math.max(1e-15, parseEngineeringValue(p.capacitance) ?? 1e-6)
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), {
            re: 1e-11,
            im: omega * c,
          })
          break
        }
        case ComponentType.Inductor: {
          const l = Math.max(1e-12, parseEngineeringValue(p.inductance) ?? 1e-3)
          const dcr = Math.max(0.01, parseEngineeringValue(p.seriesResistance) ?? 0.1)
          const zL: Complex = { re: dcr, im: omega * l }
          const yL = cDiv({ re: 1, im: 0 }, zL)
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), yL)
          break
        }
        case ComponentType.Switch:
        case ComponentType.PushButton: {
          const closed = String(p.state) === 'closed'
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), {
            re: closed ? 100 : 1e-8,
            im: 0,
          })
          break
        }
        case ComponentType.Ammeter:
        case ComponentType.Wattmeter: {
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), { re: 1000, im: 0 })
          break
        }
        case ComponentType.Voltmeter:
        case ComponentType.Dmm: {
          stampY(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), { re: 1e-9, im: 0 })
          break
        }
        default:
          break
      }
    }

    for (const { comp, branchIdx, amp } of vSources) {
      const nPos = getTermNode(comp.id, 't1')
      const nNeg = getTermNode(comp.id, 't2')
      if (nPos >= 0) {
        A[nPos][branchIdx].re += 1
        A[branchIdx][nPos].re += 1
      }
      if (nNeg >= 0) {
        A[nNeg][branchIdx].re -= 1
        A[branchIdx][nNeg].re -= 1
      }
      z[branchIdx].re += amp
    }

    for (const { comp, branchIdx } of opamps) {
      const nPlus = getTermNode(comp.id, 't1')
      const nMinus = getTermNode(comp.id, 't2')
      const nOut = getTermNode(comp.id, 't3')
      const aol = parseEngineeringValue(comp.properties.gain) ?? 1e5
      stampY(nPlus, nMinus, { re: 1e-8, im: 0 })
      if (nOut >= 0) {
        A[nOut][branchIdx].re += 1
        A[branchIdx][nOut].re += 1
      }
      if (nPlus >= 0) A[branchIdx][nPlus].re -= aol
      if (nMinus >= 0) A[branchIdx][nMinus].re += aol
    }

    const sol = solveComplexLinearSystem(A, z)
    const nodeMagnitudes: Record<NodeId, number> = { GND: 0 }
    const nodeDb: Record<NodeId, number> = { GND: -120 }
    const nodePhasesDeg: Record<NodeId, number> = { GND: 0 }

    nonGroundNodes.forEach((id, idx) => {
      const mag = cAbs(sol[idx])
      nodeMagnitudes[id] = mag
      nodeDb[id] = 20 * Math.log10(Math.max(1e-6, mag / Math.max(1e-9, refVin)))
      nodePhasesDeg[id] = cDeg(sol[idx])
    })

    acSweepData.push({
      frequency: freq,
      nodeMagnitudes,
      nodeDb,
      nodePhasesDeg,
    })
  }

  // Populate summary nodeVoltages using mid-band / last sample magnitudes
  const midSample = acSweepData[Math.floor(acSweepData.length / 2)] || acSweepData[0]
  return {
    mode: 'ac',
    nodes: graph.nodes,
    nodeVoltages: midSample ? { ...midSample.nodeMagnitudes } : { GND: 0 },
    terminalNodeMap: graph.terminalNodeMap,
    branchCurrents: {},
    branchVoltages: {},
    componentPower: {},
    acSweepData,
    instrumentReadings: {},
    warnings: [],
    logs: [
      `AC Frequency Sweep solved across ${acSweepData.length} log points (${startFreq} Hz → ${stopFreq} Hz).`,
    ],
    timestamp: Date.now(),
  }
}
