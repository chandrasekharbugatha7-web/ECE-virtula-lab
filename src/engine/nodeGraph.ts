import { getComponentSpec } from '../data/componentLibrary'
import {
  ComponentInstance,
  ComponentType,
  ElectricalNode,
  NodeId,
  Wire,
  WireJunction,
} from '../types/circuit'
import { serializeEndpoint } from '../utils/geometry'

class DisjointSet {
  private parent = new Map<string, string>()

  add(item: string) {
    if (!this.parent.has(item)) {
      this.parent.set(item, item)
    }
  }

  find(item: string): string {
    this.add(item)
    let root = item
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!
    }
    let curr = item
    while (curr !== root) {
      const next = this.parent.get(curr)!
      this.parent.set(curr, root)
      curr = next
    }
    return root
  }

  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) {
      this.parent.set(rb, ra)
    }
  }
}

export interface NodeGraphResult {
  nodes: ElectricalNode[]
  terminalNodeMap: Record<string, NodeId>
  junctionNodeMap: Record<string, NodeId>
  groundNodeId: NodeId | null
}

/**
 * Builds the topological electrical node graph from components, wires, and junctions.
 * All connected terminals/junctions share the same ElectricalNode; all Ground components
 * are merged into the single GND reference node.
 */
export function buildNodeGraph(
  components: ComponentInstance[],
  wires: Wire[],
  junctions: WireJunction[]
): NodeGraphResult {
  const ds = new DisjointSet()

  // Register every component terminal
  for (const comp of components) {
    const spec = getComponentSpec(comp.type)
    if (!spec) continue
    for (const term of spec.terminals) {
      ds.add(`${comp.id}:${term.id}`)
    }
  }

  // Register every junction
  for (const j of junctions) {
    ds.add(`j:${j.id}`)
  }

  // Union endpoints connected by wires
  for (const wire of wires) {
    const fromKey = serializeEndpoint(wire.from)
    const toKey = serializeEndpoint(wire.to)
    ds.union(fromKey, toKey)
  }

  // Also merge any Ground component terminals together
  const groundKeys: string[] = []
  for (const comp of components) {
    if (comp.type === ComponentType.Ground) {
      groundKeys.push(`${comp.id}:t1`)
    }
  }
  for (let i = 1; i < groundKeys.length; i++) {
    ds.union(groundKeys[0], groundKeys[i])
  }

  // Group all registered keys by root
  const groups = new Map<string, string[]>()
  const allKeys = new Set<string>()
  for (const comp of components) {
    const spec = getComponentSpec(comp.type)
    if (!spec) continue
    for (const term of spec.terminals) {
      allKeys.add(`${comp.id}:${term.id}`)
    }
  }
  for (const j of junctions) {
    allKeys.add(`j:${j.id}`)
  }
  for (const w of wires) {
    allKeys.add(serializeEndpoint(w.from))
    allKeys.add(serializeEndpoint(w.to))
  }

  for (const key of allKeys) {
    const root = ds.find(key)
    const list = groups.get(root)
    if (list) list.push(key)
    else groups.set(root, [key])
  }

  const groundRoot = groundKeys.length > 0 ? ds.find(groundKeys[0]) : null

  const nodes: ElectricalNode[] = []
  const terminalNodeMap: Record<string, NodeId> = {}
  const junctionNodeMap: Record<string, NodeId> = {}
  let nonGroundIndex = 1

  // Ensure GND comes first if present
  const sortedRoots = Array.from(groups.keys()).sort((a, b) => {
    if (a === groundRoot) return -1
    if (b === groundRoot) return 1
    return a.localeCompare(b)
  })

  for (const root of sortedRoots) {
    const endpoints = groups.get(root) || []
    const isGround = root === groundRoot
    const nodeId: NodeId = isGround ? 'GND' : `N${nonGroundIndex++}`
    const compIds = new Set<string>()

    for (const ep of endpoints) {
      if (ep.startsWith('j:')) {
        junctionNodeMap[ep.slice(2)] = nodeId
      } else {
        terminalNodeMap[ep] = nodeId
        const colonIdx = ep.indexOf(':')
        if (colonIdx > 0) compIds.add(ep.slice(0, colonIdx))
      }
    }

    nodes.push({
      id: nodeId,
      name: nodeId,
      isGround,
      endpoints,
      componentIds: Array.from(compIds),
    })
  }

  return {
    nodes,
    terminalNodeMap,
    junctionNodeMap,
    groundNodeId: groundRoot ? 'GND' : null,
  }
}
