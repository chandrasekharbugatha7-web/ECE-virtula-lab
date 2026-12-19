import { getComponentSpec } from '../data/componentLibrary'
import {
  AnalysisMode,
  ComponentInstance,
  ComponentType,
  NodeId,
  SimulationResult,
  SimulationSettings,
  TransientSample,
  Wire,
  WireJunction,
} from '../types/circuit'
import { formatCurrent, formatFrequency, formatPower, formatVoltage, parseEngineeringValue } from '../utils/units'
import { buildNodeGraph } from './nodeGraph'

interface LinearSystemError {
  message: string
}

/**
 * Solve A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | LinearSystemError {
  const n = b.length
  if (n === 0) return []
  const M = A.map((row, i) => [...row, b[i]])

  for (let col = 0; col < n; col++) {
    let pivotRow = col
    let maxVal = Math.abs(M[col][col])
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col])
      if (val > maxVal) {
        maxVal = val
        pivotRow = r
      }
    }

    if (maxVal < 1e-12) {
      return {
        message:
          'Singular circuit matrix detected. Check for short-circuited voltage sources, voltage source loops, or disconnected nodes.',
      }
    }

    if (pivotRow !== col) {
      const tmp = M[col]
      M[col] = M[pivotRow]
      M[pivotRow] = tmp
    }

    const pivot = M[col][col]
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot
      if (factor === 0) continue
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c]
      }
    }
  }

  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n]
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c]
    }
    x[r] = sum / M[r][r]
  }
  return x
}

function getSourceVoltageAtTime(comp: ComponentInstance, t: number, mode: AnalysisMode): number {
  const props = comp.properties
  switch (comp.type) {
    case ComponentType.DcVoltageSource:
    case ComponentType.Battery:
      return parseEngineeringValue(props.voltage) ?? 5
    case ComponentType.AcVoltageSource: {
      const amp = parseEngineeringValue(props.amplitude) ?? 10
      const freq = parseEngineeringValue(props.frequency) ?? 50
      const phase = ((Number(props.phase) || 0) * Math.PI) / 180
      if (mode === 'dc') return amp * Math.sin(phase)
      return amp * Math.sin(2 * Math.PI * freq * t + phase)
    }
    case ComponentType.SineSource: {
      const amp = parseEngineeringValue(props.amplitude) ?? 5
      const freq = parseEngineeringValue(props.frequency) ?? 1000
      const offset = parseEngineeringValue(props.offset) ?? 0
      if (mode === 'dc') return offset
      return offset + amp * Math.sin(2 * Math.PI * freq * t)
    }
    case ComponentType.SquareSource:
    case ComponentType.PulseSource: {
      const amp = parseEngineeringValue(props.amplitude) ?? 5
      const freq = parseEngineeringValue(props.frequency) ?? 1000
      const duty = Math.min(99, Math.max(1, Number(props.dutyCycle) || 50)) / 100
      if (mode === 'dc') return amp
      const period = 1 / Math.max(1e-6, freq)
      const phase = (t % period) / period
      return phase < duty ? amp : 0
    }
    case ComponentType.TriangleSource: {
      const amp = parseEngineeringValue(props.amplitude) ?? 5
      const freq = parseEngineeringValue(props.frequency) ?? 1000
      if (mode === 'dc') return 0
      const period = 1 / Math.max(1e-6, freq)
      const phase = (t % period) / period
      if (phase < 0.25) return 4 * amp * phase
      if (phase < 0.75) return amp * (2 - 4 * phase)
      return amp * (4 * phase - 4)
    }
    case ComponentType.FunctionGenerator: {
      const amp = parseEngineeringValue(props.amplitude) ?? 5
      const freq = parseEngineeringValue(props.frequency) ?? 1000
      const offset = parseEngineeringValue(props.offset) ?? 0
      const wf = String(props.waveform || 'sine')
      if (mode === 'dc') return offset
      const period = 1 / Math.max(1e-6, freq)
      const phase = (t % period) / period
      if (wf === 'square') return offset + (phase < 0.5 ? amp : -amp)
      if (wf === 'triangle') {
        const tri = phase < 0.25 ? 4 * phase : phase < 0.75 ? 2 - 4 * phase : 4 * phase - 4
        return offset + amp * tri
      }
      return offset + amp * Math.sin(2 * Math.PI * freq * t)
    }
    case ComponentType.ClockSource: {
      const freq = parseEngineeringValue(props.frequency) ?? 1
      if (mode === 'dc') return Number(props.state) === 1 ? 5 : 0
      const period = 1 / Math.max(1e-6, freq)
      return (t % period) / period < 0.5 ? 5 : 0
    }
    case ComponentType.LogicInput:
      return String(props.state) === '1' ? 5 : 0
    case ComponentType.SolarCell:
      return parseEngineeringValue(props.voc) ?? 0.6
    default:
      return 0
  }
}

function validateComponents(components: ComponentInstance[]): string | null {
  for (const comp of components) {
    const p = comp.properties
    switch (comp.type) {
      case ComponentType.Resistor:
      case ComponentType.VariableResistor:
      case ComponentType.Potentiometer: {
        const r = parseEngineeringValue(p.resistance)
        if (r === null || r <= 0) {
          return `Invalid resistance on ${comp.label}: must be a positive number (e.g. "1 k").`
        }
        break
      }
      case ComponentType.Capacitor:
      case ComponentType.VariableCapacitor:
      case ComponentType.PolarizedCapacitor: {
        const c = parseEngineeringValue(p.capacitance)
        if (c === null || c <= 0) {
          return `Invalid capacitance on ${comp.label}: must be a positive number (e.g. "100 µ").`
        }
        break
      }
      case ComponentType.Inductor: {
        const l = parseEngineeringValue(p.inductance)
        if (l === null || l <= 0) {
          return `Invalid inductance on ${comp.label}: must be a positive number (e.g. "10 m").`
        }
        break
      }
      case ComponentType.DcVoltageSource:
      case ComponentType.Battery: {
        const v = parseEngineeringValue(p.voltage)
        if (v === null) {
          return `Invalid voltage on ${comp.label}.`
        }
        break
      }
      case ComponentType.CurrentSource: {
        const i = parseEngineeringValue(p.current)
        if (i === null) {
          return `Invalid current on ${comp.label}.`
        }
        break
      }
      default:
        break
    }
  }
  return null
}

function isVoltageSourceType(type: ComponentType): boolean {
  return (
    type === ComponentType.DcVoltageSource ||
    type === ComponentType.AcVoltageSource ||
    type === ComponentType.Battery ||
    type === ComponentType.PulseSource ||
    type === ComponentType.SineSource ||
    type === ComponentType.SquareSource ||
    type === ComponentType.TriangleSource ||
    type === ComponentType.FunctionGenerator ||
    type === ComponentType.SolarCell
  )
}

function isSingleEndedSourceType(type: ComponentType): boolean {
  return type === ComponentType.ClockSource || type === ComponentType.LogicInput
}

/**
 * Evaluates diode I(Vd) and dI/dVd using a smooth Shockley-style model calibrated so
 * I(Vf) ≈ 10 mA and reverse breakdown conducts smoothly at -Vz for Zener diodes.
 */
