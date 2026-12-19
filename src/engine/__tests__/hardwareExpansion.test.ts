import { describe, expect, it } from 'vitest'
import { clientToWorldCoords } from '../../components/BreadboardCanvas'
import { EXPANDED_HARDWARE_CATALOG, getHardwareCatalogItem } from '../../data/expandedCatalog'
import { LED_COLORS } from '../../data/hardwareModulesCatalog'
import { MICROCONTROLLERS_CATALOG } from '../../data/microcontrollersCatalog'
import { SENSORS_CATALOG } from '../../data/sensorsCatalog'
import {
  buildBreadboardNetGraph,
  getBreadboardStripId,
  listBreadboardHoles,
  resolveEndpointWorldPos,
  validateHardwareConnections,
} from '../breadboardEngine'
import { buildAutoWiredSetup, generateConnectionPlan } from '../connectionAssistant'
import { evaluateMcuWorkbench } from '../mcuRuntime'
import { extractComponentObstacles, routeWirePath } from '../wireRouter'

describe('Expanded Hardware Component Catalog Verification', () => {
  it('Contains comprehensive coverage of Sensors, Microcontrollers, Breadboards, LEDs, and Modules', () => {
    expect(SENSORS_CATALOG.length).toBeGreaterThanOrEqual(75)
    expect(MICROCONTROLLERS_CATALOG.length).toBe(34)
    expect(LED_COLORS).toHaveLength(13)
    expect(EXPANDED_HARDWARE_CATALOG.length).toBeGreaterThanOrEqual(190)

    const rpi4 = getHardwareCatalogItem('sbc_rpi_4')!
    const pico = getHardwareCatalogItem('mcu_rpi_pico')!
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    expect(rpi4.boardClass).toBe('Single-Board Computer')
    expect(pico.boardClass).toBe('Microcontroller')
    expect(uno.boardClass).toBe('Microcontroller')

    // All Arduino Uno R3 pins have unique IDs and non-overlapping >= 18px spacing
    const pinIds = new Set(uno.pins.map(p => p.id))
    expect(pinIds.size).toBe(uno.pins.length)
    for (let i = 0; i < uno.pins.length; i++) {
      for (let j = i + 1; j < uno.pins.length; j++) {
        const dist = Math.hypot(uno.pins[i].dx - uno.pins[j].dx, uno.pins[i].dy - uno.pins[j].dy)
        expect(dist).toBeGreaterThanOrEqual(18)
      }
    }
  })
})

