import { describe, expect, it } from 'vitest'
import { PRACTICAL_EXPERIMENTS } from '../../data/experiments'
import { SAMPLE_CIRCUITS } from '../../data/sampleCircuits'
import { ComponentInstance, ComponentType, Wire } from '../../types/circuit'
import { simulateAcSweep } from '../acSimulator'
import { ECE_CALCULATORS } from '../calculators'
import { createEmptySequentialMemory, simulateDigitalCircuit } from '../digitalSimulator'
import { simulateCircuitMNA } from '../mnaSimulator'

const wire = (id: string, c1: string, t1: string, c2: string, t2: string): Wire => ({
  id,
  from: { kind: 'terminal', componentId: c1, terminalId: t1 },
  to: { kind: 'terminal', componentId: c2, terminalId: t2 },
})

describe('Required Circuit Verification Suite (MNA Engine)', () => {
  it("Test 1: Ohm's Law (5V + 1kΩ => 5 mA)", () => {
    const components: ComponentInstance[] = [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 0, y: 0 }, rotation: 0, properties: { voltage: '5' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 100, y: 0 }, rotation: 0, properties: { resistance: '1 k' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 0, y: 100 }, rotation: 0, properties: {} },
    ]
    const wires: Wire[] = [
      wire('w1', 'v1', 't1', 'r1', 't1'),
      wire('w2', 'r1', 't2', 'g1', 't1'),
      wire('w3', 'v1', 't2', 'g1', 't1'),
    ]
    const res = simulateCircuitMNA(components, wires, [], {
      mode: 'dc',
      duration: 0.05,
      timeStep: 0.0005,
      maxIterations: 50,
    })

    expect(res.branchCurrents['r1']).toBeCloseTo(0.005, 6) // 5 mA
    expect(res.branchVoltages['r1']).toBeCloseTo(5, 6)
    expect(res.componentPower['r1']).toBeCloseTo(0.025, 6) // 25 mW
    expect(res.equivalentResistance).toBeCloseTo(1000, 3)
  })

  it('Test 2: Voltage Divider (10V + 1kΩ + 1kΩ => Req=2kΩ, I=5mA, Vmid=5V)', () => {
    const exp = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_2_kvl') // also test sample voltage divider
    expect(exp).toBeDefined()
    const vd = SAMPLE_CIRCUITS.find(s => s.id === 'sample_voltage_divider')!.circuit
    const res = simulateCircuitMNA(vd.components, vd.wires, vd.junctions, vd.settings)

    expect(res.equivalentResistance).toBeCloseTo(2000, 2)
    expect(res.branchCurrents['r1']).toBeCloseTo(0.005, 5)
    expect(res.branchCurrents['r2']).toBeCloseTo(0.005, 5)
    const midNode = res.terminalNodeMap['r1:t2']
    expect(res.nodeVoltages[midNode]).toBeCloseTo(5.0, 3)
  })

  it('Test 3: Parallel Resistors (Two 1kΩ in parallel => Req = 500Ω)', () => {
    const exp = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_4_series_parallel')!.circuit
    const res = simulateCircuitMNA(exp.components, exp.wires, exp.junctions, exp.settings)

    expect(res.equivalentResistance).toBeCloseTo(500, 2)
    expect(res.branchCurrents['v1']).toBeCloseTo(0.01, 5) // 10 mA total
  })

  it('Test 4: RC Circuit (R=1kΩ, C=100µF => τ=0.1s, Vc(0.1s) ≈ 63.2% of 5V)', () => {
    const rc = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_5_rc_charging')!.circuit
    const res = simulateCircuitMNA(rc.components, rc.wires, rc.junctions, {
      mode: 'transient',
      duration: 0.2,
      timeStep: 0.0005,
      maxIterations: 50,
    })

    const capNode = res.terminalNodeMap['c1:t1']
    const atTau = res.transientData!.find(s => Math.abs(s.time - 0.1) < 0.001)!
    expect(atTau).toBeDefined()
    // Analytical: 5 * (1 - e^-1) = 3.1606 V
    expect(atTau.nodeVoltages[capNode]).toBeGreaterThan(3.1)
    expect(atTau.nodeVoltages[capNode]).toBeLessThan(3.22)
  })

  it('Test 5: LED Circuit (5V + 300Ω + Red LED Vf=2.0V => I ≈ 10 mA)', () => {
    const led = SAMPLE_CIRCUITS.find(s => s.id === 'sample_led')!.circuit
    const res = simulateCircuitMNA(led.components, led.wires, led.junctions, led.settings)

    expect(res.branchCurrents['d1']).toBeGreaterThan(0.009)
    expect(res.branchCurrents['d1']).toBeLessThan(0.011)
    expect(res.branchVoltages['d1']).toBeCloseTo(2.0, 1)
  })

  it('Reports clear errors for missing ground, floating nodes, and invalid values', () => {
    const rOnly: ComponentInstance[] = [
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 0, y: 0 }, rotation: 0, properties: { resistance: '1 k' } },
    ]
    expect(() =>
      simulateCircuitMNA(rOnly, [], [], { mode: 'dc', duration: 0.05, timeStep: 0.001, maxIterations: 50 })
    ).toThrow(/Missing Ground/i)

    const badR: ComponentInstance[] = [
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 0, y: 0 }, rotation: 0, properties: { resistance: '-5' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 0, y: 60 }, rotation: 0, properties: {} },
    ]
    expect(() =>
      simulateCircuitMNA(badR, [], [], { mode: 'dc', duration: 0.05, timeStep: 0.001, maxIterations: 50 })
    ).toThrow(/Invalid resistance/i)
  })
})

