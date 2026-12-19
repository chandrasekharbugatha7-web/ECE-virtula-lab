import { getHardwareCatalogItem } from '../data/expandedCatalog'
import {
  BreadboardPlacement,
  BreadboardWire,
  ConnectionValidationIssue,
  HardwareCatalogItem,
  HardwarePin,
} from '../types/hardware'

export const BB_HOLE_PITCH = 12
export const BB_ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const

export interface BreadboardNetGraph {
  /** Maps any endpoint key (`hole:<bbId>:<holeId>` or `pin:<instId>:<pinId>`) -> netId */
  endpointToNet: Record<string, string>
  /** Maps netId -> list of connected endpoint keys */
  netEndpoints: Record<string, string[]>
  /** Maps netId -> resolved nominal voltage if driven by a power/ground source */
  netVoltageV: Record<string, number | null>
}

class UnionFind {
  private p = new Map<string, string>()
  add(x: string) {
    if (!this.p.has(x)) this.p.set(x, x)
  }
  find(x: string): string {
    this.add(x)
    let r = x
    while (this.p.get(r) !== r) r = this.p.get(r)!
    let c = x
    while (c !== r) {
      const n = this.p.get(c)!
      this.p.set(c, r)
      c = n
    }
    return r
  }
  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.p.set(rb, ra)
  }
}

/**
 * Returns the electrical strip identifier inside a breadboard for a given holeId.
 * Example holeIds:
 * - `top_pos_12` -> strip `top_pos` (horizontal + rail)
 * - `top_neg_12` -> strip `top_neg` (horizontal - rail)
 * - `bot_pos_12` -> strip `bot_pos`
 * - `bot_neg_12` -> strip `bot_neg`
 * - `C_14` -> strip `top_14` (A..E share vertical strip!)
 * - `H_14` -> strip `bot_14` (F..J share vertical strip across center DIP gap!)
 */
export function getBreadboardStripId(holeId: string): string {
  if (holeId.startsWith('top_pos_')) return 'top_pos'
  if (holeId.startsWith('top_neg_')) return 'top_neg'
  if (holeId.startsWith('bot_pos_')) return 'bot_pos'
  if (holeId.startsWith('bot_neg_')) return 'bot_neg'
  const match = holeId.match(/^([A-J])_(\d+)$/)
  if (match) {
    const row = match[1]
    const col = match[2]
    const half = row <= 'E' ? 'top' : 'bot'
    return `${half}_col_${col}`
  }
  return holeId
}

export function getBreadboardGeometry(spec: HardwareCatalogItem) {
  const cols = Number(spec.defaultProperties.cols ?? 30)
  const hasRails = Boolean(spec.defaultProperties.hasRails ?? true)
  const gridWidth = (cols - 1) * BB_HOLE_PITCH
  const width = gridWidth + 56
  const height = hasRails ? 216 : 148
  return { cols, hasRails, width, height, startX: -gridWidth / 2 }
}

export interface BreadboardHolePos {
  holeId: string
  x: number // world px
  y: number // world px
  stripId: string
}

export function rotateOffset2D(dx: number, dy: number, rotation: number): { dx: number; dy: number } {
  const norm = ((rotation % 360) + 360) % 360
  if (norm === 90) return { dx: -dy, dy: dx }
  if (norm === 180) return { dx: -dx, dy: -dy }
  if (norm === 270) return { dx: dy, dy: -dx }
  return { dx, dy }
}

export function formatHoleLabel(holeId: string): string {
  const m = holeId.match(/^([A-J])_(\d+)$/)
  if (m) return `${m[1]}${m[2]}`
  if (holeId.startsWith('top_pos_')) return `+Top ${holeId.slice(8)}`
  if (holeId.startsWith('top_neg_')) return `−Top ${holeId.slice(8)}`
  if (holeId.startsWith('bot_pos_')) return `+Bot ${holeId.slice(8)}`
  if (holeId.startsWith('bot_neg_')) return `−Bot ${holeId.slice(8)}`
  return holeId
}

