export type NodeId = string
export type ComponentId = string
export type TerminalId = string
export type JunctionId = string

export enum ComponentCategory {
  Passive = 'Passive',
  Semiconductor = 'Semiconductor',
  Sources = 'Sources',
  AnalogIC = 'Analog IC',
  Digital = 'Digital',
  Instruments = 'Instruments',
}

export enum ComponentType {
  // Passive
  Resistor = 'resistor',
  VariableResistor = 'variable_resistor',
  Potentiometer = 'potentiometer',
  Capacitor = 'capacitor',
  VariableCapacitor = 'variable_capacitor',
  PolarizedCapacitor = 'polarized_capacitor',
  Inductor = 'inductor',
  Transformer = 'transformer',
  Crystal = 'crystal',
  Fuse = 'fuse',
  Switch = 'switch',
  PushButton = 'push_button',

  // Semiconductor
  PNJunctionDiode = 'pn_junction_diode',
  ZenerDiode = 'zener_diode',
  SchottkyDiode = 'schottky_diode',
  LED = 'led',
  Photodiode = 'photodiode',
  NPNTransistor = 'npn_transistor',
  PNPTransistor = 'pnp_transistor',
  NMOS = 'nmos',
  PMOS = 'pmos',
  JFET = 'jfet',
  SCR = 'scr',
  TRIAC = 'triac',
  SolarCell = 'solar_cell',

  // Sources
  DcVoltageSource = 'dc_voltage_source',
  AcVoltageSource = 'ac_voltage_source',
  Battery = 'battery',
  CurrentSource = 'current_source',
  PulseSource = 'pulse_source',
  SineSource = 'sine_source',
  SquareSource = 'square_source',
  TriangleSource = 'triangle_source',
  ClockSource = 'clock_source',
  Ground = 'ground',

  // Analog ICs
  OperationalAmplifier = 'operational_amplifier',
  Comparator = 'comparator',
  Timer555 = '555_timer',
  VoltageRegulator7805 = '7805_regulator',
  VoltageRegulator7812 = '7812_regulator',
  VoltageRegulator7912 = '7912_regulator',
  LM317 = 'lm317_adjustable_regulator',

  // Digital
  AndGate = 'and_gate',
  OrGate = 'or_gate',
  NotGate = 'not_gate',
  NandGate = 'nand_gate',
  NorGate = 'nor_gate',
  XorGate = 'xor_gate',
  XnorGate = 'xnor_gate',
  Multiplexer = 'multiplexer',
  Demultiplexer = 'demultiplexer',
  Encoder = 'encoder',
  Decoder = 'decoder',
  SrLatch = 'sr_latch',
  DFlipFlop = 'd_flip_flop',
  JkFlipFlop = 'jk_flip_flop',
  TFlipFlop = 't_flip_flop',
  Counter = 'counter',
  ShiftRegister = 'shift_register',
  LogicInput = 'logic_input',
  LogicOutput = 'logic_output',

  // Instruments
  Voltmeter = 'voltmeter',
  Ammeter = 'ammeter',
  Dmm = 'digital_multimeter',
  Oscilloscope = 'oscilloscope',
  FunctionGenerator = 'function_generator',
  FrequencyCounter = 'frequency_counter',
  Wattmeter = 'wattmeter',
}

export interface TerminalSpec {
  id: string
  name: string
  label: string
  type: 'input' | 'output' | 'bidirectional' | 'power'
  /** Local offset relative to component center (px, multiple of 20) */
  dx: number
  dy: number
}

export type PropertyFieldType = 'engineering' | 'number' | 'text' | 'select' | 'boolean'

export interface PropertySchemaItem {
  key: string
  label: string
  type: PropertyFieldType
  unit?: string
  min?: number
  max?: number
  options?: string[]
  placeholder?: string
  description?: string
}

export interface ComponentSpec {
  id: ComponentType
  name: string
  category: ComponentCategory
  symbol: string
  width: number
  height: number
  terminals: TerminalSpec[]
  defaultProperties: Record<string, string | number | boolean>
  propertySchema: PropertySchemaItem[]
  simulationModel: string
  description: string
}

export interface ComponentInstance {
  id: ComponentId
  type: ComponentType
  label: string
  position: { x: number; y: number }
  rotation: number // 0, 90, 180, 270
  properties: Record<string, string | number | boolean>
}

export interface WireEndpoint {
  kind: 'terminal' | 'junction'
  componentId?: ComponentId
  terminalId?: string
  junctionId?: JunctionId
}

export interface Wire {
  id: string
  from: WireEndpoint
  to: WireEndpoint
  waypoints?: { x: number; y: number }[]
}

export interface WireJunction {
  id: JunctionId
  x: number
  y: number
}

export interface ElectricalNode {
  id: NodeId
  name: string
  isGround: boolean
  endpoints: string[] // serialized endpoint keys: `${compId}:${termId}` or `j:${junctionId}`
  componentIds: ComponentId[]
}

export type AnalysisMode = 'dc' | 'transient' | 'ac' | 'digital'

export interface SimulationSettings {
  mode: AnalysisMode
  duration: number // transient duration in seconds
  timeStep: number // transient step in seconds
  maxIterations: number
  acStartFreq?: number
  acStopFreq?: number
  acPointsPerDecade?: number
}

export interface AcSweepSample {
  frequency: number
  nodeMagnitudes: Record<NodeId, number>
  nodeDb: Record<NodeId, number>
  nodePhasesDeg: Record<NodeId, number>
}

export interface TransientSample {
  time: number
  nodeVoltages: Record<NodeId, number>
  branchCurrents: Record<ComponentId, number>
}

export interface DigitalSimulationResult {
  nodeStates: Record<NodeId, 0 | 1>
  componentOutputs: Record<ComponentId, Record<string, 0 | 1>>
  clockCycle: number
  truthTable?: {
    inputs: string[]
    outputs: string[]
    rows: number[][]
  }
  warnings: string[]
}

export interface SimulationResult {
  mode: AnalysisMode
  nodes: ElectricalNode[]
  nodeVoltages: Record<NodeId, number>
  terminalNodeMap: Record<string, NodeId> // `${compId}:${termId}` -> NodeId
  branchCurrents: Record<ComponentId, number>
  branchVoltages: Record<ComponentId, number>
  componentPower: Record<ComponentId, number>
  equivalentResistance?: number
  totalSourcePower?: number
  transientData?: TransientSample[]
  acSweepData?: AcSweepSample[]
  digitalResult?: DigitalSimulationResult
  instrumentReadings: Record<ComponentId, string>
  warnings: string[]
  logs: string[]
  timestamp: number
}

export interface CircuitDocument {
  name: string
  components: ComponentInstance[]
  wires: Wire[]
  junctions: WireJunction[]
  settings: SimulationSettings
}

export interface ExperimentDefinition {
  id: string
  number: number
  name: string
  category: string
  aim: string
  apparatus: string[]
  theory: string
  formula: string
  procedure: string[]
  expectedObservations: string
  expectedResults: string
  conclusion: string
  circuit: CircuitDocument
}

export interface SampleCircuitDefinition {
  id: string
  name: string
  category: string
  description: string
  circuit: CircuitDocument
}