function evalDiode(
  vd: number,
  vf: number,
  ron: number,
  vz: number | null
): { current: number; conductance: number } {
  const nVt = 0.032 // ~32 mV thermal slope
  const iRef = 0.01 // 10 mA calibration point at Vd = Vf
  const gmin = 1e-9

  // Forward exponential with series resistance approximation via soft clamp
  const vClamped = Math.min(vd, vf + 0.6)
  const expArg = (vClamped - vf) / nVt
  let iFwd = 0
  let gFwd = 0
  if (expArg > -30) {
    const e = Math.exp(Math.min(expArg, 25))
    iFwd = iRef * e
    gFwd = (iRef / nVt) * e
    if (vd > vf + 0.6) {
      const extra = vd - (vf + 0.6)
      iFwd += extra / Math.max(0.1, ron)
      gFwd += 1 / Math.max(0.1, ron)
    }
  }

  let iRev = 0
  let gRev = 0
  if (vz !== null && vz > 0) {
    const vRev = -vd - vz
    const revArg = vRev / nVt
    if (revArg > -30) {
      const eRev = Math.exp(Math.min(revArg, 25))
      iRev = -iRef * eRev
      gRev = (iRef / nVt) * eRev
      if (vRev > 0.6) {
        const extra = vRev - 0.6
        iRev -= extra / 1.0
        gRev += 1.0
      }
    }
  }

  return {
    current: iFwd + iRev + vd * gmin,
    conductance: gFwd + gRev + gmin,
  }
}

interface DynamicHistory {
  capVoltages: Map<string, number>
  indCurrents: Map<string, number>
  timer555OutputHigh: Map<string, boolean>
}

interface SolvePointOutput {
  nodeVoltages: Record<NodeId, number>
  branchCurrents: Record<string, number>
  branchVoltages: Record<string, number>
  componentPower: Record<string, number>
  sourceCurrents: Map<string, number>
  inductorCurrents: Map<string, number>
  capVoltages: Map<string, number>
  warnings: string[]
}

/**
 * Solves a single operating point (either DC or one Backward-Euler transient step).
 */