export function formatEndpointLabel(ep: string, placements: BreadboardPlacement[]): string {
  if (ep.startsWith('hole:')) {
    const [, bbId, holeId] = ep.split(':')
    const bb = placements.find(p => p.instanceId === bbId)
    return `${bb?.label || 'BB'} • ${formatHoleLabel(holeId)}`
  }
  if (ep.startsWith('pin:')) {
    const [, instId, pinId] = ep.split(':')
    const comp = placements.find(p => p.instanceId === instId)
    const spec = comp ? getHardwareCatalogItem(comp.catalogId) : undefined
    const pin = spec?.pins.find(p => p.id === pinId)
    return `${comp?.label || instId} • ${pin?.name || pinId}`
  }
  return ep
}

export function listBreadboardHoles(bb: BreadboardPlacement): BreadboardHolePos[] {
  const spec = getHardwareCatalogItem(bb.catalogId)
  if (!spec || spec.group !== 'Breadboards' || spec.id === 'bb_power_module') return []
  const cols = Number(bb.properties.cols ?? spec.defaultProperties.cols ?? 30)
  const hasRails = Boolean(bb.properties.hasRails ?? spec.defaultProperties.hasRails ?? true)
  const gridW = (cols - 1) * BB_HOLE_PITCH
  const startLocalX = -gridW / 2
  const holes: BreadboardHolePos[] = []

  const rowOffsets: Record<string, number> = hasRails
    ? {
        A: -60,
        B: -48,
        C: -36,
        D: -24,
        E: -12,
        F: 12,
        G: 24,
        H: 36,
        I: 48,
        J: 60,
      }
    : {
        A: -54,
        B: -42,
        C: -30,
        D: -18,
        E: -6,
        F: 12,
        G: 24,
        H: 36,
        I: 48,
        J: 60,
      }

  const pushHole = (holeId: string, lx: number, ly: number) => {
    const rot = rotateOffset2D(lx, ly, bb.rotation)
    holes.push({
      holeId,
      x: bb.x + rot.dx,
      y: bb.y + rot.dy,
      stripId: getBreadboardStripId(holeId),
    })
  }

  for (let c = 1; c <= cols; c++) {
    const lx = startLocalX + (c - 1) * BB_HOLE_PITCH
    for (const r of BB_ROW_LETTERS) {
      pushHole(`${r}_${c}`, lx, rowOffsets[r])
    }
    if (hasRails) {
      pushHole(`top_pos_${c}`, lx, -90)
      pushHole(`top_neg_${c}`, lx, -78)
      pushHole(`bot_pos_${c}`, lx, 78)
      pushHole(`bot_neg_${c}`, lx, 90)
    }
  }
  return holes
}

export function getPinWorldPos(comp: BreadboardPlacement, pin: HardwarePin): { x: number; y: number } {
  const rot = rotateOffset2D(pin.dx, pin.dy, comp.rotation)
  return { x: comp.x + rot.dx, y: comp.y + rot.dy }
}

export function resolveEndpointWorldPos(
  ep: string,
  placements: BreadboardPlacement[],
  holePosMap: Map<string, { x: number; y: number }>
): { x: number; y: number } | null {
  if (ep.startsWith('hole:')) {
    return holePosMap.get(ep) || null
  }
  if (ep.startsWith('pin:')) {
    const [, instId, pinId] = ep.split(':')
    const comp = placements.find(p => p.instanceId === instId)
    if (!comp) return null
    const spec = getHardwareCatalogItem(comp.catalogId)
    const pin = spec?.pins.find(p => p.id === pinId)
    if (!pin) return null
    return getPinWorldPos(comp, pin)
  }
  return null
}

/**
 * Builds the accurate electrical net graph uniting breadboard strips, snapped component pins,
 * and jumper wires.
 */
