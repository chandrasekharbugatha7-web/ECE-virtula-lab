import { getHardwareCatalogItem } from '../data/expandedCatalog'
import {
  BreadboardPlacement,
  BreadboardWire,
  ConnectionRuleSuggestion,
  HardwareCatalogItem,
  HardwarePin,
} from '../types/hardware'

export interface ConnectionPlan {
  mcu: HardwareCatalogItem
  module: HardwareCatalogItem
  suggestions: ConnectionRuleSuggestion[]
  voltageCompatibility: 'compatible' | 'needs_level_shifter' | 'incompatible_power'
  warnings: string[]
  needsPullupResistor: boolean
  recommendedCode: string
}

function findBestMcuPin(
  mcu: HardwareCatalogItem,
  targetPin: HardwarePin,
  usedMcuPinIds: Set<string>
): HardwarePin | undefined {
  const available = mcu.pins.filter(p => !usedMcuPinIds.has(p.id))

  if (targetPin.role === 'power') {
    if (targetPin.voltageLevel.includes('3.3') && !targetPin.voltageLevel.includes('5V')) {
      return (
        mcu.pins.find(p => p.role === 'power' && p.voltageLevel === '3.3V') ||
        mcu.pins.find(p => p.role === 'power')
      )
    }
    return (
      mcu.pins.find(p => p.role === 'power' && p.voltageLevel === '5V') ||
      mcu.pins.find(p => p.role === 'power')
    )
  }

  if (targetPin.role === 'ground') {
    return mcu.pins.find(p => p.role === 'ground')
  }

  // Protocol-specific matching (I2C, SPI, UART, Analog, PWM)
  const exactRole = available.find(p => p.role === targetPin.role)
  if (exactRole) return exactRole

  // UART crossover: sensor TX -> MCU RX, sensor RX -> MCU TX
  if (targetPin.role === 'uart_tx') {
    return available.find(p => p.role === 'uart_rx') || available.find(p => p.role === 'digital')
  }
  if (targetPin.role === 'uart_rx') {
    return available.find(p => p.role === 'uart_tx') || available.find(p => p.role === 'digital')
  }

  if (targetPin.role === 'trigger' || targetPin.role === 'echo' || targetPin.role === 'onewire') {
    // Prefer D9/D10 or general digital GPIO
    return (
      available.find(p => p.name.includes('D9') || p.name.includes('GPIO4')) ||
      available.find(p => p.name.includes('D10') || p.name.includes('GPIO5')) ||
      available.find(p => p.role === 'digital' || p.role === 'pwm')
    )
  }

  if (targetPin.role === 'pwm') {
    return available.find(p => p.role === 'pwm') || available.find(p => p.role === 'digital')
  }

  if (targetPin.role === 'analog') {
    return available.find(p => p.role === 'analog')
  }

  return available.find(p => p.role === 'digital' || p.role === 'pwm')
}