function solveOperatingPoint(
  components: ComponentInstance[],
  terminalNodeMap: Record<string, NodeId>,
  nonGroundNodes: NodeId[],
  disconnectedNodes: Set<NodeId>,
  mode: AnalysisMode,
  time: number,
  dt: number,
  history: DynamicHistory,
  prevNodeVoltages?: Record<NodeId, number>
): SolvePointOutput {
  const nodeIndex = new Map<NodeId, number>()
  nonGroundNodes.forEach((id, idx) => nodeIndex.set(id, idx))
  const N = nonGroundNodes.length

  const getTermNode = (compId: string, termId: string): number => {
    const nId = terminalNodeMap[`${compId}:${termId}`]
    if (!nId || nId === 'GND') return -1
    return nodeIndex.get(nId) ?? -1
  }

  // Assign MNA extra current branch unknowns
  const vSources: { comp: ComponentInstance; branchIdx: number }[] = []
  const inductors: { comp: ComponentInstance; branchIdx: number }[] = []
  const regulators: { comp: ComponentInstance; branchIdx: number }[] = []
  const opamps: { comp: ComponentInstance; branchIdx: number }[] = []

  let branchCount = 0
  for (const comp of components) {
    if (isVoltageSourceType(comp.type) || isSingleEndedSourceType(comp.type)) {
      vSources.push({ comp, branchIdx: N + branchCount++ })
    } else if (comp.type === ComponentType.Inductor && mode === 'transient') {
      inductors.push({ comp, branchIdx: N + branchCount++ })
    } else if (
      comp.type === ComponentType.VoltageRegulator7805 ||
      comp.type === ComponentType.VoltageRegulator7812 ||
      comp.type === ComponentType.VoltageRegulator7912 ||
      comp.type === ComponentType.LM317
    ) {
      regulators.push({ comp, branchIdx: N + branchCount++ })
    } else if (
      comp.type === ComponentType.OperationalAmplifier ||
      comp.type === ComponentType.Comparator
    ) {
      opamps.push({ comp, branchIdx: N + branchCount++ })
    }
  }

  const size = N + branchCount
  const hasExponential = components.some(
    c =>
      c.type === ComponentType.PNJunctionDiode ||
      c.type === ComponentType.ZenerDiode ||
      c.type === ComponentType.SchottkyDiode ||
      c.type === ComponentType.LED ||
      c.type === ComponentType.Photodiode ||
      c.type === ComponentType.NPNTransistor ||
      c.type === ComponentType.PNPTransistor ||
      c.type === ComponentType.NMOS ||
      c.type === ComponentType.PMOS ||
      c.type === ComponentType.JFET
  )
  const hasNonlinear =
    hasExponential ||
    components.some(
      c =>
        c.type === ComponentType.OperationalAmplifier ||
        c.type === ComponentType.Comparator ||
        c.type === ComponentType.VoltageRegulator7805 ||
        c.type === ComponentType.VoltageRegulator7812 ||
        c.type === ComponentType.VoltageRegulator7912 ||
        c.type === ComponentType.LM317
    )

  let x = new Array<number>(size).fill(0)
  if (prevNodeVoltages) {
    nonGroundNodes.forEach((id, idx) => {
      x[idx] = prevNodeVoltages[id] ?? 0
    })
  }

  const maxNewton = hasNonlinear ? 40 : 1
  const warnings: string[] = []

  for (let iter = 0; iter < maxNewton; iter++) {
    const A = Array.from({ length: size }, () => new Array<number>(size).fill(0))
    const z = new Array<number>(size).fill(0)

    const stampG = (n1: number, n2: number, g: number) => {
      if (n1 >= 0) A[n1][n1] += g
      if (n2 >= 0) A[n2][n2] += g
      if (n1 >= 0 && n2 >= 0) {
        A[n1][n2] -= g
        A[n2][n1] -= g
      }
    }

    const stampI = (fromNode: number, toNode: number, current: number) => {
      // Current leaves fromNode and enters toNode
      if (fromNode >= 0) z[fromNode] -= current
      if (toNode >= 0) z[toNode] += current
    }

    const getV = (nodeIdx: number) => (nodeIdx >= 0 ? x[nodeIdx] : 0)

    // Tiny Gmin from every node to ground to prevent singular matrices on isolated capacitive islands
    for (let i = 0; i < N; i++) {
      A[i][i] += 1e-11
    }

    // Stamp linear elements
    for (const comp of components) {
      const p = comp.properties
      switch (comp.type) {
        case ComponentType.Resistor:
        case ComponentType.VariableResistor: {
          const r = parseEngineeringValue(p.resistance) ?? 1000
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / r)
          break
        }
        case ComponentType.Potentiometer: {
          const rTotal = parseEngineeringValue(p.resistance) ?? 10000
          const w = Math.min(99, Math.max(1, Number(p.wiperPosition) || 50)) / 100
          const r1 = rTotal * w
          const r2 = rTotal * (1 - w)
          const n1 = getTermNode(comp.id, 't1')
          const n2 = getTermNode(comp.id, 't2')
          const nw = getTermNode(comp.id, 't3')
          stampG(n1, nw, 1 / r1)
          stampG(nw, n2, 1 / r2)
          break
        }
        case ComponentType.Switch:
        case ComponentType.PushButton: {
          const closed = String(p.state) === 'closed'
          const r = closed ? 0.01 : 1e8
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / r)
          break
        }
        case ComponentType.Fuse: {
          const blown = Boolean(p.blown)
          const r = blown ? 1e9 : Math.max(0.01, parseEngineeringValue(p.resistance) ?? 0.05)
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / r)
          break
        }
        case ComponentType.Crystal: {
          const esr = Math.max(1, parseEngineeringValue(p.esr) ?? 50)
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / esr)
          break
        }
        case ComponentType.Capacitor:
        case ComponentType.VariableCapacitor:
        case ComponentType.PolarizedCapacitor: {
          const n1 = getTermNode(comp.id, 't1')
          const n2 = getTermNode(comp.id, 't2')
          if (mode === 'transient' && dt > 0) {
            const c = parseEngineeringValue(p.capacitance) ?? 1e-4
            const geq = c / dt
            const vPrev =
              history.capVoltages.get(comp.id) ??
              (parseEngineeringValue(p.initialVoltage) ?? 0)
            stampG(n1, n2, geq)
            // Companion current source Ieq = geq * vPrev flowing from n2 to n1 (so enters n1)
            stampI(n2, n1, geq * vPrev)
          } else {
            // DC steady state: capacitor is open circuit (1 GΩ leakage for matrix stability)
            stampG(n1, n2, 1e-9)
          }
          break
        }
        case ComponentType.Inductor: {
          if (mode === 'dc') {
            const dcr = Math.max(0.01, parseEngineeringValue(p.seriesResistance) ?? 0.1)
            stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / dcr)
          }
          break
        }
        case ComponentType.Transformer: {
          const rp = Math.max(0.1, parseEngineeringValue(p.primaryResistance) ?? 10)
          const rs = Math.max(0.1, parseEngineeringValue(p.secondaryResistance) ?? 10)
          const ratio = Number(p.turnsRatio) || 0.5
          const p1 = getTermNode(comp.id, 't1')
          const p2 = getTermNode(comp.id, 't2')
          const s1 = getTermNode(comp.id, 't3')
          const s2 = getTermNode(comp.id, 't4')
          stampG(p1, p2, 1 / rp)
          stampG(s1, s2, 1 / rs)
          // Coupled secondary voltage source proportional to primary voltage
          const vp = getV(p1) - getV(p2)
          stampI(s2, s1, (vp * ratio) / rs)
          break
        }
        case ComponentType.CurrentSource: {
          const iVal = parseEngineeringValue(p.current) ?? 0.01
          // Current flows out of + (t1) and returns into - (t2)
          stampI(getTermNode(comp.id, 't2'), getTermNode(comp.id, 't1'), iVal)
          break
        }
        case ComponentType.Voltmeter:
        case ComponentType.Dmm: {
          const isAmp = comp.type === ComponentType.Dmm && String(p.mode).includes('Current')
          const r = isAmp ? 0.001 : 1e9
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / r)
          break
        }
        case ComponentType.Ammeter:
        case ComponentType.Wattmeter: {
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1 / 0.001)
          break
        }
        case ComponentType.Oscilloscope: {
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't3'), 1e-7)
          stampG(getTermNode(comp.id, 't2'), getTermNode(comp.id, 't3'), 1e-7)
          break
        }
        case ComponentType.FrequencyCounter: {
          stampG(getTermNode(comp.id, 't1'), getTermNode(comp.id, 't2'), 1e-7)
          break
        }
        case ComponentType.LogicOutput: {
          stampG(getTermNode(comp.id, 't1'), -1, 1e-6)
          break
        }
        case ComponentType.Timer555: {
          // Behavioral 555 timer: VCC/GND resistor divider + threshold/trigger flip-flop + OUT & DISCHARGE
          const vcc = parseEngineeringValue(p.vcc) ?? 5
          const nGnd = getTermNode(comp.id, 't1')
          const nTrig = getTermNode(comp.id, 't2')
          const nThrs = getTermNode(comp.id, 't3')
          const nRst = getTermNode(comp.id, 't4')
          const nVcc = getTermNode(comp.id, 't5')
          const nDis = getTermNode(comp.id, 't6')
          const nOut = getTermNode(comp.id, 't7')
          const nCtrl = getTermNode(comp.id, 't8')
          const getPrevOrCurrV = (nIdx: number) => {
            if (nIdx < 0) return 0
            if (prevNodeVoltages) {
              const id = nonGroundNodes[nIdx]
              if (id && prevNodeVoltages[id] !== undefined) return prevNodeVoltages[id]
            }
            return getV(nIdx)
          }
          const vSupply = Math.max(1, getPrevOrCurrV(nVcc) - getPrevOrCurrV(nGnd) || vcc)
          const vTrig = getPrevOrCurrV(nTrig) - getPrevOrCurrV(nGnd)
          const vThrs = getPrevOrCurrV(nThrs) - getPrevOrCurrV(nGnd)
          const vRst = nRst >= 0 ? getPrevOrCurrV(nRst) - getPrevOrCurrV(nGnd) : vSupply
          let outHigh = history.timer555OutputHigh.get(comp.id) ?? true
          if (iter === 0) {
            if (vRst < 0.7) outHigh = false
            else if (vTrig < vSupply / 3) outHigh = true
            else if (vThrs > (2 * vSupply) / 3) outHigh = false
            history.timer555OutputHigh.set(comp.id, outHigh)
          }
          // Output driver (10 Ω impedance)
          const rOut = 10
          stampG(nOut, nGnd, 1 / rOut)
          if (outHigh) {
            stampI(nGnd, nOut, (vSupply - 0.5) / rOut)
          }
          // Discharge transistor to GND when output is LOW
          const rDis = outHigh ? 1e7 : 5
          stampG(nDis, nGnd, 1 / rDis)
          // Internal 3x5k divider at CTRL
          stampG(nVcc, nCtrl, 1 / 5000)
          stampG(nCtrl, nGnd, 1 / 10000)
          break
        }
        // Nonlinear diodes
        case ComponentType.PNJunctionDiode:
        case ComponentType.SchottkyDiode:
        case ComponentType.LED:
        case ComponentType.ZenerDiode:
        case ComponentType.Photodiode: {
          const na = getTermNode(comp.id, 't1')
          const nk = getTermNode(comp.id, 't2')
          const vd = getV(na) - getV(nk)
          const vf =
            parseEngineeringValue(p.forwardVoltage) ??
            (comp.type === ComponentType.LED
              ? 2.0
              : comp.type === ComponentType.SchottkyDiode
              ? 0.35
              : 0.7)
          const ron = Math.max(0.1, parseEngineeringValue(p.onResistance) ?? 1)
          const vz =
            comp.type === ComponentType.ZenerDiode
              ? parseEngineeringValue(p.zenerVoltage) ?? 5.1
              : null
          const { current, conductance } = evalDiode(vd, vf, ron, vz)
          const iEq = current - conductance * vd
          stampG(na, nk, conductance)
          stampI(na, nk, iEq)
          if (comp.type === ComponentType.Photodiode) {
            const iph = parseEngineeringValue(p.photocurrent) ?? 1e-4
            stampI(na, nk, iph)
          }
          break
        }
        case ComponentType.NPNTransistor: {
          const nc = getTermNode(comp.id, 't1')
          const nb = getTermNode(comp.id, 't2')
          const ne = getTermNode(comp.id, 't3')
          const beta = Math.max(10, Number(p.beta) || 100)
          const vbeOn = parseEngineeringValue(p.vbeOn) ?? 0.7
          const vbe = getV(nb) - getV(ne)
          const vce = getV(nc) - getV(ne)
          const { current: ib, conductance: gbe } = evalDiode(vbe, vbeOn, 5, null)
          stampG(nb, ne, gbe)
          stampI(nb, ne, ib - gbe * vbe)

          // Collector current Ic = beta * Ib * tanh(vce / 0.25)
          const satFactor = Math.tanh(vce / 0.25)
          const dSatDvce = (1 - satFactor * satFactor) / 0.25
          const ic = beta * ib * satFactor + 1e-7 * vce
          const gm = beta * gbe * satFactor
          const gce = Math.max(1e-7, beta * ib * dSatDvce + 1e-7)
          const icEq = ic - gm * vbe - gce * vce
          // KCL at C and E: +Ic enters C, leaves E
          if (nc >= 0) {
            A[nc][nc] += gce
            if (ne >= 0) A[nc][ne] -= gce
            if (nb >= 0) A[nc][nb] += gm
            if (ne >= 0) A[nc][ne] -= gm
            z[nc] -= icEq
          }
          if (ne >= 0) {
            A[ne][ne] += gce
            if (nc >= 0) A[ne][nc] -= gce
            if (nb >= 0) A[ne][nb] -= gm
            if (ne >= 0) A[ne][ne] += gm
            z[ne] += icEq
          }
          break
        }
        case ComponentType.PNPTransistor: {
          const nc = getTermNode(comp.id, 't1')
          const nb = getTermNode(comp.id, 't2')
          const ne = getTermNode(comp.id, 't3')
          const beta = Math.max(10, Number(p.beta) || 100)
          const vebOn = parseEngineeringValue(p.vebOn) ?? 0.7
          const veb = getV(ne) - getV(nb)
          const vec = getV(ne) - getV(nc)
          const { current: ib, conductance: geb } = evalDiode(veb, vebOn, 5, null)
          stampG(ne, nb, geb)
          stampI(ne, nb, ib - geb * veb)

          const satFactor = Math.tanh(vec / 0.25)
          const ic = beta * ib * satFactor + 1e-7 * vec
          const gm = beta * geb * satFactor
          const gec = Math.max(1e-7, beta * ib * ((1 - satFactor * satFactor) / 0.25) + 1e-7)
          const icEq = ic - gm * veb - gec * vec
          // Current leaves C, enters E
          if (ne >= 0) {
            A[ne][ne] += gec + gm
            if (nc >= 0) A[ne][nc] -= gec
            if (nb >= 0) A[ne][nb] -= gm
            z[ne] -= icEq
          }
          if (nc >= 0) {
            A[nc][nc] += gec
            if (ne >= 0) A[nc][ne] -= gec + gm
            if (nb >= 0) A[nc][nb] += gm
            z[nc] += icEq
          }
          break
        }
        case ComponentType.NMOS:
        case ComponentType.PMOS:
        case ComponentType.JFET: {
          const nd = getTermNode(comp.id, 't1')
          const ng = getTermNode(comp.id, 't2')
          const ns = getTermNode(comp.id, 't3')
          stampG(ng, ns, 1e-9) // Insulated gate
          const vgs = getV(ng) - getV(ns)
          const vds = getV(nd) - getV(ns)
          let id = 0
          let gds = 1e-7
          if (comp.type === ComponentType.NMOS) {
            const vth = parseEngineeringValue(p.vth) ?? 2.0
            const k = parseEngineeringValue(p.k) ?? 0.1
            if (vgs > vth) {
              const vov = vgs - vth
              if (vds >= vov) {
                id = 0.5 * k * vov * vov
                gds = 1e-4
              } else {
                id = k * (vov * vds - 0.5 * vds * vds)
                gds = Math.max(1e-5, k * (vov - vds))
              }
            }
          } else if (comp.type === ComponentType.PMOS) {
            const vth = Math.abs(parseEngineeringValue(p.vth) ?? 2.0)
            const k = parseEngineeringValue(p.k) ?? 0.1
            const vsg = -vgs
            const vsd = -vds
            if (vsg > vth) {
              const vov = vsg - vth
              id = -0.5 * k * vov * vov * Math.tanh(vsd / 0.5)
              gds = 1e-3
            }
          } else {
            const idss = parseEngineeringValue(p.idss) ?? 0.003
            const vp = parseEngineeringValue(p.vp) ?? -3
            if (vgs > vp) {
              const ratio = Math.max(0, 1 - vgs / vp)
              id = idss * ratio * ratio * Math.tanh(vds / 0.5)
              gds = 1e-4
            }
          }
          stampG(nd, ns, gds)
          stampI(nd, ns, id - gds * vds)
          break
        }
        case ComponentType.SCR:
        case ComponentType.TRIAC: {
          const n1 = getTermNode(comp.id, 't1')
          const n2 = getTermNode(comp.id, 't2')
          const ng = getTermNode(comp.id, 't3')
          const vgt = parseEngineeringValue(p.triggerVoltage) ?? 0.8
          const gateV = Math.abs(getV(ng) - getV(n2))
          const conducting = gateV >= vgt && (comp.type === ComponentType.TRIAC || getV(n1) > getV(n2))
          stampG(n1, n2, conducting ? 1 / 1.0 : 1e-7)
          stampG(ng, n2, 1 / 1000)
          break
        }
        default:
          break
      }
    }

    // Stamp voltage sources
    for (const { comp, branchIdx } of vSources) {
      const nPos = getTermNode(comp.id, 't1')
      const nNeg = isSingleEndedSourceType(comp.type) ? -1 : getTermNode(comp.id, 't2')
      const vVal = getSourceVoltageAtTime(comp, time, mode)
      if (nPos >= 0) {
        A[nPos][branchIdx] += 1
        A[branchIdx][nPos] += 1
      }
      if (nNeg >= 0) {
        A[nNeg][branchIdx] -= 1
        A[branchIdx][nNeg] -= 1
      }
      if (comp.type === ComponentType.Battery) {
        const rInt = parseEngineeringValue(comp.properties.internalResistance) ?? 0
        if (rInt > 0) A[branchIdx][branchIdx] -= rInt
      }
      z[branchIdx] += vVal
    }

    // Stamp inductors in transient mode
    for (const { comp, branchIdx } of inductors) {
      const n1 = getTermNode(comp.id, 't1')
      const n2 = getTermNode(comp.id, 't2')
      const lVal = parseEngineeringValue(comp.properties.inductance) ?? 0.01
      const dcr = Math.max(0.01, parseEngineeringValue(comp.properties.seriesResistance) ?? 0.1)
      const rEq = lVal / Math.max(1e-9, dt) + dcr
      const iPrev = history.indCurrents.get(comp.id) ?? 0
      if (n1 >= 0) {
        A[n1][branchIdx] += 1
        A[branchIdx][n1] += 1
      }
      if (n2 >= 0) {
        A[n2][branchIdx] -= 1
        A[branchIdx][n2] -= 1
      }
      A[branchIdx][branchIdx] -= rEq
      z[branchIdx] -= (lVal / Math.max(1e-9, dt)) * iPrev
    }

    // Stamp voltage regulators
    for (const { comp, branchIdx } of regulators) {
      const nIn = getTermNode(comp.id, 't1')
      const nRef = getTermNode(comp.id, 't2')
      const nOut = getTermNode(comp.id, 't3')
      const dropout = parseEngineeringValue(comp.properties.dropout) ?? 2
      const vIn = getV(nIn)
      let targetOut = 5
      if (comp.type === ComponentType.VoltageRegulator7812) targetOut = 12
      else if (comp.type === ComponentType.VoltageRegulator7912) targetOut = -12
      else if (comp.type === ComponentType.VoltageRegulator7805) {
        targetOut = parseEngineeringValue(comp.properties.vout) ?? 5
      } else if (comp.type === ComponentType.LM317) {
        const vref = parseEngineeringValue(comp.properties.vref) ?? 1.25
        targetOut = getV(nRef) + vref
      }
      if (targetOut >= 0 && vIn < targetOut + dropout && iter > 0) {
        targetOut = Math.max(0, vIn - dropout)
      }
      if (nOut >= 0) {
        A[nOut][branchIdx] += 1
        A[branchIdx][nOut] += 1
      }
      if (comp.type !== ComponentType.LM317 && nRef >= 0) {
        A[nRef][branchIdx] -= 1
        A[branchIdx][nRef] -= 1
      }
      z[branchIdx] += targetOut
      stampG(nIn, nRef, 1 / 1000) // quiescent bias draw
    }

    // Stamp Op-Amps & Comparators
    for (const { comp, branchIdx } of opamps) {
      const nPlus = getTermNode(comp.id, 't1')
      const nMinus = getTermNode(comp.id, 't2')
      const nOut = getTermNode(comp.id, 't3')
      stampG(nPlus, nMinus, 1e-8) // high input impedance (100 MΩ)

      if (comp.type === ComponentType.OperationalAmplifier) {
        const aol = parseEngineeringValue(comp.properties.gain) ?? 1e5
        const vccId = terminalNodeMap[`${comp.id}:t4`]
        const veeId = terminalNodeMap[`${comp.id}:t5`]
        const nVcc = vccId && !disconnectedNodes.has(vccId) ? getTermNode(comp.id, 't4') : -1
        const nVee = veeId && !disconnectedNodes.has(veeId) ? getTermNode(comp.id, 't5') : -1
        const vMax = nVcc >= 0 ? getV(nVcc) : parseEngineeringValue(comp.properties.vcc) ?? 15
        const vMin = nVee >= 0 ? getV(nVee) : parseEngineeringValue(comp.properties.vee) ?? -15
        const vCurrOut = getV(nOut)

        if (nOut >= 0) {
          A[nOut][branchIdx] += 1
          A[branchIdx][nOut] += 1
        }
        if (iter > 0 && vCurrOut > vMax) {
          z[branchIdx] += vMax
        } else if (iter > 0 && vCurrOut < vMin) {
          z[branchIdx] += vMin
        } else {
          // Vout - Aol*(V+ - V-) = 0
          if (nPlus >= 0) A[branchIdx][nPlus] -= aol
          if (nMinus >= 0) A[branchIdx][nMinus] += aol
        }
      } else {
        const vHigh = parseEngineeringValue(comp.properties.vHigh) ?? 5
        const vLow = parseEngineeringValue(comp.properties.vLow) ?? 0
        const vOut = getV(nPlus) >= getV(nMinus) ? vHigh : vLow
        if (nOut >= 0) {
          A[nOut][branchIdx] += 1
          A[branchIdx][nOut] += 1
        }
        z[branchIdx] += vOut
      }
    }

    const sol = solveLinearSystem(A, z)
    if (!Array.isArray(sol)) {
      throw new Error(sol.message)
    }

    // Damped Newton update for stability with exponentials
    let maxDelta = 0
    for (let i = 0; i < size; i++) {
      let delta = sol[i] - x[i]
      if (hasExponential && i < N && Math.abs(delta) > 0.5) {
        delta = 0.5 * Math.sign(delta)
      }
      x[i] += delta
      if (Math.abs(delta) > maxDelta) maxDelta = Math.abs(delta)
    }

    if (maxDelta < 1e-6) {
      break
    }
    if (iter === maxNewton - 1 && hasNonlinear && maxDelta > 1e-2) {
      warnings.push('Nonlinear Newton-Raphson solver reached iteration limit; results approximate.')
    }
  }

  // Extract voltages, currents, power
  const nodeVoltages: Record<NodeId, number> = { GND: 0 }
  nonGroundNodes.forEach((id, idx) => {
    nodeVoltages[id] = Math.abs(x[idx]) < 1e-12 ? 0 : x[idx]
  })

  const getNodeV = (compId: string, termId: string): number => {
    const nId = terminalNodeMap[`${compId}:${termId}`]
    return nId ? nodeVoltages[nId] ?? 0 : 0
  }

  const branchCurrents: Record<string, number> = {}
  const branchVoltages: Record<string, number> = {}
  const componentPower: Record<string, number> = {}
  const sourceCurrents = new Map<string, number>()
  const inductorCurrents = new Map<string, number>()
  const capVoltages = new Map<string, number>()

  for (const { comp, branchIdx } of vSources) {
    const v1 = getNodeV(comp.id, 't1')
    const v2 = isSingleEndedSourceType(comp.type) ? 0 : getNodeV(comp.id, 't2')
    const vDrop = v1 - v2
    // Standard MNA branch current x[branchIdx] enters + terminal; delivered current is -x[branchIdx]
    const iDelivered = -x[branchIdx]
    branchVoltages[comp.id] = vDrop
    branchCurrents[comp.id] = iDelivered
    componentPower[comp.id] = -vDrop * iDelivered // negative = supplying power
    sourceCurrents.set(comp.id, iDelivered)
  }

  for (const { comp, branchIdx } of inductors) {
    const vDrop = getNodeV(comp.id, 't1') - getNodeV(comp.id, 't2')
    const iL = x[branchIdx]
    branchVoltages[comp.id] = vDrop
    branchCurrents[comp.id] = iL
    componentPower[comp.id] = vDrop * iL
    inductorCurrents.set(comp.id, iL)
  }

  for (const { comp, branchIdx } of regulators) {
    const vOut = getNodeV(comp.id, 't3') - getNodeV(comp.id, 't2')
    const iOut = -x[branchIdx]
    branchVoltages[comp.id] = vOut
    branchCurrents[comp.id] = iOut
    componentPower[comp.id] = vOut * iOut
  }

  for (const { comp, branchIdx } of opamps) {
    const vOut = getNodeV(comp.id, 't3')
    const iOut = -x[branchIdx]
    branchVoltages[comp.id] = vOut
    branchCurrents[comp.id] = iOut
    componentPower[comp.id] = vOut * iOut
  }

  for (const comp of components) {
    if (
      isVoltageSourceType(comp.type) ||
      isSingleEndedSourceType(comp.type) ||
      (comp.type === ComponentType.Inductor && mode === 'transient') ||
      comp.type === ComponentType.OperationalAmplifier ||
      comp.type === ComponentType.Comparator ||
      comp.type === ComponentType.VoltageRegulator7805 ||
      comp.type === ComponentType.VoltageRegulator7812 ||
      comp.type === ComponentType.VoltageRegulator7912 ||
      comp.type === ComponentType.LM317 ||
      comp.type === ComponentType.Ground
    ) {
      continue
    }

    const v1 = getNodeV(comp.id, 't1')
    const v2 = getNodeV(comp.id, 't2')
    const vDrop = v1 - v2

    switch (comp.type) {
      case ComponentType.Resistor:
      case ComponentType.VariableResistor: {
        const r = parseEngineeringValue(comp.properties.resistance) ?? 1000
        const curr = vDrop / r
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = vDrop * curr
        break
      }
      case ComponentType.Potentiometer: {
        const rTotal = parseEngineeringValue(comp.properties.resistance) ?? 10000
        const w = Math.min(99, Math.max(1, Number(comp.properties.wiperPosition) || 50)) / 100
        const vw = getNodeV(comp.id, 't3')
        const i1 = (v1 - vw) / (rTotal * w)
        const i2 = (vw - v2) / (rTotal * (1 - w))
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = i1
        componentPower[comp.id] = (v1 - vw) * i1 + (vw - v2) * i2
        break
      }
      case ComponentType.Switch:
      case ComponentType.PushButton: {
        const closed = String(comp.properties.state) === 'closed'
        const r = closed ? 0.01 : 1e8
        const curr = vDrop / r
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = vDrop * curr
        break
      }
      case ComponentType.Fuse: {
        const r = comp.properties.blown ? 1e9 : Math.max(0.01, parseEngineeringValue(comp.properties.resistance) ?? 0.05)
        const curr = vDrop / r
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = vDrop * curr
        break
      }
      case ComponentType.Capacitor:
      case ComponentType.VariableCapacitor:
      case ComponentType.PolarizedCapacitor: {
        const c = parseEngineeringValue(comp.properties.capacitance) ?? 1e-4
        const vPrev = history.capVoltages.get(comp.id) ?? (parseEngineeringValue(comp.properties.initialVoltage) ?? 0)
        const curr = mode === 'transient' && dt > 0 ? (c / dt) * (vDrop - vPrev) : 0
        capVoltages.set(comp.id, vDrop)
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = vDrop * curr
        break
      }
      case ComponentType.Inductor: {
        const dcr = Math.max(0.01, parseEngineeringValue(comp.properties.seriesResistance) ?? 0.1)
        const curr = vDrop / dcr
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = vDrop * curr
        break
      }
      case ComponentType.CurrentSource: {
        const curr = parseEngineeringValue(comp.properties.current) ?? 0.01
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = -vDrop * curr
        break
      }
      case ComponentType.PNJunctionDiode:
      case ComponentType.SchottkyDiode:
      case ComponentType.LED:
      case ComponentType.ZenerDiode:
      case ComponentType.Photodiode: {
        const vf =
          parseEngineeringValue(comp.properties.forwardVoltage) ??
          (comp.type === ComponentType.LED
            ? 2.0
            : comp.type === ComponentType.SchottkyDiode
            ? 0.35
            : 0.7)
        const ron = Math.max(0.1, parseEngineeringValue(comp.properties.onResistance) ?? 1)
        const vz =
          comp.type === ComponentType.ZenerDiode
            ? parseEngineeringValue(comp.properties.zenerVoltage) ?? 5.1
            : null
        const { current } = evalDiode(vDrop, vf, ron, vz)
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = current
        componentPower[comp.id] = vDrop * current
        break
      }
      case ComponentType.NPNTransistor: {
        const vc = getNodeV(comp.id, 't1')
        const vb = getNodeV(comp.id, 't2')
        const ve = getNodeV(comp.id, 't3')
        const beta = Math.max(10, Number(comp.properties.beta) || 100)
        const vbeOn = parseEngineeringValue(comp.properties.vbeOn) ?? 0.7
        const { current: ib } = evalDiode(vb - ve, vbeOn, 5, null)
        const ic = beta * ib * Math.tanh((vc - ve) / 0.25)
        branchVoltages[comp.id] = vc - ve
        branchCurrents[comp.id] = ic
        componentPower[comp.id] = (vc - ve) * ic + (vb - ve) * ib
        break
      }
      case ComponentType.Voltmeter:
      case ComponentType.Dmm: {
        const isAmp = comp.type === ComponentType.Dmm && String(comp.properties.mode).includes('Current')
        const curr = vDrop / (isAmp ? 0.001 : 1e9)
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = 0
        break
      }
      case ComponentType.Ammeter:
      case ComponentType.Wattmeter: {
        const curr = vDrop / 0.001
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = curr
        componentPower[comp.id] = v1 * curr
        break
      }
      default: {
        branchVoltages[comp.id] = vDrop
        branchCurrents[comp.id] = 0
        componentPower[comp.id] = 0
        break
      }
    }
  }

  return {
    nodeVoltages,
    branchCurrents,
    branchVoltages,
    componentPower,
    sourceCurrents,
    inductorCurrents,
    capVoltages,
    warnings,
  }
}