describe('Breadboard Wiring & Arduino Uno R3 Pin Connection Tests (Tests 1-7)', () => {
  it('TESTS 1-3: Arduino D13 -> A10, E10 -> LED Anode, LED Cathode -> 220Ω -> GND blinks cleanly', () => {
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    const bb = getHardwareCatalogItem('bb_half_size')!
    const led = getHardwareCatalogItem('led_color_red')!
    const res = getHardwareCatalogItem('res_220')!

    const placements = [
      { instanceId: 'uno1', catalogId: uno.id, label: 'UNO', x: 140, y: 260, rotation: 0, properties: { ...uno.defaultProperties } },
      { instanceId: 'bb1', catalogId: bb.id, label: 'BB1', x: 520, y: 260, rotation: 0, properties: { ...bb.defaultProperties } },
      { instanceId: 'led1', catalogId: led.id, label: 'LED1', x: 520, y: 420, rotation: 0, properties: { ...led.defaultProperties } },
      { instanceId: 'r1', catalogId: res.id, label: 'R1', x: 360, y: 420, rotation: 0, properties: { ...res.defaultProperties } },
    ]
    const wires = [
      // Test 1: Arduino D13 -> breadboard hole A10
      { id: 'w1', fromEndpoint: 'pin:uno1:d13_sck', toEndpoint: 'hole:bb1:A_10', color: '#eab308', style: 'M-F' as const },
      // Test 2: breadboard hole E10 -> LED anode
      { id: 'w2', fromEndpoint: 'hole:bb1:E_10', toEndpoint: 'pin:led1:a_pos', color: '#f97316', style: 'M-M' as const },
      // Test 3: LED cathode -> 220-ohm resistor -> GND
      { id: 'w3', fromEndpoint: 'pin:led1:k_neg', toEndpoint: 'pin:r1:1', color: '#22c55e', style: 'M-M' as const },
      { id: 'w4', fromEndpoint: 'pin:r1:2', toEndpoint: 'pin:uno1:gnd', color: '#1e293b', style: 'M-F' as const },
    ]

    const graph = buildBreadboardNetGraph(placements, wires)
    // D13, A10, E10, and LED anode all belong to the exact same electrical node via top_col_10
    const d13Net = graph.endpointToNet['pin:uno1:d13_sck']
    expect(graph.endpointToNet['hole:bb1:A_10']).toBe(d13Net)
    expect(graph.endpointToNet['hole:bb1:E_10']).toBe(d13Net)
    expect(graph.endpointToNet['pin:led1:a_pos']).toBe(d13Net)

    // No missing resistor warning when resistor is on cathode side!
    const issues = validateHardwareConnections(placements, wires, graph)
    expect(issues.some(i => i.title.includes('Resistor'))).toBe(false)

    const blinkCode = `void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); delay(500); digitalWrite(13, LOW); delay(500); }`
    const rtHigh = evaluateMcuWorkbench(placements, wires, blinkCode, 0)
    expect(rtHigh.actuatorStates['led1']).toContain('ON')
    expect(rtHigh.actuatorStates['led1']).toContain('13.6 mA')

    const rtLow = evaluateMcuWorkbench(placements, wires, blinkCode, 500)
    expect(rtLow.actuatorStates['led1']).toBe('OFF')
  })

  it('TESTS 4-5: Moving Arduino and zooming/rotating keeps exact endpoints and recalculates clean routes', () => {
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    const bb = getHardwareCatalogItem('bb_half_size')!

    const bbPlacement = {
      instanceId: 'bb1',
      catalogId: bb.id,
      label: 'BB1',
      x: 520,
      y: 260,
      rotation: 90, // Also test rotated breadboard hole coordinates!
      properties: { ...bb.defaultProperties },
    }
    const unoInitial = {
      instanceId: 'uno1',
      catalogId: uno.id,
      label: 'UNO',
      x: 140,
      y: 260,
      rotation: 0,
      properties: { ...uno.defaultProperties },
    }
    const unoMoved = { ...unoInitial, x: 200, y: 340 }

    const holeMapInitial = new Map(
      listBreadboardHoles(bbPlacement).map(h => [`hole:bb1:${h.holeId}`, { x: h.x, y: h.y }])
    )
    const p1Before = resolveEndpointWorldPos('pin:uno1:d13_sck', [unoInitial, bbPlacement], holeMapInitial)!
    const p2Hole = resolveEndpointWorldPos('hole:bb1:A_10', [unoInitial, bbPlacement], holeMapInitial)!
    const p1After = resolveEndpointWorldPos('pin:uno1:d13_sck', [unoMoved, bbPlacement], holeMapInitial)!

    // Moving Arduino by (+60, +80) shifts D13 world coordinate by exact (+60, +80)
    expect(p1After.x - p1Before.x).toBe(60)
    expect(p1After.y - p1Before.y).toBe(80)

    const obs = extractComponentObstacles([unoMoved, bbPlacement])
    const routed = routeWirePath(
      'pin:uno1:d13_sck',
      'hole:bb1:A_10',
      p1After,
      p2Hole,
      [unoMoved, bbPlacement],
      obs,
      'orthogonal',
      0
    )
    expect(routed[0]).toEqual(p1After)
    expect(routed[routed.length - 1]).toEqual(p2Hole)

    // Test 5: Zoom in (2.0) and zoom out (0.5) screen-to-world conversion accuracy
    const pan = { x: 80, y: 40 }
    const wZoomIn = clientToWorldCoords(null, null, null, 480, 240, pan, 2.0)
    expect(wZoomIn.x).toBeCloseTo((480 - 80) / 2.0, 5)
    expect(wZoomIn.y).toBeCloseTo((240 - 40) / 2.0, 5)

    const wZoomOut = clientToWorldCoords(null, null, null, 480, 240, pan, 0.5)
    expect(wZoomOut.x).toBeCloseTo((480 - 80) / 0.5, 5)
    expect(wZoomOut.y).toBeCloseTo((240 - 40) / 0.5, 5)
  })

  it('TESTS 6-7: Multiple wires connect to exact selected holes without shifting to adjacent holes', () => {
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    const bb = getHardwareCatalogItem('bb_half_size')!
    const placements = [
      { instanceId: 'uno1', catalogId: uno.id, label: 'UNO', x: 140, y: 260, rotation: 0, properties: { ...uno.defaultProperties } },
      { instanceId: 'bb1', catalogId: bb.id, label: 'BB1', x: 520, y: 260, rotation: 0, properties: { ...bb.defaultProperties } },
    ]
    const holeMap = new Map(
      listBreadboardHoles(placements[1]).map(h => [`hole:bb1:${h.holeId}`, { x: h.x, y: h.y }])
    )
    const a10 = holeMap.get('hole:bb1:A_10')!
    const a11 = holeMap.get('hole:bb1:A_11')!
    const e10 = holeMap.get('hole:bb1:E_10')!
    const f10 = holeMap.get('hole:bb1:F_10')!

    // Distinct holes have exact 12px column / row pitch and remain individually addressable
    expect(a11.x - a10.x).toBe(12)
    expect(a11.y).toBe(a10.y)
    expect(f10.y - e10.y).toBe(24) // center DIP gap!

    const wires = [
      { id: 'w1', fromEndpoint: 'pin:uno1:d13_sck', toEndpoint: 'hole:bb1:A_10', color: '#ef4444', style: 'M-F' as const },
      { id: 'w2', fromEndpoint: 'pin:uno1:d12_miso', toEndpoint: 'hole:bb1:A_11', color: '#eab308', style: 'M-F' as const },
      { id: 'w3', fromEndpoint: 'pin:uno1:d11_mosi', toEndpoint: 'hole:bb1:A_12', color: '#22c55e', style: 'M-F' as const },
      { id: 'w4', fromEndpoint: 'pin:uno1:a0', toEndpoint: 'hole:bb1:F_10', color: '#3b82f6', style: 'M-F' as const },
    ]
    const graph = buildBreadboardNetGraph(placements, wires)
    // A10, A11, A12, F10 must remain in 4 completely separate electrical nets
    const nets = new Set([
      graph.endpointToNet['hole:bb1:A_10'],
      graph.endpointToNet['hole:bb1:A_11'],
      graph.endpointToNet['hole:bb1:A_12'],
      graph.endpointToNet['hole:bb1:F_10'],
    ])
    expect(nets.size).toBe(4)
  })
})

