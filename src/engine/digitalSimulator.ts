import {
  ComponentInstance,
  ComponentType,
  DigitalSimulationResult,
  NodeId,
  SimulationResult,
  Wire,
  WireJunction,
} from '../types/circuit'
import { buildNodeGraph } from './nodeGraph'

export interface SequentialMemory {
  flipFlopStates: Record<string, 0 | 1>
  counterValues: Record<string, number>
  shiftRegisters: Record<string, (0 | 1)[]>
  prevClocks: Record<string, 0 | 1>
}

export function createEmptySequentialMemory(): SequentialMemory {
  return {
    flipFlopStates: {},
    counterValues: {},
    shiftRegisters: {},
    prevClocks: {},
  }
}

const DIGITAL_GATE_TYPES = new Set<ComponentType>([
  ComponentType.AndGate,
  ComponentType.OrGate,
  ComponentType.NotGate,
  ComponentType.NandGate,
  ComponentType.NorGate,
  ComponentType.XorGate,
  ComponentType.XnorGate,
  ComponentType.Multiplexer,
  ComponentType.Demultiplexer,
  ComponentType.Encoder,
  ComponentType.Decoder,
  ComponentType.SrLatch,
  ComponentType.DFlipFlop,
  ComponentType.JkFlipFlop,
  ComponentType.TFlipFlop,
  ComponentType.Counter,
  ComponentType.ShiftRegister,
  ComponentType.LogicInput,
  ComponentType.LogicOutput,
  ComponentType.ClockSource,
])

export function isDigitalCircuit(components: ComponentInstance[]): boolean {
  return components.some(c => DIGITAL_GATE_TYPES.has(c.type))
}