export function buildBreadboardNetGraph(
  placements: BreadboardPlacement[],
  wires: BreadboardWire[]
): BreadboardNetGraph {
  const uf = new UnionFind()

  // Register breadboard strips
  for (const p of placements) {
    const spec = getHardwareCatalogItem(p.catalogId)
    if (!spec) continue
    if (spec.group === 'Breadboards' && spec.id !== 'bb_power_module') {
      const holes = listBreadboardHoles(p)
      for (const h of holes) {
        const holeEp = `hole:${p.instanceId}:${h.holeId}`
        const stripKey = `strip:${p.instanceId}:${h.stripId}`
        uf.union(holeEp, stripKey)
      }
    } else {
      for (const pin of spec.pins) {
        const pinEp = `pin:${p.instanceId}:${pin.id}`
        uf.add(pinEp)
        const snappedHole = p.snappedHoles?.[pin.id]
        if (snappedHole) {
          uf.union(pinEp, snappedHole)
        }
      }
    }
  }

  for (const w of wires) {
    uf.union(w.fromEndpoint, w.toEndpoint)
  }

  // Also check if MB102 breadboard power module is snapped onto a breadboard or wired
  const groups = new Map<string, string[]>()
  const allKeys = new Set<string>()
  for (const p of placements) {
    const spec = getHardwareCatalogItem(p.catalogId)
    if (!spec) continue
    if (spec.group === 'Breadboards' && spec.id !== 'bb_power_module') {
      for (const h of listBreadboardHoles(p)) {
        allKeys.add(`hole:${p.instanceId}:${h.holeId}`)
      }
    } else {
      for (const pin of spec.pins) {
        allKeys.add(`pin:${p.instanceId}:${pin.id}`)
      }
    }
  }
  for (const w of wires) {
    allKeys.add(w.fromEndpoint)
    allKeys.add(w.toEndpoint)
  }

  for (const k of allKeys) {
    const root = uf.find(k)
    const list = groups.get(root)
    if (list) list.push(k)
    else groups.set(root, [k])
  }

  const endpointToNet: Record<string, string> = {}
  const netEndpoints: Record<string, string[]> = {}
  const netVoltageV: Record<string, number | null> = {}
  let netCounter = 1

  for (const eps of groups.values()) {
    // Only record meaningful nets (that contain at least 1 pin or at least 1 wire)
    const hasPin = eps.some(e => e.startsWith('pin:'))
    const isWired = wires.some(w => eps.includes(w.fromEndpoint) || eps.includes(w.toEndpoint))
    if (!hasPin && !isWired) continue

    const netId = `NET_${netCounter++}`
    netEndpoints[netId] = eps
    let voltage: number | null = null

    for (const ep of eps) {
      endpointToNet[ep] = netId
      if (ep.startsWith('pin:')) {
        const [, instId, pinId] = ep.split(':')
        const comp = placements.find(p => p.instanceId === instId)
        const spec = comp ? getHardwareCatalogItem(comp.catalogId) : undefined
        const pin = spec?.pins.find(p => p.id === pinId)
        if (pin && comp) {
          if (pin.role === 'ground') voltage = 0
          else if (pin.role === 'power') {
            if (pin.voltageLevel.includes('3.3')) voltage = 3.3
            else if (pin.voltageLevel.includes('5')) voltage = 5
            else if (pin.voltageLevel.includes('9')) voltage = 9
            else if (pin.voltageLevel.includes('12')) voltage = 12
            else if (pin.voltageLevel.includes('3.7')) voltage = 3.7
            else if (comp.properties.voltageV) voltage = Number(comp.properties.voltageV)
          }
        }
      }
    }
    netVoltageV[netId] = voltage
  }

  return { endpointToNet, netEndpoints, netVoltageV }
}

/**
 * Validates hardware wiring for electrical safety, 3.3V vs 5V compatibility, shorts,
 * unresisted LEDs, high-current actuators on GPIO, and unsupported PHY hardware notices.
 */