export function generateConnectionPlan(
  mcu: HardwareCatalogItem,
  target: HardwareCatalogItem
): ConnectionPlan {
  const warnings: string[] = []
  let voltageCompatibility: ConnectionPlan['voltageCompatibility'] = 'compatible'

  // Check voltage compatibility
  if (mcu.logicLevelV === 5 && target.logicLevelV === 3.3) {
    if (target.maxVoltageV <= 3.7) {
      voltageCompatibility = 'needs_level_shifter'
      warnings.push(
        `${target.name} uses 3.3V logic (max ${target.maxVoltageV}V), whereas ${mcu.name} outputs 5V GPIO! Power it from the 3.3V pin and insert a 3.3V↔5V Logic Level Converter on signal lines.`
      )
    } else {
      warnings.push(
        `${target.name} accepts 3.3V–5V power, but its data pins are 3.3V logic. A level shifter is recommended with 5V ${mcu.name}.`
      )
    }
  } else if (mcu.logicLevelV === 3.3 && target.logicLevelV === 5 && target.minVoltageV >= 4.5) {
    voltageCompatibility = 'needs_level_shifter'
    warnings.push(
      `${target.name} requires 5V VCC (available on VIN/5V/VBUS), and its 5V output pin (e.g., ECHO/DO) MUST pass through a voltage divider or Logic Level Converter before entering 3.3V ${mcu.name} GPIO!`
    )
  }

  if (target.pins.some(p => p.role === 'analog') && !mcu.pins.some(p => p.role === 'analog')) {
    warnings.push(
      `${mcu.name} (${mcu.boardClass}) has NO built-in Analog ADC! Connect ${target.name} through an external I2C ADC (e.g. ADS1115) or choose an MCU with ADC pins.`
    )
  }

  const needsPullupResistor = target.pins.some(
    p => p.role === 'onewire' || p.role === 'i2c_sda' || p.role === 'i2c_scl'
  )
  if (needsPullupResistor && target.pins.some(p => p.role === 'onewire')) {
    warnings.push(`Add a 4.7 kΩ pull-up resistor between ${target.symbol} DATA/DQ and VCC.`)
  }

  const usedMcuPins = new Set<string>()
  const suggestions: ConnectionRuleSuggestion[] = []

  for (const modPin of target.pins) {
    const mcuPin = findBestMcuPin(mcu, modPin, usedMcuPins)
    if (!mcuPin) continue
    if (modPin.role !== 'power' && modPin.role !== 'ground') {
      usedMcuPins.add(mcuPin.id)
    }

    const wireColor =
      modPin.role === 'power'
        ? '#ef4444'
        : modPin.role === 'ground'
        ? '#1e293b'
        : modPin.role === 'analog'
        ? '#eab308'
        : modPin.role === 'i2c_sda' || modPin.role === 'spi_mosi' || modPin.role === 'trigger'
        ? '#3b82f6'
        : modPin.role === 'i2c_scl' || modPin.role === 'spi_sck' || modPin.role === 'echo'
        ? '#22c55e'
        : '#f97316'

    suggestions.push({
      fromPin: mcuPin,
      toPin: modPin,
      wireColor,
      rationale:
        modPin.role === 'power'
          ? `Supply power (${modPin.voltageLevel})`
          : modPin.role === 'ground'
          ? 'Common Ground Reference'
          : `Signal (${modPin.role.toUpperCase()})`,
    })
  }

  return {
    mcu,
    module: target,
    suggestions,
    voltageCompatibility,
    warnings,
    needsPullupResistor,
    recommendedCode: target.sampleCode || mcu.sampleCode,
  }
}

/**
 * Generates ready-to-load BreadboardPlacement[] and BreadboardWire[] from a ConnectionPlan.
 */
export function buildAutoWiredSetup(
  mcuId: string,
  moduleId: string
): { placements: BreadboardPlacement[]; wires: BreadboardWire[]; plan: ConnectionPlan } | null {
  const mcu = getHardwareCatalogItem(mcuId)
  const mod = getHardwareCatalogItem(moduleId)
  if (!mcu || !mod) return null

  const plan = generateConnectionPlan(mcu, mod)
  const bb = getHardwareCatalogItem('bb_half_size')!

  const mcuInstId = 'mcu_1'
  const modInstId = 'mod_1'
  const bbInstId = 'bb_1'

  const placements: BreadboardPlacement[] = [
    {
      instanceId: bbInstId,
      catalogId: bb.id,
      label: 'BB1',
      x: 420,
      y: 350,
      rotation: 0,
      properties: { ...bb.defaultProperties },
    },
    {
      instanceId: mcuInstId,
      catalogId: mcu.id,
      label: mcu.symbol,
      x: 160,
      y: 200,
      rotation: 0,
      properties: { ...mcu.defaultProperties },
    },
    {
      instanceId: modInstId,
      catalogId: mod.id,
      label: mod.symbol,
      x: 560,
      y: 160,
      rotation: 0,
      properties: { ...mod.defaultProperties },
    },
  ]

  const wires: BreadboardWire[] = plan.suggestions.map((s, idx) => ({
    id: `auto_w_${idx + 1}`,
    fromEndpoint: `pin:${mcuInstId}:${s.fromPin.id}`,
    toEndpoint: `pin:${modInstId}:${s.toPin.id}`,
    color: s.wireColor,
    style: 'M-F',
  }))

  return { placements, wires, plan }
}