function evaluateDigitalPass(
  components: ComponentInstance[],
  terminalNodeMap: Record<string, NodeId>,
  memory: SequentialMemory,
  clockEdge: boolean
): {
  nodeStates: Record<NodeId, 0 | 1>
  componentOutputs: Record<string, Record<string, 0 | 1>>
} {
  const nodeStates: Record<NodeId, 0 | 1> = { GND: 0 }
  const componentOutputs: Record<string, Record<string, 0 | 1>> = {}

  const readNode = (compId: string, termId: string): 0 | 1 => {
    const nId = terminalNodeMap[`${compId}:${termId}`]
    return nId ? nodeStates[nId] ?? 0 : 0
  }

  const writeNode = (compId: string, termId: string, val: 0 | 1) => {
    const nId = terminalNodeMap[`${compId}:${termId}`]
    if (nId && nId !== 'GND') {
      nodeStates[nId] = val
    }
    if (!componentOutputs[compId]) componentOutputs[compId] = {}
    componentOutputs[compId][termId] = val
  }

  // Initialize sequential outputs from memory
  for (const comp of components) {
    if (
      comp.type === ComponentType.SrLatch ||
      comp.type === ComponentType.DFlipFlop ||
      comp.type === ComponentType.JkFlipFlop ||
      comp.type === ComponentType.TFlipFlop
    ) {
      if (memory.flipFlopStates[comp.id] === undefined) {
        memory.flipFlopStates[comp.id] = String(comp.properties.qState) === '1' ? 1 : 0
      }
    } else if (comp.type === ComponentType.Counter) {
      if (memory.counterValues[comp.id] === undefined) {
        memory.counterValues[comp.id] = Number(comp.properties.count) || 0
      }
    } else if (comp.type === ComponentType.ShiftRegister) {
      if (memory.shiftRegisters[comp.id] === undefined) {
        const bitsStr = String(comp.properties.bits || '0000').padStart(4, '0')
        memory.shiftRegisters[comp.id] = bitsStr
          .slice(0, 4)
          .split('')
          .map(ch => (ch === '1' ? 1 : 0))
      }
    }
  }

  // Iterative propagation to fixed point (handles arbitrary combinational depth)
  for (let pass = 0; pass < Math.max(8, components.length * 2); pass++) {
    for (const comp of components) {
      switch (comp.type) {
        case ComponentType.LogicInput: {
          const val: 0 | 1 = String(comp.properties.state) === '1' ? 1 : 0
          writeNode(comp.id, 't1', val)
          break
        }
        case ComponentType.ClockSource: {
          const val: 0 | 1 = String(comp.properties.state) === '1' ? 1 : 0
          writeNode(comp.id, 't1', val)
          break
        }
        case ComponentType.AndGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a && b ? 1 : 0)
          break
        }
        case ComponentType.OrGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a || b ? 1 : 0)
          break
        }
        case ComponentType.NotGate: {
          const a = readNode(comp.id, 't1')
          writeNode(comp.id, 't2', a ? 0 : 1)
          break
        }
        case ComponentType.NandGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a && b ? 0 : 1)
          break
        }
        case ComponentType.NorGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a || b ? 0 : 1)
          break
        }
        case ComponentType.XorGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a ^ b ? 1 : 0)
          break
        }
        case ComponentType.XnorGate: {
          const a = readNode(comp.id, 't1')
          const b = readNode(comp.id, 't2')
          writeNode(comp.id, 't3', a ^ b ? 0 : 1)
          break
        }
        case ComponentType.Multiplexer: {
          const d = [
            readNode(comp.id, 't1'),
            readNode(comp.id, 't2'),
            readNode(comp.id, 't3'),
            readNode(comp.id, 't4'),
          ]
          const sel = readNode(comp.id, 't5') + readNode(comp.id, 't6') * 2
          writeNode(comp.id, 't7', d[sel] ?? 0)
          break
        }
        case ComponentType.Demultiplexer: {
          const din = readNode(comp.id, 't1')
          const sel = readNode(comp.id, 't2') + readNode(comp.id, 't3') * 2
          writeNode(comp.id, 't4', sel === 0 ? din : 0)
          writeNode(comp.id, 't5', sel === 1 ? din : 0)
          writeNode(comp.id, 't6', sel === 2 ? din : 0)
          writeNode(comp.id, 't7', sel === 3 ? din : 0)
          break
        }
        case ComponentType.Encoder: {
          const d3 = readNode(comp.id, 't4')
          const d2 = readNode(comp.id, 't3')
          const d1 = readNode(comp.id, 't2')
          let code = 0
          if (d3) code = 3
          else if (d2) code = 2
          else if (d1) code = 1
          writeNode(comp.id, 't5', (code & 1) as 0 | 1)
          writeNode(comp.id, 't6', ((code >> 1) & 1) as 0 | 1)
          break
        }
        case ComponentType.Decoder: {
          const code = readNode(comp.id, 't1') + readNode(comp.id, 't2') * 2
          writeNode(comp.id, 't3', code === 0 ? 1 : 0)
          writeNode(comp.id, 't4', code === 1 ? 1 : 0)
          writeNode(comp.id, 't5', code === 2 ? 1 : 0)
          writeNode(comp.id, 't6', code === 3 ? 1 : 0)
          break
        }
        case ComponentType.SrLatch: {
          const s = readNode(comp.id, 't1')
          const r = readNode(comp.id, 't2')
          let q = memory.flipFlopStates[comp.id] ?? 0
          if (s === 1 && r === 0) q = 1
          else if (s === 0 && r === 1) q = 0
          memory.flipFlopStates[comp.id] = q
          writeNode(comp.id, 't3', q)
          writeNode(comp.id, 't4', q ? 0 : 1)
          break
        }
        case ComponentType.DFlipFlop: {
          const q = memory.flipFlopStates[comp.id] ?? 0
          writeNode(comp.id, 't3', q)
          writeNode(comp.id, 't4', q ? 0 : 1)
          break
        }
        case ComponentType.JkFlipFlop: {
          const q = memory.flipFlopStates[comp.id] ?? 0
          writeNode(comp.id, 't4', q)
          writeNode(comp.id, 't5', q ? 0 : 1)
          break
        }
        case ComponentType.TFlipFlop: {
          const q = memory.flipFlopStates[comp.id] ?? 0
          writeNode(comp.id, 't3', q)
          writeNode(comp.id, 't4', q ? 0 : 1)
          break
        }
        case ComponentType.Counter: {
          const rst = readNode(comp.id, 't2')
          if (rst) memory.counterValues[comp.id] = 0
          const val = memory.counterValues[comp.id] ?? 0
          writeNode(comp.id, 't3', (val & 1) as 0 | 1)
          writeNode(comp.id, 't4', ((val >> 1) & 1) as 0 | 1)
          writeNode(comp.id, 't5', ((val >> 2) & 1) as 0 | 1)
          writeNode(comp.id, 't6', ((val >> 3) & 1) as 0 | 1)
          break
        }
        case ComponentType.ShiftRegister: {
          const rst = readNode(comp.id, 't3')
          if (rst) memory.shiftRegisters[comp.id] = [0, 0, 0, 0]
          const bits = memory.shiftRegisters[comp.id] ?? [0, 0, 0, 0]
          writeNode(comp.id, 't4', bits[0])
          writeNode(comp.id, 't5', bits[1])
          writeNode(comp.id, 't6', bits[2])
          writeNode(comp.id, 't7', bits[3])
          break
        }
        case ComponentType.LogicOutput: {
          const val = readNode(comp.id, 't1')
          if (!componentOutputs[comp.id]) componentOutputs[comp.id] = {}
          componentOutputs[comp.id]['t1'] = val
          break
        }
        default:
          break
      }
    }
  }

  // Apply rising-edge sequential transitions when clock transitions 0 -> 1
  if (clockEdge) {
    for (const comp of components) {
      if (comp.type === ComponentType.DFlipFlop) {
        const clk = readNode(comp.id, 't2')
        const prevClk = memory.prevClocks[comp.id] ?? 0
        if (prevClk === 0 && clk === 1) {
          memory.flipFlopStates[comp.id] = readNode(comp.id, 't1')
        }
        memory.prevClocks[comp.id] = clk
      } else if (comp.type === ComponentType.JkFlipFlop) {
        const j = readNode(comp.id, 't1')
        const clk = readNode(comp.id, 't2')
        const k = readNode(comp.id, 't3')
        const prevClk = memory.prevClocks[comp.id] ?? 0
        if (prevClk === 0 && clk === 1) {
          const q = memory.flipFlopStates[comp.id] ?? 0
          if (j === 1 && k === 0) memory.flipFlopStates[comp.id] = 1
          else if (j === 0 && k === 1) memory.flipFlopStates[comp.id] = 0
          else if (j === 1 && k === 1) memory.flipFlopStates[comp.id] = q ? 0 : 1
        }
        memory.prevClocks[comp.id] = clk
      } else if (comp.type === ComponentType.TFlipFlop) {
        const t = readNode(comp.id, 't1')
        const clk = readNode(comp.id, 't2')
        const prevClk = memory.prevClocks[comp.id] ?? 0
        if (prevClk === 0 && clk === 1 && t === 1) {
          memory.flipFlopStates[comp.id] = (memory.flipFlopStates[comp.id] ?? 0) ? 0 : 1
        }
        memory.prevClocks[comp.id] = clk
      } else if (comp.type === ComponentType.Counter) {
        const clk = readNode(comp.id, 't1')
        const rst = readNode(comp.id, 't2')
        const prevClk = memory.prevClocks[comp.id] ?? 0
        const mod = Math.max(2, Math.min(16, Number(comp.properties.modulus) || 16))
        if (rst) {
          memory.counterValues[comp.id] = 0
        } else if (prevClk === 0 && clk === 1) {
          memory.counterValues[comp.id] = ((memory.counterValues[comp.id] ?? 0) + 1) % mod
        }
        memory.prevClocks[comp.id] = clk
      } else if (comp.type === ComponentType.ShiftRegister) {
        const d = readNode(comp.id, 't1')
        const clk = readNode(comp.id, 't2')
        const rst = readNode(comp.id, 't3')
        const prevClk = memory.prevClocks[comp.id] ?? 0
        if (rst) {
          memory.shiftRegisters[comp.id] = [0, 0, 0, 0]
        } else if (prevClk === 0 && clk === 1) {
          const prev = memory.shiftRegisters[comp.id] ?? [0, 0, 0, 0]
          memory.shiftRegisters[comp.id] = [d, prev[0], prev[1], prev[2]]
        }
        memory.prevClocks[comp.id] = clk
      }
    }
  }

  return { nodeStates, componentOutputs }
}