export function validateHardwareConnections(
  placements: BreadboardPlacement[],
  wires: BreadboardWire[],
  netGraph: BreadboardNetGraph
): ConnectionValidationIssue[] {
  const issues: ConnectionValidationIssue[] = []

  // 1. Check direct Power-to-Ground short circuits
  for (const [netId, eps] of Object.entries(netGraph.netEndpoints)) {
    const pinInfos = eps
      .filter(e => e.startsWith('pin:'))
      .map(e => {
        const [, instId, pinId] = e.split(':')
        const comp = placements.find(p => p.instanceId === instId)
        const spec = comp ? getHardwareCatalogItem(comp.catalogId) : undefined
        const pin = spec?.pins.find(p => p.id === pinId)
        return comp && spec && pin ? { ep: e, comp, spec, pin } : null
      })
      .filter(Boolean) as {
      ep: string
      comp: BreadboardPlacement
      spec: HardwareCatalogItem
      pin: HardwarePin
    }[]

    const hasPower = pinInfos.some(p => p.pin.role === 'power')
    const hasGround = pinInfos.some(p => p.pin.role === 'ground')
    if (hasPower && hasGround) {
      issues.push({
        severity: 'error',
        title: `Short Circuit on ${netId}`,
        message: 'A Power (VCC/5V/3.3V) pin is directly connected to Ground (GND). Remove the short immediately!',
        involvedEndpoints: eps.filter(e => e.startsWith('pin:')),
      })
    }

    // 2. Check 5V applied to 3.3V-only module/MCU
    const has5VPlus = pinInfos.some(
      p => p.pin.role === 'power' && (p.pin.voltageLevel === '5V' || p.pin.voltageLevel === '9V' || p.pin.voltageLevel === '12V')
    )
    const strict3v3Targets = pinInfos.filter(
      p =>
        (p.pin.role === 'power' && p.pin.voltageLevel === '3.3V' && p.spec.maxVoltageV <= 3.7) ||
        (p.pin.role !== 'power' && p.pin.role !== 'ground' && p.spec.logicLevelV === 3.3 && p.spec.maxVoltageV <= 3.7)
    )
    if (has5VPlus && strict3v3Targets.length > 0) {
      issues.push({
        severity: 'error',
        title: 'Overvoltage Danger (5V → 3.3V)',
        message: `${strict3v3Targets.map(t => `${t.comp.label}.${t.pin.name}`).join(', ')} requires 3.3V max and will be damaged by 5V+. Use a 3.3V supply or AMS1117 regulator.`,
        involvedEndpoints: strict3v3Targets.map(t => t.ep),
      })
    }

    // 3. Check 5V MCU signal wired directly to 3.3V-only logic pin without level shifter
    const has5VLogic = pinInfos.some(
      p => p.pin.role !== 'power' && p.pin.role !== 'ground' && p.spec.group === 'Microcontrollers' && p.spec.logicLevelV === 5
    )
    const has3v3LogicTarget = pinInfos.some(
      p => p.pin.role !== 'power' && p.pin.role !== 'ground' && p.spec.logicLevelV === 3.3 && p.spec.group !== 'Interfacing'
    )
    const hasLevelShifter = pinInfos.some(p => p.spec.id === 'if_level_shifter')
    if (has5VLogic && has3v3LogicTarget && !hasLevelShifter) {
      issues.push({
        severity: 'warning',
        title: '3.3V / 5V Logic Level Mismatch',
        message: 'A 5V microcontroller pin is wired directly to a 3.3V logic pin. Insert a 4-Ch Logic Level Converter (3.3V ↔ 5V) or resistor divider.',
        involvedEndpoints: pinInfos.map(p => p.ep),
      })
    }

    // 4. Check LED directly connected between 5V/GPIO and GND without a series resistor on either side
    const ledsOnNet = pinInfos.filter(p => p.spec.group === 'LEDs' && p.pin.role === 'anode')
    const hasSourceOnAnodeNet = pinInfos.some(
      p => p.pin.role === 'power' || (p.spec.group === 'Microcontrollers' && p.pin.role !== 'ground')
    )
    if (ledsOnNet.length > 0 && hasSourceOnAnodeNet) {
      for (const ledAnode of ledsOnNet) {
        const cathodePin = ledAnode.spec.pins.find(p => p.role === 'cathode')
        const cathodeNet = cathodePin
          ? netGraph.endpointToNet[`pin:${ledAnode.comp.instanceId}:${cathodePin.id}`]
          : undefined
        const cathodeHasResistor =
          cathodeNet &&
          (netGraph.netEndpoints[cathodeNet] || []).some(ep => {
            if (!ep.startsWith('pin:')) return false
            const instId = ep.split(':')[1]
            const comp = placements.find(pl => pl.instanceId === instId)
            return comp && getHardwareCatalogItem(comp.catalogId)?.group === 'Resistors'
          })
        if (!cathodeHasResistor) {
          issues.push({
            severity: 'warning',
            title: 'LED Missing Current-Limiting Resistor',
            message: `${ledAnode.comp.label} is wired directly to a 5V/GPIO source without a 220Ω–330Ω series resistor.`,
            involvedEndpoints: [ledAnode.ep],
          })
        }
      }
    }

    // 5. Check High-Current Motor/Solenoid/Pump directly on MCU GPIO
    const heavyLoads = pinInfos.filter(
      p =>
        p.spec.id === 'act_dc_motor' ||
        p.spec.id === 'act_solenoid' ||
        p.spec.id === 'act_water_pump' ||
        p.spec.id === 'act_stepper'
    )
    const mcuSignalOnNet = pinInfos.some(
      p => p.spec.group === 'Microcontrollers' && p.pin.role !== 'power' && p.pin.role !== 'ground'
    )
    if (heavyLoads.length > 0 && mcuSignalOnNet) {
      issues.push({
        severity: 'error',
        title: 'Unsafe Inductive Load on MCU Pin',
        message: `${heavyLoads.map(h => h.comp.label).join(', ')} draws excessive current & inductive kickback. Drive it through L298N, MOSFET Driver, or Relay Module!`,
        involvedEndpoints: heavyLoads.map(h => h.ep),
      })
    }
  }

  // 6. Info notice for pin-validated-only hardware (RF/Bluetooth/RFID/USB)
  for (const p of placements) {
    const spec = getHardwareCatalogItem(p.catalogId)
    if (spec && spec.simulationSupport === 'pin_validated_only') {
      issues.push({
        severity: 'info',
        title: `${p.label} (${spec.symbol}): Pin & Voltage Validated`,
        message: spec.simulationNote,
        involvedEndpoints: [],
      })
    }
  }

  // 7. Warn if any placed sensor has wires but no GND connected
  for (const p of placements) {
    const spec = getHardwareCatalogItem(p.catalogId)
    if (!spec || spec.group === 'Breadboards') continue
    const gndPin = spec.pins.find(pin => pin.role === 'ground')
    if (!gndPin) continue
    const hasAnyWire = spec.pins.some(pin => {
      const ep = `pin:${p.instanceId}:${pin.id}`
      return wires.some(w => w.fromEndpoint === ep || w.toEndpoint === ep) || Boolean(p.snappedHoles?.[pin.id])
    })
    const gndEp = `pin:${p.instanceId}:${gndPin.id}`
    const gndWired =
      wires.some(w => w.fromEndpoint === gndEp || w.toEndpoint === gndEp) ||
      Boolean(p.snappedHoles?.[gndPin.id])
    if (hasAnyWire && !gndWired) {
      issues.push({
        severity: 'warning',
        title: `${p.label}: Ground (GND) Not Connected`,
        message: `${p.label} has signal/power connections but its ${gndPin.name} pin is floating.`,
        involvedEndpoints: [gndEp],
      })
    }
  }

  return issues
}