describe('Digital Logic Simulator & Sequential Circuits', () => {
  it('Evaluates Half Adder and generates accurate 4-row Truth Table', () => {
    const ha = SAMPLE_CIRCUITS.find(s => s.id === 'sample_half_adder')!.circuit
    const res = simulateDigitalCircuit(ha.components, ha.wires, ha.junctions, createEmptySequentialMemory())
    expect(res.digitalResult?.truthTable?.rows).toEqual([
      [0, 0, 0, 0],
      [0, 1, 1, 0],
      [1, 0, 1, 0],
      [1, 1, 0, 1],
    ])
  })

  it('Steps 4-bit Binary Counter sequentially on rising clock edges', () => {
    const ctr = SAMPLE_CIRCUITS.find(s => s.id === 'sample_counter')!.circuit
    const mem = createEmptySequentialMemory()
    // Pulse clock 3 times: 0 -> 1 -> 2 -> 3
    for (let step = 1; step <= 3; step++) {
      ctr.components[0].properties.state = '1'
      const res = simulateDigitalCircuit(ctr.components, ctr.wires, ctr.junctions, mem, true, step)
      const q0 = res.digitalResult!.componentOutputs['q0']['t1']
      const q1 = res.digitalResult!.componentOutputs['q1']['t1']
      const q2 = res.digitalResult!.componentOutputs['q2']['t1']
      const q3 = res.digitalResult!.componentOutputs['q3']['t1']
      const val = q0 + q1 * 2 + q2 * 4 + q3 * 8
      expect(val).toBe(step)
      // Return clock low before next rising edge
      ctr.components[0].properties.state = '0'
      simulateDigitalCircuit(ctr.components, ctr.wires, ctr.junctions, mem, true, step)
    }
  })
})

