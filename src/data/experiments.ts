import { ComponentType, ExperimentDefinition } from '../types/circuit'

const w = (id: string, c1: string, t1: string, c2: string, t2: string) => ({
  id,
  from: { kind: 'terminal' as const, componentId: c1, terminalId: t1 },
  to: { kind: 'terminal' as const, componentId: c2, terminalId: t2 },
})

const jw = (id: string, c1: string, t1: string, jId: string) => ({
  id,
  from: { kind: 'terminal' as const, componentId: c1, terminalId: t1 },
  to: { kind: 'junction' as const, junctionId: jId },
})

function buildOhmsLawCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: "Exp 1: Ohm's Law",
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 140, y: 200 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'a1', type: ComponentType.Ammeter, label: 'A1', position: { x: 260, y: 120 }, rotation: 0, properties: { range: '20 mA' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 400, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 260, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'a1', 't1'),
      w('w2', 'a1', 't2', 'r1', 't1'),
      jw('w3', 'v1', 't2', 'j1'),
      jw('w4', 'r1', 't2', 'j1'),
      jw('w5', 'g1', 't1', 'j1'),
    ],
    junctions: [{ id: 'j1', x: 260, y: 280 }],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildKvlCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 2: KVL Verification',
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 120, y: 200 }, rotation: 270, properties: { voltage: '12' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 260, y: 120 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r2', type: ComponentType.Resistor, label: 'R2', position: { x: 400, y: 120 }, rotation: 0, properties: { resistance: '2 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r3', type: ComponentType.Resistor, label: 'R3', position: { x: 480, y: 200 }, rotation: 90, properties: { resistance: '3 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 300, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      w('w2', 'r1', 't2', 'r2', 't1'),
      w('w3', 'r2', 't2', 'r3', 't1'),
      jw('w4', 'v1', 't2', 'j1'),
      jw('w5', 'r3', 't2', 'j1'),
      jw('w6', 'g1', 't1', 'j1'),
    ],
    junctions: [{ id: 'j1', x: 300, y: 280 }],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildKclCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 3: KCL Verification',
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 120, y: 200 }, rotation: 270, properties: { voltage: '10' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 240, y: 120 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r2', type: ComponentType.Resistor, label: 'R2', position: { x: 380, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r3', type: ComponentType.Resistor, label: 'R3', position: { x: 500, y: 200 }, rotation: 90, properties: { resistance: '2 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 300, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      jw('w2', 'r1', 't2', 'j_top'),
      jw('w3', 'r2', 't1', 'j_top'),
      jw('w4', 'r3', 't1', 'j_top'),
      jw('w5', 'v1', 't2', 'j_gnd'),
      jw('w6', 'r2', 't2', 'j_gnd'),
      jw('w7', 'r3', 't2', 'j_gnd'),
      jw('w8', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_top', x: 380, y: 120 },
      { id: 'j_gnd', x: 300, y: 280 },
    ],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildParallelCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 4: Parallel Resistors',
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 140, y: 200 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 300, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r2', type: ComponentType.Resistor, label: 'R2', position: { x: 440, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 300, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      jw('w1', 'v1', 't1', 'j_top'),
      jw('w2', 'r1', 't1', 'j_top'),
      jw('w3', 'r2', 't1', 'j_top'),
      jw('w4', 'v1', 't2', 'j_gnd'),
      jw('w5', 'r1', 't2', 'j_gnd'),
      jw('w6', 'r2', 't2', 'j_gnd'),
      jw('w7', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_top', x: 300, y: 120 },
      { id: 'j_gnd', x: 300, y: 280 },
    ],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildRcCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 5: RC Charging',
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'V1', position: { x: 140, y: 200 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 280, y: 120 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'c1', type: ComponentType.Capacitor, label: 'C1', position: { x: 420, y: 200 }, rotation: 90, properties: { capacitance: '100 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      w('w2', 'r1', 't2', 'c1', 't1'),
      jw('w3', 'v1', 't2', 'j_gnd'),
      jw('w4', 'c1', 't2', 'j_gnd'),
      jw('w5', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 280, y: 280 }],
    settings: { mode: 'transient', duration: 0.5, timeStep: 0.002, maxIterations: 50 },
  }
}

function buildRlCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 6: RL Response',
    components: [
      { id: 'v1', type: ComponentType.SquareSource, label: 'VIN', position: { x: 140, y: 200 }, rotation: 270, properties: { amplitude: '5', frequency: '50', dutyCycle: 50 } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 280, y: 120 }, rotation: 0, properties: { resistance: '100', tolerance: '5%', powerRating: '0.25' } },
      { id: 'l1', type: ComponentType.Inductor, label: 'L1', position: { x: 420, y: 200 }, rotation: 90, properties: { inductance: '100 m', seriesResistance: '0.5' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      w('w2', 'r1', 't2', 'l1', 't1'),
      jw('w3', 'v1', 't2', 'j_gnd'),
      jw('w4', 'l1', 't2', 'j_gnd'),
      jw('w5', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 280, y: 280 }],
    settings: { mode: 'transient', duration: 0.04, timeStep: 0.0002, maxIterations: 50 },
  }
}