/**
 * Checks if any non-ground node is completely floating (unconnected to ground via any component).
 */
function findFloatingNodes(
  components: ComponentInstance[],
  nodes: { id: NodeId; isGround: boolean }[],
  terminalNodeMap: Record<string, NodeId>
): NodeId[] {
  const adj = new Map<NodeId, Set<NodeId>>()
  for (const n of nodes) adj.set(n.id, new Set())

  for (const comp of components) {
    const spec = getComponentSpec(comp.type)
    if (!spec) continue
    const connectedNodes = new Set<NodeId>()
    for (const term of spec.terminals) {
      const nId = terminalNodeMap[`${comp.id}:${term.id}`]
      if (nId) connectedNodes.add(nId)
    }
    if (isSingleEndedSourceType(comp.type) || comp.type === ComponentType.LogicOutput || comp.type === ComponentType.Timer555) {
      connectedNodes.add('GND')
    }
    const list = Array.from(connectedNodes)
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        adj.get(list[i])?.add(list[j])
        adj.get(list[j])?.add(list[i])
      }
    }
  }

  // BFS from GND
  const visited = new Set<NodeId>(['GND'])
  const queue: NodeId[] = ['GND']
  while (queue.length > 0) {
    const curr = queue.shift()!
    for (const nxt of adj.get(curr) ?? []) {
      if (!visited.has(nxt)) {
        visited.add(nxt)
        queue.push(nxt)
      }
    }
  }

  return nodes.filter(n => !n.isGround && !visited.has(n.id)).map(n => n.id)
}