describe('All 30 Practical Experiments & 14 Sample Circuits', () => {
  it('Simulates all 14 sample circuits without error', () => {
    expect(SAMPLE_CIRCUITS.length).toBeGreaterThanOrEqual(11)
    for (const s of SAMPLE_CIRCUITS) {
      if (s.circuit.settings.mode === 'digital') {
        const res = simulateDigitalCircuit(
          s.circuit.components,
          s.circuit.wires,
          s.circuit.junctions,
          createEmptySequentialMemory()
        )
        expect(res.nodes.length).toBeGreaterThan(0)
      } else {
        const res = simulateCircuitMNA(
          s.circuit.components,
          s.circuit.wires,
          s.circuit.junctions,
          s.circuit.settings
        )
        expect(res.nodes.length).toBeGreaterThan(0)
      }
    }
  })

  it('Includes and simulates all 30 practical ECE experiments without error', () => {
    expect(PRACTICAL_EXPERIMENTS).toHaveLength(30)
    for (const exp of PRACTICAL_EXPERIMENTS) {
      if (exp.circuit.settings.mode === 'digital') {
        const res = simulateDigitalCircuit(
          exp.circuit.components,
          exp.circuit.wires,
          exp.circuit.junctions,
          createEmptySequentialMemory()
        )
        expect(res.nodes.length).toBeGreaterThan(0)
      } else if (exp.circuit.settings.mode === 'ac') {
        const res = simulateAcSweep(
          exp.circuit.components,
          exp.circuit.wires,
          exp.circuit.junctions,
          exp.circuit.settings
        )
        expect(res.acSweepData?.length).toBeGreaterThan(10)
      } else {
        const res = simulateCircuitMNA(
          exp.circuit.components,
          exp.circuit.wires,
          exp.circuit.junctions,
          exp.circuit.settings
        )
        expect(res.nodes.length).toBeGreaterThan(0)
      }
    }
  })

  it('AC Sweep computes -3 dB cutoff at 159 Hz for RC Low-Pass Filter & Notch dip at 159 Hz', () => {
    const lpf = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_26_low_pass_filter')!.circuit
    const lpfRes = simulateAcSweep(lpf.components, lpf.wires, lpf.junctions, {
      ...lpf.settings,
      acStartFreq: 159.15,
      acStopFreq: 1591.5,
      acPointsPerDecade: 10,
    })
    const outNode = lpfRes.terminalNodeMap['c1:t1']
    expect(lpfRes.acSweepData![0].nodeDb[outNode]).toBeCloseTo(-3.01, 1)
    expect(lpfRes.acSweepData![0].nodePhasesDeg[outNode]).toBeCloseTo(-45, 0)

    const notch = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_29_notch_filter')!.circuit
    const notchRes = simulateAcSweep(notch.components, notch.wires, notch.junctions, notch.settings)
    const notchOut = notchRes.terminalNodeMap['rl:t1']
    const minDb = Math.min(...notchRes.acSweepData!.map(pt => pt.nodeDb[notchOut]))
    expect(minDb).toBeLessThan(-25)
  })

  it('Simulates Op-Amp Inverting (-10V), Non-Inverting (+10V), and Emitter Follower', () => {
    const inv = SAMPLE_CIRCUITS.find(s => s.id === 'sample_opamp_inverting')!.circuit
    const invRes = simulateCircuitMNA(inv.components, inv.wires, inv.junctions, inv.settings)
    expect(invRes.nodeVoltages[invRes.terminalNodeMap['u1:t3']]).toBeCloseTo(-10, 2)

    const nonInv = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_16_opamp_non_inverting')!.circuit
    const nonInvRes = simulateCircuitMNA(nonInv.components, nonInv.wires, nonInv.junctions, nonInv.settings)
    expect(nonInvRes.nodeVoltages[nonInvRes.terminalNodeMap['u1:t3']]).toBeCloseTo(10, 2)

    const ef = PRACTICAL_EXPERIMENTS.find(e => e.id === 'exp_14_cc_amplifier')!.circuit
    const efRes = simulateCircuitMNA(ef.components, ef.wires, ef.junctions, ef.settings)
    const vEmitter = efRes.nodeVoltages[efRes.terminalNodeMap['q1:t3']]
    expect(vEmitter).toBeGreaterThan(2.7)
    expect(vEmitter).toBeLessThan(3.2)
  })

  it('All 14 ECE calculators compute valid outputs', () => {
    expect(ECE_CALCULATORS).toHaveLength(14)
    for (const calc of ECE_CALCULATORS) {
      const defaults: Record<string, string> = {}
      calc.inputs.forEach(inp => {
        if (inp.defaultValue !== undefined) defaults[inp.key] = inp.defaultValue
      })
      if (calc.id === 'ohms_law') {
        defaults.v = '5'
        defaults.r = '1k'
      }
      const out = calc.compute(defaults)
      expect(out.error).toBeUndefined()
      expect(out.results.length).toBeGreaterThan(0)
    }
  })
})