describe('Breadboard Strip Connectivity & Safety Validation', () => {
  it('Models A-E vs F-J strips across the center DIP gap and horizontal power rails accurately', () => {
    expect(getBreadboardStripId('A_12')).toBe('top_col_12')
    expect(getBreadboardStripId('E_12')).toBe('top_col_12')
    expect(getBreadboardStripId('F_12')).toBe('bot_col_12')
    expect(getBreadboardStripId('J_12')).toBe('bot_col_12')
    expect(getBreadboardStripId('top_pos_1')).toBe('top_pos')
    expect(getBreadboardStripId('top_pos_25')).toBe('top_pos')

    const bb = getHardwareCatalogItem('bb_half_size')!
    const psu = getHardwareCatalogItem('pwr_5v_supply')!
    const res = getHardwareCatalogItem('res_220')!
    const placements = [
      { instanceId: 'bb1', catalogId: bb.id, label: 'BB1', x: 300, y: 300, rotation: 0, properties: { ...bb.defaultProperties } },
      { instanceId: 'psu1', catalogId: psu.id, label: 'PSU', x: 100, y: 100, rotation: 0, properties: {} },
      {
        instanceId: 'r1',
        catalogId: res.id,
        label: 'R1',
        x: 300,
        y: 260,
        rotation: 0,
        properties: { resistance: '220' },
        snappedHoles: { '1': 'hole:bb1:A_5', '2': 'hole:bb1:F_5' },
      },
    ]
    const wires = [
      { id: 'w1', fromEndpoint: 'pin:psu1:5v_pos', toEndpoint: 'hole:bb1:top_pos_1', color: '#ef4444', style: 'M-M' as const },
      { id: 'w2', fromEndpoint: 'hole:bb1:top_pos_20', toEndpoint: 'hole:bb1:E_5', color: '#ef4444', style: 'M-M' as const },
    ]
    const graph = buildBreadboardNetGraph(placements, wires)
    expect(graph.endpointToNet['pin:r1:1']).toBe(graph.endpointToNet['pin:psu1:5v_pos'])
    expect(graph.endpointToNet['pin:r1:2']).not.toBe(graph.endpointToNet['pin:r1:1'])
  })

  it('Detects short circuits, 5V->3.3V overvoltage, unresisted LEDs, and inductive motor GPIO hazards', () => {
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    const nrf = getHardwareCatalogItem('comm_nrf24l01')!
    const led = getHardwareCatalogItem('led_color_red')!
    const motor = getHardwareCatalogItem('act_dc_motor')!

    const placements = [
      { instanceId: 'u1', catalogId: uno.id, label: 'UNO', x: 100, y: 200, rotation: 0, properties: {} },
      { instanceId: 'n1', catalogId: nrf.id, label: 'NRF', x: 400, y: 100, rotation: 0, properties: {} },
      { instanceId: 'l1', catalogId: led.id, label: 'LED1', x: 400, y: 250, rotation: 0, properties: { ...led.defaultProperties } },
      { instanceId: 'm1', catalogId: motor.id, label: 'M1', x: 400, y: 350, rotation: 0, properties: {} },
    ]
    const wires = [
      { id: 'w1', fromEndpoint: 'pin:u1:5v', toEndpoint: 'pin:n1:vcc', color: '#ef4444', style: 'M-F' as const },
      { id: 'w2', fromEndpoint: 'pin:u1:5v', toEndpoint: 'pin:l1:a_pos', color: '#ef4444', style: 'M-F' as const },
      { id: 'w3', fromEndpoint: 'pin:u1:d2', toEndpoint: 'pin:m1:m_pos', color: '#eab308', style: 'M-F' as const },
    ]
    const graph = buildBreadboardNetGraph(placements, wires)
    const issues = validateHardwareConnections(placements, wires, graph)

    expect(issues.some(i => i.severity === 'error' && i.title.includes('Overvoltage'))).toBe(true)
    expect(issues.some(i => i.severity === 'warning' && i.title.includes('Resistor'))).toBe(true)
    expect(issues.some(i => i.severity === 'error' && i.title.includes('Inductive Load'))).toBe(true)
  })
})