/**
 * Generates an exhaustive truth table for combinational circuits (up to 5 LogicInput pins).
 */
export function generateTruthTable(
  components: ComponentInstance[],
  terminalNodeMap: Record<string, NodeId>
): DigitalSimulationResult['truthTable'] | undefined {
  const inputs = components.filter(c => c.type === ComponentType.LogicInput)
  const outputs = components.filter(c => c.type === ComponentType.LogicOutput)
  if (inputs.length === 0 || outputs.length === 0 || inputs.length > 5) return undefined

  const rows: number[][] = []
  const combos = 1 << inputs.length
  const cloned = components.map(c => ({ ...c, properties: { ...c.properties } }))
  const clonedInputs = cloned.filter(c => c.type === ComponentType.LogicInput)

  for (let mask = 0; mask < combos; mask++) {
    const row: number[] = []
    clonedInputs.forEach((inp, idx) => {
      const bit = (mask >> (clonedInputs.length - 1 - idx)) & 1
      inp.properties.state = String(bit)
      row.push(bit)
    })
    const { componentOutputs } = evaluateDigitalPass(
      cloned,
      terminalNodeMap,
      createEmptySequentialMemory(),
      false
    )
    for (const out of outputs) {
      row.push(componentOutputs[out.id]?.['t1'] ?? 0)
    }
    rows.push(row)
  }

  return {
    inputs: inputs.map((c, idx) => String(c.properties.name || c.label || `IN${idx}`)),
    outputs: outputs.map((c, idx) => String(c.properties.name || c.label || `OUT${idx}`)),
    rows,
  }
}