export function simulateCircuitMNA(
  components: ComponentInstance[],
  wires: Wire[],
  junctions: WireJunction[],
  settings: SimulationSettings
): SimulationResult {
  if (components.length === 0) {
    throw new Error('Circuit is empty. Place components on the canvas before simulating.')
  }

  const valErr = validateComponents(components)
  if (valErr) {
    throw new Error(valErr)
  }

  const graph = buildNodeGraph(components, wires, junctions)
  if (!graph.groundNodeId) {
    throw new Error('Missing Ground: add a Ground (GND) symbol and connect it to your circuit reference node.')
  }

  // Filter out truly unconnected isolated pins? No — if a component is placed and wired, check floating subcircuits
  const floating = findFloatingNodes(components, graph.nodes, graph.terminalNodeMap)
  if (floating.length > 0) {
    throw new Error(
      `Floating node(s) detected (${floating.join(', ')}): ensure all circuit loops connect back to Ground (GND).`
    )
  }

  const nonGroundNodes = graph.nodes.filter(n => !n.isGround).map(n => n.id)
  const disconnectedNodes = new Set(
    graph.nodes.filter(n => !n.isGround && n.endpoints.length <= 1).map(n => n.id)
  )
  const logs: string[] = []
  const mode = settings.mode === 'digital' ? 'dc' : settings.mode

  const history: DynamicHistory = {
    capVoltages: new Map(),
    indCurrents: new Map(),
    timer555OutputHigh: new Map(),
  }

  // Initialize capacitor initial voltages
  for (const c of components) {
    if (
      c.type === ComponentType.Capacitor ||
      c.type === ComponentType.VariableCapacitor ||
      c.type === ComponentType.PolarizedCapacitor
    ) {
      history.capVoltages.set(c.id, parseEngineeringValue(c.properties.initialVoltage) ?? 0)
    }
  }

  let finalPoint: SolvePointOutput
  const transientData: TransientSample[] = []

  if (mode === 'transient') {
    const duration = Math.max(1e-4, settings.duration || 0.05)
    const dt = Math.max(1e-6, settings.timeStep || duration / 200)
    const steps = Math.min(1000, Math.max(20, Math.round(duration / dt)))
    const actualDt = duration / steps

    let prevVoltages: Record<NodeId, number> | undefined
    finalPoint = solveOperatingPoint(
      components,
      graph.terminalNodeMap,
      nonGroundNodes,
      disconnectedNodes,
      'transient',
      0,
      actualDt,
      history
    )
    transientData.push({
      time: 0,
      nodeVoltages: { ...finalPoint.nodeVoltages },
      branchCurrents: { ...finalPoint.branchCurrents },
    })

    for (let s = 1; s <= steps; s++) {
      const t = s * actualDt
      const pt = solveOperatingPoint(
        components,
        graph.terminalNodeMap,
        nonGroundNodes,
        disconnectedNodes,
        'transient',
        t,
        actualDt,
        history,
        prevVoltages
      )
      prevVoltages = pt.nodeVoltages
      pt.capVoltages.forEach((v, id) => history.capVoltages.set(id, v))
      pt.inductorCurrents.forEach((i, id) => history.indCurrents.set(id, i))
      transientData.push({
        time: t,
        nodeVoltages: { ...pt.nodeVoltages },
        branchCurrents: { ...pt.branchCurrents },
      })
      finalPoint = pt
    }
    logs.push(`Transient analysis completed: ${steps} steps (Δt = ${actualDt.toExponential(2)} s, T = ${duration} s).`)
  } else {
    finalPoint = solveOperatingPoint(
      components,
      graph.terminalNodeMap,
      nonGroundNodes,
      disconnectedNodes,
      'dc',
      0,
      0,
      history
    )
    logs.push(`DC operating point solved across ${graph.nodes.length} electrical node(s).`)
  }

  // Compute equivalent resistance if a single independent DC voltage/battery source is present
  let equivalentResistance: number | undefined
  const activeVoltageSources = components.filter(
    c => c.type === ComponentType.DcVoltageSource || c.type === ComponentType.Battery
  )
  let totalSourcePower = 0
  for (const s of activeVoltageSources) {
    totalSourcePower += Math.abs(finalPoint.componentPower[s.id] ?? 0)
  }

  if (activeVoltageSources.length === 1) {
    const src = activeVoltageSources[0]
    const v = Math.abs(finalPoint.branchVoltages[src.id] ?? 0)
    const i = Math.abs(finalPoint.branchCurrents[src.id] ?? 0)
    if (i > 1e-12) {
      equivalentResistance = v / i
    }
  }

  // Compute readable instrument readings
  const instrumentReadings: Record<string, string> = {}
  for (const comp of components) {
    if (comp.type === ComponentType.Voltmeter) {
      instrumentReadings[comp.id] = formatVoltage(finalPoint.branchVoltages[comp.id] ?? 0)
    } else if (comp.type === ComponentType.Ammeter) {
      instrumentReadings[comp.id] = formatCurrent(finalPoint.branchCurrents[comp.id] ?? 0)
    } else if (comp.type === ComponentType.Dmm) {
      const isAmp = String(comp.properties.mode).includes('Current')
      instrumentReadings[comp.id] = isAmp
        ? formatCurrent(finalPoint.branchCurrents[comp.id] ?? 0)
        : formatVoltage(finalPoint.branchVoltages[comp.id] ?? 0)
    } else if (comp.type === ComponentType.Wattmeter) {
      instrumentReadings[comp.id] = formatPower(finalPoint.componentPower[comp.id] ?? 0)
    } else if (comp.type === ComponentType.FrequencyCounter) {
      const nodeId = graph.terminalNodeMap[`${comp.id}:t1`]
      if (transientData.length > 4 && nodeId) {
        const freq = estimateFrequency(transientData.map(d => ({ t: d.time, v: d.nodeVoltages[nodeId] ?? 0 })))
        instrumentReadings[comp.id] = freq > 0 ? formatFrequency(freq) : '0 Hz (DC)'
      } else {
        instrumentReadings[comp.id] = '0 Hz (DC)'
      }
    }
  }

  return {
    mode,
    nodes: graph.nodes,
    nodeVoltages: finalPoint.nodeVoltages,
    terminalNodeMap: graph.terminalNodeMap,
    branchCurrents: finalPoint.branchCurrents,
    branchVoltages: finalPoint.branchVoltages,
    componentPower: finalPoint.componentPower,
    equivalentResistance,
    totalSourcePower,
    transientData: mode === 'transient' ? transientData : undefined,
    instrumentReadings,
    warnings: finalPoint.warnings,
    logs,
    timestamp: Date.now(),
  }
}

export function estimateFrequency(samples: { t: number; v: number }[]): number {
  if (samples.length < 4) return 0
  let minV = Infinity
  let maxV = -Infinity
  for (const s of samples) {
    if (s.v < minV) minV = s.v
    if (s.v > maxV) maxV = s.v
  }
  if (maxV - minV < 1e-3) return 0
  const mid = (maxV + minV) / 2
  const risingCrossings: number[] = []
  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1].v
    const curr = samples[i].v
    if (prev < mid && curr >= mid) {
      const frac = (mid - prev) / Math.max(1e-12, curr - prev)
      const tCross = samples[i - 1].t + frac * (samples[i].t - samples[i - 1].t)
      risingCrossings.push(tCross)
    }
  }
  if (risingCrossings.length < 2) return 0
  let sumPeriod = 0
  for (let i = 1; i < risingCrossings.length; i++) {
    sumPeriod += risingCrossings[i] - risingCrossings[i - 1]
  }
  const avgPeriod = sumPeriod / (risingCrossings.length - 1)
  return avgPeriod > 0 ? 1 / avgPeriod : 0
}