describe('Intelligent Connection Assistant & MCU Behavioral Runtime', () => {
  it('Auto-generates Arduino Uno + HC-SR04 wiring (5V, GND, D9, D10) and executes runtime', () => {
    const setup = buildAutoWiredSetup('mcu_arduino_uno_r3', 'sensor_hcsr04')!
    expect(setup).not.toBeNull()
    expect(setup.plan.voltageCompatibility).toBe('compatible')

    const map = setup.plan.suggestions.map(s => `${s.toPin.name}->${s.fromPin.name}`)
    expect(map).toContain('VCC->5V')
    expect(map).toContain('GND->GND')
    expect(map).toContain('TRIG->D9~')
    expect(map).toContain('ECHO->D10~/SS')

    const runtime = evaluateMcuWorkbench(setup.placements, setup.wires, setup.plan.recommendedCode, 0)
    expect(runtime.serialOutput.some(line => line.includes('45.0 cm'))).toBe(true)
  })

  it('Flags 3.3V level shifter warning for Uno+BME280 and missing ADC warning for RPi4+LM35', () => {
    const uno = getHardwareCatalogItem('mcu_arduino_uno_r3')!
    const bme = getHardwareCatalogItem('sensor_bme280')!
    const plan1 = generateConnectionPlan(uno, bme)
    expect(plan1.voltageCompatibility).toBe('needs_level_shifter')
    expect(plan1.warnings.length).toBeGreaterThan(0)

    const rpi4 = getHardwareCatalogItem('sbc_rpi_4')!
    const lm35 = getHardwareCatalogItem('sensor_lm35')!
    const plan2 = generateConnectionPlan(rpi4, lm35)
    expect(plan2.warnings.some(w => w.includes('NO built-in Analog ADC'))).toBe(true)
  })
})