export function simulateDigitalCircuit(
  components: ComponentInstance[],
  wires: Wire[],
  junctions: WireJunction[],
  memory: SequentialMemory,
  clockEdge = false,
  clockCycle = 0
): SimulationResult {
  if (components.length === 0) {
    throw new Error('Circuit is empty. Place logic gates or digital ICs to simulate.')
  }

  const graph = buildNodeGraph(components, wires, junctions)
  const { nodeStates, componentOutputs } = evaluateDigitalPass(
    components,
    graph.terminalNodeMap,
    memory,
    clockEdge
  )
  // Re-evaluate combinational outputs after edge update so displayed outputs reflect new Q
  const finalEval = clockEdge
    ? evaluateDigitalPass(components, graph.terminalNodeMap, memory, false)
    : { nodeStates, componentOutputs }

  const nodeVoltages: Record<NodeId, number> = {}
  for (const n of graph.nodes) {
    nodeVoltages[n.id] = (finalEval.nodeStates[n.id] ?? 0) * 5
  }

  const truthTable = generateTruthTable(components, graph.terminalNodeMap)

  return {
    mode: 'digital',
    nodes: graph.nodes,
    nodeVoltages,
    terminalNodeMap: graph.terminalNodeMap,
    branchCurrents: {},
    branchVoltages: {},
    componentPower: {},
    digitalResult: {
      nodeStates: finalEval.nodeStates,
      componentOutputs: finalEval.componentOutputs,
      clockCycle,
      truthTable,
      warnings: [],
    },
    instrumentReadings: {},
    warnings: [],
    logs: [
      `Digital logic simulation evaluated (${graph.nodes.length} nodes${
        clockEdge ? `, clock cycle ${clockCycle}` : ''
      }).`,
    ],
    timestamp: Date.now(),
  }
}