function buildRlcCircuit(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 7: RLC Resonance',
    components: [
      { id: 'v1', type: ComponentType.SineSource, label: 'VAC', position: { x: 120, y: 200 }, rotation: 270, properties: { amplitude: '5', frequency: '159', offset: '0' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 240, y: 120 }, rotation: 0, properties: { resistance: '100', tolerance: '5%', powerRating: '0.25' } },
      { id: 'l1', type: ComponentType.Inductor, label: 'L1', position: { x: 380, y: 120 }, rotation: 0, properties: { inductance: '100 m', seriesResistance: '0.5' } },
      { id: 'c1', type: ComponentType.Capacitor, label: 'C1', position: { x: 480, y: 200 }, rotation: 90, properties: { capacitance: '10 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 300, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      w('w2', 'r1', 't2', 'l1', 't1'),
      w('w3', 'l1', 't2', 'c1', 't1'),
      jw('w4', 'v1', 't2', 'j_gnd'),
      jw('w5', 'c1', 't2', 'j_gnd'),
      jw('w6', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 300, y: 280 }],
    settings: { mode: 'transient', duration: 0.04, timeStep: 0.0002, maxIterations: 50 },
  }
}

function buildHalfWaveRectifier(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 8: Half-Wave Rectifier',
    components: [
      { id: 'v1', type: ComponentType.AcVoltageSource, label: 'VAC', position: { x: 140, y: 200 }, rotation: 270, properties: { amplitude: '10', frequency: '50', phase: '0' } },
      { id: 'd1', type: ComponentType.PNJunctionDiode, label: 'D1', position: { x: 280, y: 120 }, rotation: 0, properties: { model: '1N4007', forwardVoltage: '0.7', onResistance: '1' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'RL', position: { x: 420, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'd1', 't1'),
      w('w2', 'd1', 't2', 'r1', 't1'),
      jw('w3', 'v1', 't2', 'j_gnd'),
      jw('w4', 'r1', 't2', 'j_gnd'),
      jw('w5', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 280, y: 280 }],
    settings: { mode: 'transient', duration: 0.04, timeStep: 0.0002, maxIterations: 50 },
  }
}

function buildFullWaveRectifier(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 9: Full-Wave Center-Tap Rectifier',
    components: [
      { id: 'v1', type: ComponentType.AcVoltageSource, label: 'VAC1', position: { x: 120, y: 160 }, rotation: 270, properties: { amplitude: '10', frequency: '50', phase: '0' } },
      { id: 'v2', type: ComponentType.AcVoltageSource, label: 'VAC2', position: { x: 120, y: 260 }, rotation: 270, properties: { amplitude: '10', frequency: '50', phase: '180' } },
      { id: 'd1', type: ComponentType.PNJunctionDiode, label: 'D1', position: { x: 280, y: 100 }, rotation: 0, properties: { model: '1N4007', forwardVoltage: '0.7', onResistance: '1' } },
      { id: 'd2', type: ComponentType.PNJunctionDiode, label: 'D2', position: { x: 280, y: 220 }, rotation: 0, properties: { model: '1N4007', forwardVoltage: '0.7', onResistance: '1' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'RL', position: { x: 440, y: 180 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 340 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'd1', 't1'),
      w('w2', 'v2', 't1', 'd2', 't1'),
      jw('w3', 'd1', 't2', 'j_out'),
      jw('w4', 'd2', 't2', 'j_out'),
      jw('w5', 'r1', 't1', 'j_out'),
      jw('w6', 'v1', 't2', 'j_gnd'),
      jw('w7', 'v2', 't2', 'j_gnd'),
      jw('w8', 'r1', 't2', 'j_gnd'),
      jw('w9', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_out', x: 380, y: 140 },
      { id: 'j_gnd', x: 280, y: 300 },
    ],
    settings: { mode: 'transient', duration: 0.04, timeStep: 0.0002, maxIterations: 50 },
  }
}

function buildZenerRegulator(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 11: Zener Regulator',
    components: [
      { id: 'v1', type: ComponentType.DcVoltageSource, label: 'VIN', position: { x: 140, y: 200 }, rotation: 270, properties: { voltage: '12' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'Rs', position: { x: 280, y: 120 }, rotation: 0, properties: { resistance: '470', tolerance: '5%', powerRating: '0.5' } },
      { id: 'zd', type: ComponentType.ZenerDiode, label: 'ZD1', position: { x: 400, y: 200 }, rotation: 270, properties: { model: '1N4733A', zenerVoltage: '5.1', forwardVoltage: '0.7' } },
      { id: 'rl', type: ComponentType.Resistor, label: 'RL', position: { x: 540, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 340, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'v1', 't1', 'r1', 't1'),
      jw('w2', 'r1', 't2', 'j_out'),
      jw('w3', 'zd', 't2', 'j_out'),
      jw('w4', 'rl', 't1', 'j_out'),
      jw('w5', 'v1', 't2', 'j_gnd'),
      jw('w6', 'zd', 't1', 'j_gnd'),
      jw('w7', 'rl', 't2', 'j_gnd'),
      jw('w8', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_out', x: 400, y: 120 },
      { id: 'j_gnd', x: 340, y: 280 },
    ],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildOpAmpNonInverting(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 16: Op-Amp Non-Inverting',
    components: [
      { id: 'vin', type: ComponentType.DcVoltageSource, label: 'VIN', position: { x: 120, y: 140 }, rotation: 270, properties: { voltage: '1' } },
      { id: 'u1', type: ComponentType.OperationalAmplifier, label: 'U1', position: { x: 340, y: 160 }, rotation: 0, properties: { gain: '100 k', vcc: '15', vee: '-15' } },
      { id: 'rf', type: ComponentType.Resistor, label: 'Rf', position: { x: 340, y: 280 }, rotation: 0, properties: { resistance: '9 k', tolerance: '1%', powerRating: '0.25' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 200, y: 280 }, rotation: 90, properties: { resistance: '1 k', tolerance: '1%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 160, y: 360 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'u1', 't1'),
      jw('w2', 'u1', 't2', 'j_fb'),
      jw('w3', 'r1', 't1', 'j_fb'),
      jw('w4', 'rf', 't1', 'j_fb'),
      w('w5', 'u1', 't3', 'rf', 't2'),
      jw('w6', 'vin', 't2', 'j_gnd'),
      jw('w7', 'r1', 't2', 'j_gnd'),
      jw('w8', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_fb', x: 260, y: 220 },
      { id: 'j_gnd', x: 160, y: 340 },
    ],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildBandPassFilter(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 28: Band-Pass Filter',
    components: [
      { id: 'vin', type: ComponentType.SineSource, label: 'VIN', position: { x: 120, y: 200 }, rotation: 270, properties: { amplitude: '5', frequency: '500', offset: '0' } },
      { id: 'c1', type: ComponentType.Capacitor, label: 'C1', position: { x: 240, y: 120 }, rotation: 0, properties: { capacitance: '1 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 340, y: 200 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r2', type: ComponentType.Resistor, label: 'R2', position: { x: 440, y: 120 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'c2', type: ComponentType.Capacitor, label: 'C2', position: { x: 540, y: 200 }, rotation: 90, properties: { capacitance: '100 n', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 340, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'c1', 't1'),
      jw('w2', 'c1', 't2', 'j_mid'),
      jw('w3', 'r1', 't1', 'j_mid'),
      jw('w4', 'r2', 't1', 'j_mid'),
      w('w5', 'r2', 't2', 'c2', 't1'),
      jw('w6', 'vin', 't2', 'j_gnd'),
      jw('w7', 'r1', 't2', 'j_gnd'),
      jw('w8', 'c2', 't2', 'j_gnd'),
      jw('w9', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_mid', x: 340, y: 120 },
      { id: 'j_gnd', x: 340, y: 280 },
    ],
    settings: { mode: 'transient', duration: 0.02, timeStep: 0.0001, maxIterations: 50 },
  }
}

function buildTransistorSwitch(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 30: Transistor Switching',
    components: [
      { id: 'vcc', type: ComponentType.DcVoltageSource, label: 'VCC', position: { x: 480, y: 200 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'vin', type: ComponentType.DcVoltageSource, label: 'VBB', position: { x: 100, y: 220 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'rb', type: ComponentType.Resistor, label: 'RB', position: { x: 220, y: 200 }, rotation: 0, properties: { resistance: '10 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'rc', type: ComponentType.Resistor, label: 'RC', position: { x: 360, y: 100 }, rotation: 90, properties: { resistance: '300', tolerance: '5%', powerRating: '0.25' } },
      { id: 'led1', type: ComponentType.LED, label: 'LED1', position: { x: 360, y: 160 }, rotation: 90, properties: { color: 'Green', forwardVoltage: '2.0', maxCurrent: '20 m' } },
      { id: 'q1', type: ComponentType.NPNTransistor, label: 'Q1', position: { x: 340, y: 240 }, rotation: 0, properties: { model: '2N2222', beta: 100, vbeOn: '0.7' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 360 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'rb', 't1'),
      w('w2', 'rb', 't2', 'q1', 't2'),
      w('w3', 'vcc', 't1', 'rc', 't1'),
      w('w4', 'rc', 't2', 'led1', 't1'),
      w('w5', 'led1', 't2', 'q1', 't1'),
      jw('w6', 'vin', 't2', 'j_gnd'),
      jw('w7', 'q1', 't3', 'j_gnd'),
      jw('w8', 'vcc', 't2', 'j_gnd'),
      jw('w9', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 280, y: 320 }],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildLogicGatesExp(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 21: Logic Gates Verification',
    components: [
      { id: 'inA', type: ComponentType.LogicInput, label: 'A', position: { x: 100, y: 140 }, rotation: 0, properties: { name: 'A', state: '1' } },
      { id: 'inB', type: ComponentType.LogicInput, label: 'B', position: { x: 100, y: 240 }, rotation: 0, properties: { name: 'B', state: '0' } },
      { id: 'gAnd', type: ComponentType.AndGate, label: 'AND1', position: { x: 300, y: 120 }, rotation: 0, properties: { family: '74HC08' } },
      { id: 'gOr', type: ComponentType.OrGate, label: 'OR1', position: { x: 300, y: 200 }, rotation: 0, properties: { family: '74HC32' } },
      { id: 'gXor', type: ComponentType.XorGate, label: 'XOR1', position: { x: 300, y: 280 }, rotation: 0, properties: { family: '74HC86' } },
      { id: 'o1', type: ComponentType.LogicOutput, label: 'Y_AND', position: { x: 480, y: 120 }, rotation: 0, properties: { name: 'Y_AND' } },
      { id: 'o2', type: ComponentType.LogicOutput, label: 'Y_OR', position: { x: 480, y: 200 }, rotation: 0, properties: { name: 'Y_OR' } },
      { id: 'o3', type: ComponentType.LogicOutput, label: 'Y_XOR', position: { x: 480, y: 280 }, rotation: 0, properties: { name: 'Y_XOR' } },
    ],
    wires: [
      jw('w1', 'inA', 't1', 'jA'),
      jw('w2', 'gAnd', 't1', 'jA'),
      jw('w3', 'gOr', 't1', 'jA'),
      jw('w4', 'gXor', 't1', 'jA'),
      jw('w5', 'inB', 't1', 'jB'),
      jw('w6', 'gAnd', 't2', 'jB'),
      jw('w7', 'gOr', 't2', 'jB'),
      jw('w8', 'gXor', 't2', 'jB'),
      w('w9', 'gAnd', 't3', 'o1', 't1'),
      w('w10', 'gOr', 't3', 'o2', 't1'),
      w('w11', 'gXor', 't3', 'o3', 't1'),
    ],
    junctions: [
      { id: 'jA', x: 180, y: 140 },
      { id: 'jB', x: 200, y: 240 },
    ],
    settings: { mode: 'digital', duration: 0.05, timeStep: 0.001, maxIterations: 50 },
  }
}

function buildFlipFlopsExp(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 24: D & JK Flip-Flops',
    components: [
      { id: 'dIn', type: ComponentType.LogicInput, label: 'D', position: { x: 100, y: 140 }, rotation: 0, properties: { name: 'D', state: '1' } },
      { id: 'clk', type: ComponentType.ClockSource, label: 'CLK', position: { x: 100, y: 220 }, rotation: 0, properties: { frequency: '1', state: '0' } },
      { id: 'dff', type: ComponentType.DFlipFlop, label: 'DFF1', position: { x: 300, y: 180 }, rotation: 0, properties: { qState: '0' } },
      { id: 'qOut', type: ComponentType.LogicOutput, label: 'Q', position: { x: 480, y: 160 }, rotation: 0, properties: { name: 'Q' } },
      { id: 'qbOut', type: ComponentType.LogicOutput, label: 'Qbar', position: { x: 480, y: 220 }, rotation: 0, properties: { name: 'Qbar' } },
    ],
    wires: [
      w('w1', 'dIn', 't1', 'dff', 't1'),
      w('w2', 'clk', 't1', 'dff', 't2'),
      w('w3', 'dff', 't3', 'qOut', 't1'),
      w('w4', 'dff', 't4', 'qbOut', 't1'),
    ],
    junctions: [],
    settings: { mode: 'digital', duration: 0.05, timeStep: 0.001, maxIterations: 50 },
  }
}

function buildCommonBaseAmp(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 13: Common Base Amplifier',
    components: [
      { id: 'vcc', type: ComponentType.DcVoltageSource, label: 'VCC', position: { x: 120, y: 200 }, rotation: 270, properties: { voltage: '12' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 260, y: 120 }, rotation: 90, properties: { resistance: '33 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'r2', type: ComponentType.Resistor, label: 'R2', position: { x: 260, y: 260 }, rotation: 90, properties: { resistance: '10 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'rc', type: ComponentType.Resistor, label: 'RC', position: { x: 420, y: 120 }, rotation: 90, properties: { resistance: '3.3 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'q1', type: ComponentType.NPNTransistor, label: 'Q1', position: { x: 400, y: 220 }, rotation: 0, properties: { model: '2N2222', beta: 100, vbeOn: '0.7' } },
      { id: 're', type: ComponentType.Resistor, label: 'RE', position: { x: 420, y: 320 }, rotation: 90, properties: { resistance: '1.5 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'cb', type: ComponentType.Capacitor, label: 'CB', position: { x: 320, y: 280 }, rotation: 90, properties: { capacitance: '10 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 260, y: 400 }, rotation: 0, properties: {} },
    ],
    wires: [
      jw('w1', 'vcc', 't1', 'j_vcc'),
      jw('w2', 'r1', 't1', 'j_vcc'),
      jw('w3', 'rc', 't1', 'j_vcc'),
      jw('w4', 'r1', 't2', 'j_base'),
      jw('w5', 'r2', 't1', 'j_base'),
      jw('w6', 'q1', 't2', 'j_base'),
      jw('w7', 'cb', 't1', 'j_base'),
      w('w8', 'rc', 't2', 'q1', 't1'),
      w('w9', 'q1', 't3', 're', 't1'),
      jw('w10', 'vcc', 't2', 'j_gnd'),
      jw('w11', 'r2', 't2', 'j_gnd'),
      jw('w12', 'cb', 't2', 'j_gnd'),
      jw('w13', 're', 't2', 'j_gnd'),
      jw('w14', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_vcc', x: 260, y: 60 },
      { id: 'j_base', x: 260, y: 220 },
      { id: 'j_gnd', x: 260, y: 360 },
    ],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildEmitterFollower(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 14: Common Collector (Emitter Follower)',
    components: [
      { id: 'vcc', type: ComponentType.DcVoltageSource, label: 'VCC', position: { x: 120, y: 200 }, rotation: 270, properties: { voltage: '10' } },
      { id: 'vin', type: ComponentType.DcVoltageSource, label: 'VB', position: { x: 220, y: 220 }, rotation: 270, properties: { voltage: '3.7' } },
      { id: 'rb', type: ComponentType.Resistor, label: 'RB', position: { x: 300, y: 180 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'q1', type: ComponentType.NPNTransistor, label: 'Q1', position: { x: 400, y: 180 }, rotation: 0, properties: { model: '2N2222', beta: 100, vbeOn: '0.7' } },
      { id: 're', type: ComponentType.Resistor, label: 'RE', position: { x: 420, y: 280 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 280, y: 360 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vcc', 't1', 'q1', 't1'),
      w('w2', 'vin', 't1', 'rb', 't1'),
      w('w3', 'rb', 't2', 'q1', 't2'),
      w('w4', 'q1', 't3', 're', 't1'),
      jw('w5', 'vcc', 't2', 'j_gnd'),
      jw('w6', 'vin', 't2', 'j_gnd'),
      jw('w7', 're', 't2', 'j_gnd'),
      jw('w8', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [{ id: 'j_gnd', x: 280, y: 320 }],
    settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

function buildOpAmpIntegrator(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 17: Op-Amp Integrator',
    components: [
      { id: 'vin', type: ComponentType.SquareSource, label: 'VIN', position: { x: 120, y: 220 }, rotation: 270, properties: { amplitude: '2', frequency: '200', dutyCycle: 50 } },
      { id: 'rin', type: ComponentType.Resistor, label: 'Rin', position: { x: 220, y: 180 }, rotation: 0, properties: { resistance: '10 k', tolerance: '1%', powerRating: '0.25' } },
      { id: 'cf', type: ComponentType.Capacitor, label: 'Cf', position: { x: 380, y: 80 }, rotation: 0, properties: { capacitance: '100 n', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'rf', type: ComponentType.Resistor, label: 'Rf_leak', position: { x: 380, y: 40 }, rotation: 0, properties: { resistance: '1 M', tolerance: '5%', powerRating: '0.25' } },
      { id: 'u1', type: ComponentType.OperationalAmplifier, label: 'U1', position: { x: 380, y: 160 }, rotation: 0, properties: { gain: '100 k', vcc: '15', vee: '-15' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 240, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'rin', 't1'),
      jw('w2', 'rin', 't2', 'j_inv'),
      jw('w3', 'u1', 't2', 'j_inv'),
      jw('w4', 'cf', 't1', 'j_inv'),
      jw('w5', 'rf', 't1', 'j_inv'),
      jw('w6', 'u1', 't3', 'j_out'),
      jw('w7', 'cf', 't2', 'j_out'),
      jw('w8', 'rf', 't2', 'j_out'),
      jw('w9', 'u1', 't1', 'j_gnd'),
      jw('w10', 'vin', 't2', 'j_gnd'),
      jw('w11', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_inv', x: 300, y: 180 },
      { id: 'j_out', x: 480, y: 160 },
      { id: 'j_gnd', x: 240, y: 280 },
    ],
    settings: { mode: 'transient', duration: 0.015, timeStep: 0.0001, maxIterations: 50 },
  }
}

function buildOpAmpDifferentiator(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 18: Op-Amp Differentiator',
    components: [
      { id: 'vin', type: ComponentType.TriangleSource, label: 'VIN', position: { x: 120, y: 220 }, rotation: 270, properties: { amplitude: '2', frequency: '200' } },
      { id: 'cin', type: ComponentType.Capacitor, label: 'Cin', position: { x: 220, y: 180 }, rotation: 0, properties: { capacitance: '100 n', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'rf', type: ComponentType.Resistor, label: 'Rf', position: { x: 380, y: 80 }, rotation: 0, properties: { resistance: '10 k', tolerance: '1%', powerRating: '0.25' } },
      { id: 'u1', type: ComponentType.OperationalAmplifier, label: 'U1', position: { x: 380, y: 160 }, rotation: 0, properties: { gain: '100 k', vcc: '15', vee: '-15' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 240, y: 320 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'cin', 't1'),
      jw('w2', 'cin', 't2', 'j_inv'),
      jw('w3', 'u1', 't2', 'j_inv'),
      jw('w4', 'rf', 't1', 'j_inv'),
      jw('w5', 'u1', 't3', 'j_out'),
      jw('w6', 'rf', 't2', 'j_out'),
      jw('w7', 'u1', 't1', 'j_gnd'),
      jw('w8', 'vin', 't2', 'j_gnd'),
      jw('w9', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_inv', x: 300, y: 180 },
      { id: 'j_out', x: 480, y: 160 },
      { id: 'j_gnd', x: 240, y: 280 },
    ],
    settings: { mode: 'transient', duration: 0.015, timeStep: 0.0001, maxIterations: 50 },
  }
}

function build555Monostable(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 20: 555 Timer Monostable',
    components: [
      { id: 'vcc', type: ComponentType.DcVoltageSource, label: 'VCC', position: { x: 100, y: 120 }, rotation: 270, properties: { voltage: '5' } },
      { id: 'trig', type: ComponentType.PulseSource, label: 'TRIG', position: { x: 100, y: 240 }, rotation: 270, properties: { amplitude: '5', frequency: '50', dutyCycle: 85 } },
      { id: 'r1', type: ComponentType.Resistor, label: 'Rt', position: { x: 240, y: 80 }, rotation: 90, properties: { resistance: '10 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'c1', type: ComponentType.Capacitor, label: 'Ct', position: { x: 240, y: 280 }, rotation: 90, properties: { capacitance: '1 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'u1', type: ComponentType.Timer555, label: 'U1', position: { x: 400, y: 200 }, rotation: 0, properties: { vcc: '5', mode: 'monostable' } },
      { id: 'rl', type: ComponentType.Resistor, label: 'RL', position: { x: 560, y: 240 }, rotation: 90, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 240, y: 380 }, rotation: 0, properties: {} },
    ],
    wires: [
      jw('w1', 'vcc', 't1', 'j_vcc'),
      jw('w2', 'r1', 't1', 'j_vcc'),
      jw('w3', 'u1', 't5', 'j_vcc'),
      jw('w4', 'u1', 't4', 'j_vcc'),
      w('w5', 'trig', 't1', 'u1', 't2'),
      jw('w6', 'r1', 't2', 'j_tim'),
      jw('w7', 'c1', 't1', 'j_tim'),
      jw('w8', 'u1', 't3', 'j_tim'),
      jw('w9', 'u1', 't6', 'j_tim'),
      w('w10', 'u1', 't7', 'rl', 't1'),
      jw('w11', 'vcc', 't2', 'j_gnd'),
      jw('w12', 'trig', 't2', 'j_gnd'),
      jw('w13', 'c1', 't2', 'j_gnd'),
      jw('w14', 'u1', 't1', 'j_gnd'),
      jw('w15', 'rl', 't2', 'j_gnd'),
      jw('w16', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_vcc', x: 240, y: 40 },
      { id: 'j_tim', x: 280, y: 200 },
      { id: 'j_gnd', x: 240, y: 340 },
    ],
    settings: { mode: 'transient', duration: 0.04, timeStep: 0.0002, maxIterations: 50 },
  }
}

function buildNotchFilter(): ExperimentDefinition['circuit'] {
  return {
    name: 'Exp 29: RLC Notch (Band-Stop) Filter',
    components: [
      { id: 'vin', type: ComponentType.SineSource, label: 'VAC', position: { x: 120, y: 200 }, rotation: 270, properties: { amplitude: '5', frequency: '159', offset: '0' } },
      { id: 'r1', type: ComponentType.Resistor, label: 'R1', position: { x: 260, y: 120 }, rotation: 0, properties: { resistance: '1 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'l1', type: ComponentType.Inductor, label: 'L1', position: { x: 400, y: 180 }, rotation: 90, properties: { inductance: '100 m', seriesResistance: '1' } },
      { id: 'c1', type: ComponentType.Capacitor, label: 'C1', position: { x: 400, y: 260 }, rotation: 90, properties: { capacitance: '10 µ', voltageRating: '25 V', initialVoltage: '0' } },
      { id: 'rl', type: ComponentType.Resistor, label: 'RL', position: { x: 540, y: 200 }, rotation: 90, properties: { resistance: '10 k', tolerance: '5%', powerRating: '0.25' } },
      { id: 'g1', type: ComponentType.Ground, label: 'GND', position: { x: 340, y: 360 }, rotation: 0, properties: {} },
    ],
    wires: [
      w('w1', 'vin', 't1', 'r1', 't1'),
      jw('w2', 'r1', 't2', 'j_out'),
      jw('w3', 'l1', 't1', 'j_out'),
      jw('w4', 'rl', 't1', 'j_out'),
      w('w5', 'l1', 't2', 'c1', 't1'),
      jw('w6', 'vin', 't2', 'j_gnd'),
      jw('w7', 'c1', 't2', 'j_gnd'),
      jw('w8', 'rl', 't2', 'j_gnd'),
      jw('w9', 'g1', 't1', 'j_gnd'),
    ],
    junctions: [
      { id: 'j_out', x: 400, y: 120 },
      { id: 'j_gnd', x: 340, y: 320 },
    ],
    settings: { mode: 'ac', duration: 0.04, timeStep: 0.0002, maxIterations: 50, acStartFreq: 10, acStopFreq: 10000, acPointsPerDecade: 20 },
  }
}

import { SAMPLE_CIRCUITS } from './sampleCircuits'

const bySample = (id: string) => structuredClone(SAMPLE_CIRCUITS.find(s => s.id === id)!.circuit)

export const PRACTICAL_EXPERIMENTS: ExperimentDefinition[] = [
  {
    id: 'exp_1_ohms_law',
    number: 1,
    name: "Ohm's Law",
    category: 'Basic Circuit Laws',
    aim: 'Verify the linear relationship between voltage, current, and resistance in a DC resistive circuit.',
    apparatus: ['DC Voltage Source (5 V)', 'Resistor (1 kΩ)', 'DC Ammeter', 'Ground reference'],
    theory: 'Ohm’s Law states that at constant temperature, current flowing through a conductor is directly proportional to the potential difference across it.',
    formula: 'V = I × R   ⇒   I = V / R',
    procedure: [
      'Load the Ohm’s Law circuit into the editor.',
      'Ensure DC analysis mode is selected and click Run Simulation.',
      'Observe the current measured by Ammeter A1 and branch current in R1.',
      'Vary V1 (e.g. 5 V, 10 V, 15 V) and verify I scales linearly.',
    ],
    expectedObservations: 'For V = 5 V and R = 1 kΩ, Ammeter reads 5.000 mA and power dissipated in R1 is 25.000 mW.',
    expectedResults: 'I = 5 mA, Req = 1 kΩ, P = 25 mW.',
    conclusion: "Ohm's Law (V = I × R) is verified accurately across varying source voltages and resistances.",
    circuit: buildOhmsLawCircuit(),
  },
  {
    id: 'exp_2_kvl',
    number: 2,
    name: "Kirchhoff's Voltage Law (KVL)",
    category: 'Basic Circuit Laws',
    aim: 'Verify that the algebraic sum of all voltages around any closed loop equals zero.',
    apparatus: ['DC Voltage Source (12 V)', 'Resistors: 1 kΩ, 2 kΩ, 3 kΩ', 'Ground'],
    theory: 'KVL is derived from conservation of energy: the total potential rise supplied by sources equals the sum of voltage drops around a closed loop.',
    formula: 'Σ V_loop = V_source − (V_R1 + V_R2 + V_R3) = 0',
    procedure: [
      'Load the 3-resistor series loop with 12 V supply.',
      'Run DC simulation and inspect node voltages N1, N2, N3.',
      'Calculate individual drops VR1, VR2, VR3 and verify their sum equals 12 V.',
    ],
    expectedObservations: 'Loop current = 2 mA; VR1 = 2 V, VR2 = 4 V, VR3 = 6 V; Sum = 12 V.',
    expectedResults: 'Σ V = 12 − (2 + 4 + 6) = 0 V.',
    conclusion: "Kirchhoff's Voltage Law is verified for a closed multi-resistor loop.",
    circuit: buildKvlCircuit(),
  },
  {
    id: 'exp_3_kcl',
    number: 3,
    name: "Kirchhoff's Current Law (KCL)",
    category: 'Basic Circuit Laws',
    aim: 'Verify that the algebraic sum of currents entering a junction equals the sum of currents leaving it.',
    apparatus: ['DC Voltage Source (10 V)', 'Resistors: 1 kΩ, 1 kΩ, 2 kΩ', 'Ground'],
    theory: 'KCL expresses conservation of electric charge at any electrical node: no net charge accumulates at a junction.',
    formula: 'Σ I_in = Σ I_out   ⇒   I_R1 = I_R2 + I_R3',
    procedure: [
      'Load the branching resistor network.',
      'Run DC simulation and read branch currents I(R1), I(R2), I(R3).',
      'Compare entering current I(R1) with the sum I(R2) + I(R3).',
    ],
    expectedObservations: 'Req_branch = (1k || 2k) = 666.7 Ω; Vnode = 4 V; I(R1) = 6 mA = 4 mA + 2 mA.',
    expectedResults: 'I_R1 = 6.000 mA, I_R2 = 4.000 mA, I_R3 = 2.000 mA.',
    conclusion: "Kirchhoff's Current Law is verified at the common junction.",
    circuit: buildKclCircuit(),
  },
  {
    id: 'exp_4_series_parallel',
    number: 4,
    name: 'Series and Parallel Resistors',
    category: 'Basic Circuit Laws',
    aim: 'Verify equivalent resistance formulas for series and parallel resistor combinations.',
    apparatus: ['DC Source (5 V)', 'Two 1 kΩ Resistors', 'Ground'],
    theory: 'Series resistors add directly (Req = R1 + R2), whereas parallel resistors share the same voltage so conductances add (1/Req = 1/R1 + 1/R2).',
    formula: 'Parallel: R_eq = (R1 × R2) / (R1 + R2)',
    procedure: [
      'Load the parallel resistor circuit (two 1 kΩ resistors across 5 V).',
      'Run DC simulation and check Equivalent Resistance and source current.',
      'Verify Req = 500 Ω and total current = 10 mA.',
    ],
    expectedObservations: 'Each 1 kΩ branch draws 5 mA; total source current is 10 mA.',
    expectedResults: 'Req = 500.000 Ω, I_total = 10.000 mA.',
    conclusion: 'Equivalent parallel resistance formula is experimentally verified.',
    circuit: buildParallelCircuit(),
  },
  {
    id: 'exp_5_rc_charging',
    number: 5,
    name: 'RC Charging and Discharging',
    category: 'Transient Analysis',
    aim: 'Measure the RC time constant τ = R × C during capacitor charging.',
    apparatus: ['DC Source (5 V)', 'Resistor (1 kΩ)', 'Capacitor (100 µF)', 'Oscilloscope'],
    theory: 'Capacitor voltage rises exponentially according to Vc(t) = V·(1 − e^(−t/τ)), reaching 63.2% of final value at t = τ.',
    formula: 'τ = R × C = 1 kΩ × 100 µF = 0.1 s',
    procedure: [
      'Load the RC circuit (Transient mode, duration 0.5 s).',
      'Run Simulation and open the Oscilloscope tab.',
      'Select the capacitor node and observe exponential charging toward 5 V.',
    ],
    expectedObservations: 'At t = 0.1 s (1τ), Vc reaches ~3.16 V (63.2% of 5 V); by 5τ = 0.5 s it reaches ~4.97 V.',
    expectedResults: 'τ = 0.100 s, Vc(τ) ≈ 3.16 V.',
    conclusion: 'Exponential RC charging behavior and time constant τ = RC are verified.',
    circuit: buildRcCircuit(),
  },
  {
    id: 'exp_6_rl_response',
    number: 6,
    name: 'RL Circuit Response',
    category: 'Transient Analysis',
    aim: 'Analyze transient current and inductor voltage in a series RL circuit driven by a square wave.',
    apparatus: ['Square Wave Source (5 V, 50 Hz)', 'Resistor (100 Ω)', 'Inductor (100 mH)'],
    theory: 'An inductor opposes sudden changes in current with time constant τ = L / R.',
    formula: 'τ = L / R = 100 mH / 100 Ω = 1 ms',
    procedure: [
      'Load the RL transient circuit.',
      'Run Simulation and inspect the inductor node voltage on the Oscilloscope.',
      'Observe positive and negative inductive voltage spikes on each square-wave transition.',
    ],
    expectedObservations: 'Inductor voltage jumps on each step edge and decays exponentially with τ = 1 ms.',
    expectedResults: 'τ = 1.000 ms, steady-state I_max = 50 mA.',
    conclusion: 'RL transient response and τ = L/R decay are confirmed.',
    circuit: buildRlCircuit(),
  },
  {
    id: 'exp_7_rlc_resonance',
    number: 7,
    name: 'RLC Resonance',
    category: 'Transient Analysis',
    aim: 'Observe series RLC response near resonant frequency f₀ = 1 / (2π√(LC)).',
    apparatus: ['Sine Source (5 V)', 'R = 100 Ω', 'L = 100 mH', 'C = 10 µF'],
    theory: 'At resonance, inductive and capacitive reactances cancel (XL = XC), minimizing total impedance to R and peaking current.',
    formula: 'f₀ = 1 / (2π√(LC)) ≈ 159.15 Hz',
    procedure: [
      'Load the series RLC circuit tuned to ~159 Hz.',
      'Run Transient simulation and compare input and capacitor node waveforms.',
      'Adjust source frequency above/below 159 Hz to observe resonance peaking.',
    ],
    expectedObservations: 'Maximum current and reactive voltage magnification occur near 159 Hz.',
    expectedResults: 'f₀ = 159.15 Hz, Q = (1/R)√(L/C) = 1.0.',
    conclusion: 'Series RLC resonance condition XL = XC at f₀ is verified.',
    circuit: buildRlcCircuit(),
  },
  {
    id: 'exp_8_half_wave_rectifier',
    number: 8,
    name: 'Half-Wave Rectifier',
    category: 'Diode Circuits',
    aim: 'Convert AC voltage into pulsating unidirectional DC using a single PN junction diode.',
    apparatus: ['AC Source (10 Vp, 50 Hz)', '1N4007 Diode', 'Load Resistor (1 kΩ)'],
    theory: 'During positive half-cycles the diode is forward biased (Vf ≈ 0.7 V); during negative half-cycles it blocks current.',
    formula: 'V_peak(out) = V_peak(in) − 0.7 V = 9.3 V',
    procedure: [
      'Load the half-wave rectifier circuit.',
      'Run Transient simulation for 40 ms (2 full 50 Hz cycles).',
      'Plot input (N1) and load (N2) on Oscilloscope Channels A and B.',
    ],
    expectedObservations: 'Positive half-cycles appear across RL clipped by ~0.7 V; negative half-cycles stay at 0 V.',
    expectedResults: 'Vout(peak) ≈ 9.3 V, ripple frequency = 50 Hz.',
    conclusion: 'Half-wave rectification using a PN diode is verified.',
    circuit: buildHalfWaveRectifier(),
  },
  {
    id: 'exp_9_full_wave_rectifier',
    number: 9,
    name: 'Full-Wave Rectifier',
    category: 'Diode Circuits',
    aim: 'Rectify both positive and negative half-cycles of an AC waveform using a center-tapped two-diode topology.',
    apparatus: ['Dual Anti-Phase AC Sources (10 Vp, 50 Hz)', 'Two 1N4007 Diodes', 'Load Resistor (1 kΩ)'],
    theory: 'D1 conducts on positive half-cycles while D2 conducts on negative half-cycles, producing unidirectional pulses at 2f.',
    formula: 'f_ripple = 2 × f_in = 100 Hz',
    procedure: [
      'Load the center-tap full-wave rectifier circuit.',
      'Run Transient simulation and inspect the load node on the Oscilloscope.',
    ],
    expectedObservations: 'Every half-cycle produces a positive 9.3 V peak pulse at 100 Hz.',
    expectedResults: 'Vout(peak) ≈ 9.3 V, f_ripple = 100 Hz.',
    conclusion: 'Full-wave rectification doubles ripple frequency and improves average DC output.',
    circuit: buildFullWaveRectifier(),
  },
  {
    id: 'exp_10_bridge_rectifier',
    number: 10,
    name: 'Bridge Rectifier',
    category: 'Diode Circuits',
    aim: 'Construct a 4-diode full-wave bridge rectifier without requiring a center-tapped transformer.',
    apparatus: ['AC Source (10 Vp, 50 Hz)', 'Four 1N4007 Diodes', 'Load Resistor (1 kΩ)'],
    theory: 'Two diagonally opposite diodes conduct in each half-cycle, dropping 2·Vf ≈ 1.4 V.',
    formula: 'V_peak(out) = V_peak(in) − 2·Vf ≈ 8.6 V',
    procedure: [
      'Load the bridge rectifier circuit.',
      'Run Transient simulation and examine load voltage waveform.',
    ],
    expectedObservations: 'Full-wave rectified output with peak near 8.6 V at 100 Hz ripple.',
    expectedResults: 'Vout(peak) ≈ 8.6 V, f_ripple = 100 Hz.',
    conclusion: 'Full-wave bridge rectification is verified.',
    circuit: bySample('sample_bridge_rectifier'),
  },
  {
    id: 'exp_11_zener_regulator',
    number: 11,
    name: 'Zener Diode Regulator',
    category: 'Diode Circuits',
    aim: 'Regulate load voltage at Vz = 5.1 V despite higher input supply voltage.',
    apparatus: ['DC Source (12 V)', 'Series Resistor (470 Ω)', '5.1 V Zener Diode', 'Load (1 kΩ)'],
    theory: 'When reverse biased beyond Vz, a Zener diode maintains nearly constant voltage across the parallel load.',
    formula: 'V_L ≈ V_Z = 5.1 V,   I_s = (V_in − V_Z) / R_s',
    procedure: [
      'Load the Zener regulator circuit.',
      'Run DC simulation and verify load node voltage stays clamped near 5.1 V.',
      'Increase Vin from 12 V to 15 V and verify load voltage regulation.',
    ],
    expectedObservations: 'Output node stays regulated around 5.1 V across load.',
    expectedResults: 'Vout ≈ 5.1 V.',
    conclusion: 'Zener reverse-breakdown voltage regulation is verified.',
    circuit: buildZenerRegulator(),
  },
  {
    id: 'exp_12_ce_amplifier',
    number: 12,
    name: 'Common Emitter Amplifier',
    category: 'Transistor Circuits',
    aim: 'Analyze DC Q-point biasing and amplification of an NPN Common Emitter stage.',
    apparatus: ['12 V DC Supply', '2N2222 NPN BJT', 'Biasing & Load Resistors'],
    theory: 'Voltage-divider bias stabilizes base voltage, establishing collector current IC ≈ β·IB and active-region operation.',
    formula: 'A_v ≈ −R_C / R_E',
    procedure: [
      'Load the Common Emitter amplifier.',
      'Run DC simulation and inspect Base, Emitter, and Collector node voltages.',
      'Verify VBE ≈ 0.7 V and VCE > 0.3 V (active region).',
    ],
    expectedObservations: 'VB ≈ 2.0 V, VE ≈ 1.3 V, IE ≈ 1.3 mA, VC ≈ 9.1 V.',
    expectedResults: 'Q-point lies cleanly in the forward-active region.',
    conclusion: 'Common emitter voltage-divider biasing and Q-point stability are verified.',
    circuit: bySample('sample_ce_amp'),
  },
  {
    id: 'exp_13_cb_amplifier',
    number: 13,
    name: 'Common Base Amplifier',
    category: 'Transistor Circuits',
    aim: 'Study DC biasing and non-inverting operation of a Common Base BJT configuration.',
    apparatus: ['12 V DC Supply', 'NPN BJT (2N2222)', 'Bias Resistors'],
    theory: 'In Common Base mode the base is AC-grounded, input is applied to emitter, and output is taken at collector (current gain α ≈ 1).',
    formula: 'α = β / (β + 1) ≈ 0.99',
    procedure: [
      'Load the Common Base bias configuration.',
      'Run DC operating point simulation and verify collector vs emitter currents.',
    ],
    expectedObservations: 'IC closely matches IE (α ≈ 0.99) with active-region VCB > 0.',
    expectedResults: 'α ≈ 0.99, active-region Q-point confirmed.',
    conclusion: 'Common Base DC operating point and near-unity current transfer are verified.',
    circuit: buildCommonBaseAmp(),
  },
  {
    id: 'exp_14_cc_amplifier',
    number: 14,
    name: 'Common Collector (Emitter Follower)',
    category: 'Transistor Circuits',
    aim: 'Verify unity voltage buffering (Vout ≈ Vin − 0.7 V) in an Emitter Follower.',
    apparatus: ['10 V Supply', 'NPN BJT (2N2222)', 'Emitter Load Resistor (1 kΩ)'],
    theory: 'Common Collector provides high input impedance, low output impedance, and voltage gain Av ≈ 1.',
    formula: 'V_E = V_B − V_BE(on) ≈ 3.7 − 0.7 = 3.0 V',
    procedure: [
      'Load the Emitter Follower circuit.',
      'Run DC simulation to confirm VE tracks VB with ~0.7 V drop.',
    ],
    expectedObservations: 'Emitter node sits near 3.0 V for a 3.7 V base input.',
    expectedResults: 'V_BE ≈ 0.7 V, Av ≈ 1.',
    conclusion: 'Emitter follower voltage tracking is verified.',
    circuit: buildEmitterFollower(),
  },
  {
    id: 'exp_15_opamp_inverting',
    number: 15,
    name: 'Op-Amp Inverting Amplifier',
    category: 'Op-Amp Circuits',
    aim: 'Verify closed-loop inverting gain Av = −Rf / Rin.',
    apparatus: ['Op-Amp', 'Rin = 1 kΩ', 'Rf = 10 kΩ', '1 V DC Input'],
    theory: 'Virtual ground at the inverting terminal forces current Vin/Rin through Rf, yielding Vout = −(Rf/Rin)·Vin.',
    formula: 'A_v = −R_f / R_in = −10',
    procedure: [
      'Load the inverting op-amp circuit.',
      'Run DC simulation and verify output node voltage equals −10.000 V and inverting node is ~0 V.',
    ],
    expectedObservations: 'Vout = −10.000 V for Vin = +1 V; inverting pin is at virtual ground (~0 V).',
    expectedResults: 'Vout = −10.000 V, Gain = −10.00.',
    conclusion: 'Virtual ground principle and inverting gain formula Av = −Rf/Rin are verified.',
    circuit: bySample('sample_opamp_inverting'),
  },
  {
    id: 'exp_16_opamp_non_inverting',
    number: 16,
    name: 'Op-Amp Non-Inverting Amplifier',
    category: 'Op-Amp Circuits',
    aim: 'Verify non-inverting closed-loop gain Av = 1 + Rf / R1.',
    apparatus: ['Op-Amp', 'R1 = 1 kΩ', 'Rf = 9 kΩ', '1 V DC Input'],
    theory: 'Negative feedback equates V− to V+ = Vin, producing Vout = Vin·(1 + Rf/R1).',
    formula: 'A_v = 1 + R_f / R_1 = 10',
    procedure: [
      'Load the non-inverting op-amp circuit.',
      'Run DC simulation and observe Vout = +10.000 V for Vin = 1 V.',
    ],
    expectedObservations: 'Vout = +10.000 V; V− follows Vin = 1.000 V.',
    expectedResults: 'Vout = +10.000 V, Gain = +10.00.',
    conclusion: 'Non-inverting amplifier gain formula Av = 1 + Rf/R1 is verified.',
    circuit: buildOpAmpNonInverting(),
  },
  {
    id: 'exp_17_opamp_integrator',
    number: 17,
    name: 'Op-Amp Integrator',
    category: 'Op-Amp Circuits',
    aim: 'Observe integration of a square/step signal into a triangular/ramp waveform.',
    apparatus: ['Op-Amp', 'Input Resistor', 'Feedback Capacitor', 'Square Source'],
    theory: 'With feedback capacitor Cf, output voltage is proportional to the negative time integral of input voltage.',
    formula: 'V_out(t) = −(1 / R·C) ∫ V_in(t) dt',
    procedure: [
      'Load the RC/Op-Amp integrator network.',
      'Run Transient simulation and observe ramp integration on the Oscilloscope.',
    ],
    expectedObservations: 'Square input integrates into linear triangular/ramp segments.',
    expectedResults: 'Slope = −Vin / (Rin·Cf).',
    conclusion: 'Analog integration behavior is demonstrated.',
    circuit: buildOpAmpIntegrator(),
  },
  {
    id: 'exp_18_opamp_differentiator',
    number: 18,
    name: 'Op-Amp Differentiator',
    category: 'Op-Amp Circuits',
    aim: 'Observe Op-Amp differentiation converting a triangle wave into a square wave.',
    apparatus: ['Op-Amp', 'Input Capacitor (100 nF)', 'Feedback Resistor (10 kΩ)', 'Triangle Source'],
    theory: 'Current through input capacitor C·dVin/dt produces an output proportional to the negative derivative of input.',
    formula: 'V_out(t) = −R_f·C_in · (dV_in / dt)',
    procedure: [
      'Load the Op-Amp Differentiator circuit.',
      'Run Transient simulation and view triangle-to-square conversion on the Oscilloscope.',
    ],
    expectedObservations: 'Linear triangle slopes differentiate into constant-level square pulses.',
    expectedResults: 'Output amplitude ∝ Rf·Cin·(dVin/dt).',
    conclusion: 'Op-Amp differentiator behavior is verified.',
    circuit: buildOpAmpDifferentiator(),
  },
  {
    id: 'exp_19_555_astable',
    number: 19,
    name: '555 Timer Astable',
    category: 'Analog ICs',
    aim: 'Generate a free-running square wave oscillation using the 555 Timer IC.',
    apparatus: ['555 Timer IC', 'R1 = 1 kΩ', 'R2 = 4.7 kΩ', 'C1 = 1 µF', '5 V Supply'],
    theory: 'Capacitor C1 charges through R1+R2 to 2/3 Vcc and discharges through R2 to 1/3 Vcc repeatedly.',
    formula: 'f = 1.44 / ((R1 + 2·R2) · C1) ≈ 138 Hz',
    procedure: [
      'Load the 555 Timer Astable circuit.',
      'Run Transient simulation (30 ms) and open the Oscilloscope.',
      'Observe the rectangular output pulse train and sawtooth capacitor voltage.',
    ],
    expectedObservations: 'Output toggles cleanly between ~0 V and ~4.5 V; capacitor oscillates between 1.67 V and 3.33 V.',
    expectedResults: 'Continuous oscillation near ~138 Hz.',
    conclusion: '555 Timer astable multivibrator operation is verified.',
    circuit: bySample('sample_555_astable'),
  },
  {
    id: 'exp_20_555_monostable',
    number: 20,
    name: '555 Timer Monostable',
    category: 'Analog ICs',
    aim: 'Study 555 Timer one-shot pulse generation triggered when TRIG < 1/3 Vcc.',
    apparatus: ['555 Timer IC', 'Timing R & C', '5 V Supply'],
    theory: 'A negative trigger pulse sets the internal flip-flop high for duration T = 1.1 · R · C until threshold reaches 2/3 Vcc.',
    formula: 'T_pulse = 1.1 × R × C',
    procedure: [
      'Load the 555 Timer circuit and switch Timer mode property to monostable.',
      'Run Transient simulation and observe timing capacitor and output pulse.',
    ],
    expectedObservations: 'Output produces timed high pulse governed by Rt and Ct.',
    expectedResults: 'Pulse width T ≈ 1.1·Rt·Ct = 11 ms.',
    conclusion: '555 Timer monostable pulse timing principle is demonstrated.',
    circuit: build555Monostable(),
  },
  {
    id: 'exp_21_logic_gates',
    number: 21,
    name: 'Logic Gates',
    category: 'Digital Electronics',
    aim: 'Verify truth tables for AND, OR, NOT, NAND, NOR, XOR, and XNOR gates.',
    apparatus: ['Logic Inputs A & B', 'AND, OR, XOR Gates', 'Logic Outputs'],
    theory: 'Combinational logic gates implement fundamental Boolean algebra operations on binary 0/1 levels.',
    formula: 'AND: A·B,   OR: A+B,   XOR: A⊕B',
    procedure: [
      'Load the Logic Gates circuit (Digital mode).',
      'Toggle inputs A and B in Properties or directly on canvas.',
      'Run Simulation and view the auto-generated Truth Table in the bottom panel.',
    ],
    expectedObservations: 'All 4 input combinations (00, 01, 10, 11) produce exact Boolean outputs.',
    expectedResults: 'Truth table matches 74HC08, 74HC32, 74HC86 specifications.',
    conclusion: 'Fundamental logic gate Boolean identities are verified.',
    circuit: buildLogicGatesExp(),
  },
  {
    id: 'exp_22_half_adder',
    number: 22,
    name: 'Half Adder',
    category: 'Digital Electronics',
    aim: 'Design and verify a 1-bit Half Adder producing Sum and Carry.',
    apparatus: ['2 Logic Inputs (A, B)', 'XOR Gate', 'AND Gate', '2 Logic Outputs'],
    theory: 'Half Adder adds two single bits without carry-in: Sum = A ⊕ B and Carry = A · B.',
    formula: 'SUM = A ⊕ B,   CARRY = A · B',
    procedure: [
      'Load the Half Adder circuit.',
      'Run Digital simulation and check the full 4-row Truth Table.',
    ],
    expectedObservations: '0+0→00, 0+1→01, 1+0→01, 1+1→10 (Carry=1, Sum=0).',
    expectedResults: 'All 4 rows match binary addition.',
    conclusion: 'Half Adder combinational logic is verified.',
    circuit: bySample('sample_half_adder'),
  },
  {
    id: 'exp_23_full_adder',
    number: 23,
    name: 'Full Adder',
    category: 'Digital Electronics',
    aim: 'Verify 3-input 1-bit Full Adder (A, B, Cin → Sum, Cout).',
    apparatus: ['3 Logic Inputs', '2 XOR Gates', '2 AND Gates', '1 OR Gate', '2 Logic Outputs'],
    theory: 'Full Adder extends Half Adder with Carry-in Cin.',
    formula: 'SUM = A ⊕ B ⊕ Cin,   COUT = (A·B) + Cin·(A ⊕ B)',
    procedure: [
      'Load the Full Adder circuit.',
      'Run Digital simulation and verify all 8 rows of the Truth Table.',
    ],
    expectedObservations: 'For A=1, B=1, Cin=1 → SUM=1, COUT=1.',
    expectedResults: 'All 8 input combinations verified accurately.',
    conclusion: 'Full Adder arithmetic circuit is verified.',
    circuit: bySample('sample_full_adder'),
  },
  {
    id: 'exp_24_flip_flops',
    number: 24,
    name: 'Flip-Flops (D, JK, SR, T)',
    category: 'Sequential Logic',
    aim: 'Observe edge-triggered memory storage in D and JK flip-flops.',
    apparatus: ['Logic Input D', 'Clock Source', 'D Flip-Flop', 'Logic Outputs Q & Q̅'],
    theory: 'A positive-edge-triggered D flip-flop samples D on each 0→1 clock transition and holds Q until the next rising edge.',
    formula: 'Q(t+1) = D (on ↑CLK)',
    procedure: [
      'Load the Flip-Flop circuit.',
      'Set D = 1, click Step Clock in Digital mode, and observe Q = 1, Q̅ = 0.',
      'Set D = 0, click Step Clock, and observe Q transitions to 0.',
    ],
    expectedObservations: 'Output Q only updates on rising clock edges and remains complementary to Q̅.',
    expectedResults: '1-bit clocked memory behavior verified.',
    conclusion: 'Edge-triggered flip-flop operation is verified.',
    circuit: buildFlipFlopsExp(),
  },
  {
    id: 'exp_25_counters',
    number: 25,
    name: 'Binary Counters',
    category: 'Sequential Logic',
    aim: 'Simulate a 4-bit synchronous binary up-counter (0000 to 1111).',
    apparatus: ['Clock Source', 'Reset Input', '4-Bit Counter IC', '4 Logic Outputs (Q0–Q3)'],
    theory: 'Each rising clock pulse increments the stored binary count modulo 16 until RESET goes HIGH.',
    formula: 'Count(n+1) = (Count(n) + 1) mod 16',
    procedure: [
      'Load the 4-bit Binary Counter circuit.',
      'Repeatedly click Step Clock in the bottom Digital panel or Toolbar.',
      'Observe Q3 Q2 Q1 Q0 increment in binary: 0000, 0001, 0010, 0011...',
    ],
    expectedObservations: 'Outputs count cleanly through 0–15 and wrap back to 0.',
    expectedResults: 'Modulo-16 binary counting verified.',
    conclusion: 'Synchronous 4-bit binary counter operation is verified.',
    circuit: bySample('sample_counter'),
  },
  {
    id: 'exp_26_low_pass_filter',
    number: 26,
    name: 'Low-Pass Filter',
    category: 'Filters',
    aim: 'Attenuate frequencies above cutoff fc = 1/(2πRC) while passing low frequencies.',
    apparatus: ['Sine Source', 'Resistor (1 kΩ)', 'Capacitor (1 µF)'],
    theory: 'Capacitive reactance Xc = 1/(2πfC) decreases at high frequencies, shunting high-frequency signals to ground.',
    formula: 'f_c = 1 / (2πRC) ≈ 159.15 Hz',
    procedure: [
      'Load the RC Low-Pass Filter.',
      'Run Transient simulation at 50 Hz (passband) and 2 kHz (stopband) and compare output amplitude.',
    ],
    expectedObservations: 'Amplitude drops by −3 dB (0.707×) at fc and −20 dB/decade above fc in the AC Bode Plot.',
    expectedResults: 'fc ≈ 159 Hz verified.',
    conclusion: 'First-order RC low-pass filtering is verified.',
    circuit: {
      ...bySample('sample_rc_lpf'),
      settings: { mode: 'ac', duration: 0.02, timeStep: 0.0001, maxIterations: 50, acStartFreq: 10, acStopFreq: 100000, acPointsPerDecade: 20 },
    },
  },
  {
    id: 'exp_27_high_pass_filter',
    number: 27,
    name: 'High-Pass Filter',
    category: 'Filters',
    aim: 'Block DC and low frequencies while passing frequencies above cutoff fc.',
    apparatus: ['Sine Source', 'Capacitor (1 µF)', 'Resistor (1 kΩ)'],
    theory: 'Series capacitor blocks DC (Xc → ∞) and passes signals above fc = 1/(2πRC).',
    formula: 'f_c = 1 / (2πRC) ≈ 159.15 Hz',
    procedure: [
      'Load the RC High-Pass Filter.',
      'Run AC Sweep to view the +20 dB/decade stopband slope and passband above 159 Hz.',
    ],
    expectedObservations: 'High-frequency signals pass across R1 with 0 dB gain above fc.',
    expectedResults: 'fc ≈ 159 Hz verified.',
    conclusion: 'First-order RC high-pass filtering is verified.',
    circuit: {
      ...bySample('sample_rc_hpf'),
      settings: { mode: 'ac', duration: 0.01, timeStep: 0.00005, maxIterations: 50, acStartFreq: 10, acStopFreq: 100000, acPointsPerDecade: 20 },
    },
  },
  {
    id: 'exp_28_band_pass_filter',
    number: 28,
    name: 'Band-Pass Filter',
    category: 'Filters',
    aim: 'Pass an intermediate frequency band by cascading a High-Pass and Low-Pass stage.',
    apparatus: ['Sine Source', 'C1 = 1 µF', 'R1 = 1 kΩ', 'R2 = 1 kΩ', 'C2 = 100 nF'],
    theory: 'Cascading HPF (fL ≈ 159 Hz) and LPF (fH ≈ 1.59 kHz) passes signals centered around √(fL·fH) ≈ 503 Hz.',
    formula: 'f_L = 1/(2πR₁C₁) ≈ 159 Hz,   f_H = 1/(2πR₂C₂) ≈ 1.59 kHz',
    procedure: [
      'Load the Band-Pass Filter circuit.',
      'Run AC Sweep and inspect the Bode Plot passband around 500 Hz.',
    ],
    expectedObservations: 'Signals near 500 Hz peak while very low and very high frequencies attenuate.',
    expectedResults: 'Passband ~160 Hz – 1.6 kHz verified.',
    conclusion: 'Cascaded RC band-pass filtering is verified.',
    circuit: {
      ...buildBandPassFilter(),
      settings: { mode: 'ac', duration: 0.02, timeStep: 0.0001, maxIterations: 50, acStartFreq: 10, acStopFreq: 100000, acPointsPerDecade: 20 },
    },
  },
  {
    id: 'exp_29_notch_filter',
    number: 29,
    name: 'Notch (Band-Stop) Filter',
    category: 'Filters',
    aim: 'Reject a narrow frequency band around series LC resonance.',
    apparatus: ['Sine Source', 'R1 = 1 kΩ', 'L1 = 100 mH', 'C1 = 10 µF', 'Load = 10 kΩ'],
    theory: 'At resonant frequency f₀, the shunt series-LC branch exhibits near-zero impedance, shunting that frequency to ground.',
    formula: 'f_notch = 1 / (2π√(LC)) ≈ 159.15 Hz',
    procedure: [
      'Load the RLC Notch Filter circuit.',
      'Run AC Sweep and observe the sharp attenuation notch at ~159 Hz on the Bode Plot.',
    ],
    expectedObservations: 'Sharp attenuation dip centered at ~159 Hz with 0 dB passband elsewhere.',
    expectedResults: 'f_notch ≈ 159 Hz.',
    conclusion: 'Resonant band-stop notch filtering is verified.',
    circuit: buildNotchFilter(),
  },
  {
    id: 'exp_30_transistor_switching',
    number: 30,
    name: 'Transistor Switching',
    category: 'Transistor Circuits',
    aim: 'Drive an LED load using an NPN BJT operating as a saturated low-side switch.',
    apparatus: ['5 V Supply', '2N2222 NPN BJT', 'Base Resistor (10 kΩ)', 'Collector Resistor (300 Ω)', 'Green LED'],
    theory: 'When base input is 5 V, base current drives the BJT into saturation (VCE ≈ 0.2 V), turning the LED ON.',
    formula: 'I_B = (V_in − 0.7) / R_B ≈ 0.43 mA,   I_C ≈ (5 − 2.0 − 0.2) / 300 ≈ 9.3 mA',
    procedure: [
      'Load the Transistor Switching circuit.',
      'Run DC simulation with VBB = 5 V (LED ON), then change VBB to 0 V (LED OFF).',
    ],
    expectedObservations: 'With VBB = 5 V, LED current is ~9–10 mA and VCE < 0.3 V; with VBB = 0 V, IC drops to 0.',
    expectedResults: 'Saturation switching verified.',
    conclusion: 'BJT saturation and cutoff switching operation is verified.',
    circuit: buildTransistorSwitch(),
  },
]
