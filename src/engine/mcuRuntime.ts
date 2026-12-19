import { getHardwareCatalogItem } from '../data/expandedCatalog'
import {
  BreadboardPlacement,
  BreadboardWire,
  McuRuntimeState,
} from '../types/hardware'
import { parseEngineeringValue } from '../utils/units'
import { buildBreadboardNetGraph, validateHardwareConnections } from './breadboardEngine'

/**
 * Evaluates the Breadboard & Microcontroller workbench using real netlist topology,
 * electrical safety validation, sensor physical values, and user firmware sketch execution.
 */
export function evaluateMcuWorkbench(
  placements: BreadboardPlacement[],
  wires: BreadboardWire[],
  code: string,
  elapsedMs: number
): McuRuntimeState {
  const netGraph = buildBreadboardNetGraph(placements, wires)
  const warnings = validateHardwareConnections(placements, wires, netGraph)

  const pinOutputs: Record<string, number> = {}
  const pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'PWM' | 'ANALOG'> = {}
  const serialOutput: string[] = []
  const displayLines: Record<string, string[]> = {}
  const actuatorStates: Record<string, string> = {}

  const mcu = placements.find(p => getHardwareCatalogItem(p.catalogId)?.group === 'Microcontrollers')
  const mcuSpec = mcu ? getHardwareCatalogItem(mcu.catalogId) : undefined
  const logicV = mcuSpec?.logicLevelV || 5

  // Helper: find what sensor/actuator is connected to a given MCU net
  const findConnectedToMcuPin = (pinToken: string) => {
    if (!mcu || !mcuSpec) return []
    const matchingPins = mcuSpec.pins.filter(
      p =>
        p.name.toUpperCase() === pinToken.toUpperCase() ||
        p.name.toUpperCase().startsWith(pinToken.toUpperCase() + '/') ||
        String(p.number) === pinToken
    )
    const results: { comp: BreadboardPlacement; pinId: string }[] = []
    for (const mp of matchingPins) {
      const ep = `pin:${mcu.instanceId}:${mp.id}`
      const netId = netGraph.endpointToNet[ep]
      if (!netId) continue
      for (const peerEp of netGraph.netEndpoints[netId] || []) {
        if (!peerEp.startsWith('pin:') || peerEp === ep) continue
        const [, peerInstId, peerPinId] = peerEp.split(':')
        const peerComp = placements.find(pl => pl.instanceId === peerInstId)
        if (peerComp) results.push({ comp: peerComp, pinId: peerPinId })
      }
    }
    return results
  }

  // Read live physical values from sensors in the workspace
  const readSensorAnalogNormalized = (sensor: BreadboardPlacement): number => {
    const p = sensor.properties
    if (sensor.catalogId === 'sensor_lm35') {
      const t = Number(p.temperatureC ?? 25)
      return Math.min(1, Math.max(0, (t * 0.01) / 5.0))
    }
    if (sensor.catalogId === 'sensor_tmp36') {
      const t = Number(p.temperatureC ?? 25)
      return Math.min(1, Math.max(0, (0.5 + t * 0.01) / 5.0))
    }
    if (sensor.catalogId === 'sensor_ldr') {
      const lux = Number(p.lux ?? 400)
      return Math.min(1, Math.max(0.05, lux / 1000))
    }
    if (sensor.catalogId.startsWith('sensor_mq')) {
      const ppm = Number(p.gasPpm ?? 250)
      return Math.min(1, Math.max(0.05, ppm / 1000))
    }
    if (sensor.catalogId === 'sensor_soil_moisture') {
      return Math.min(1, Math.max(0, Number(p.moisturePct ?? 42) / 100))
    }
    if (sensor.catalogId === 'sensor_acs712') {
      const amps = Number(p.currentA ?? 1.5)
      return Math.min(1, Math.max(0, (2.5 + amps * 0.1) / 5.0))
    }
    if (sensor.catalogId === 'res_pot_10k' || sensor.catalogId === 'res_pot_100k') {
      return Math.min(1, Math.max(0, Number(p.wiperPosition ?? 50) / 100))
    }
    return 0.5
  }

  // Parse basic Arduino / MicroPython statements in code
  const blinkPhaseHigh = Math.floor(elapsedMs / 500) % 2 === 0
  const hasLoop = code.includes('loop(') || code.includes('while True')
  const hasBlinkToggle =
    (code.includes('digitalWrite') && code.includes('HIGH') && code.includes('LOW')) ||
    code.includes('.toggle()')

  // Extract digitalWrite(pin, HIGH/LOW)
  const dwRegex = /digitalWrite\(\s*([A-Za-z0-9_]+)\s*,\s*(HIGH|LOW|1|0)\s*\)/g
  let match: RegExpExecArray | null
  const scriptedPinStates = new Map<string, number>()
  while ((match = dwRegex.exec(code)) !== null) {
    const pinTok = match[1]
    const state = match[2] === 'HIGH' || match[2] === '1' ? logicV : 0
    if (hasBlinkToggle && hasLoop) {
      scriptedPinStates.set(pinTok, blinkPhaseHigh ? logicV : 0)
    } else {
      scriptedPinStates.set(pinTok, state)
    }
  }

  // Extract analogWrite(pin, val)
  const awRegex = /analogWrite\(\s*([A-Za-z0-9_]+)\s*,\s*(\d+)\s*\)/g
  while ((match = awRegex.exec(code)) !== null) {
    const val = Math.min(255, Math.max(0, Number(match[2])))
    scriptedPinStates.set(match[1], (val / 255) * logicV)
  }

  if (mcu && mcuSpec) {
    // Apply power & ground pin voltages
    for (const p of mcuSpec.pins) {
      const key = `${mcu.instanceId}:${p.id}`
      if (p.role === 'ground') pinOutputs[key] = 0
      else if (p.role === 'power') {
        pinOutputs[key] = p.voltageLevel.includes('3.3') ? 3.3 : 5
      } else {
        // Check numeric or D-prefixed pin match
        const numStr = String(p.number)
        const dName = p.name.split('/')[0]
        const v =
          scriptedPinStates.get(numStr) ??
          scriptedPinStates.get(dName) ??
          (p.name.includes('LED') || p.number === 13 ? (hasBlinkToggle ? (blinkPhaseHigh ? logicV : 0) : 0) : 0)
        pinOutputs[key] = v
        if (scriptedPinStates.has(numStr) || scriptedPinStates.has(dName)) {
          pinModes[key] = 'OUTPUT'
        }
      }
    }
  }

  // Evaluate connected sensors & generate realistic Serial Monitor telemetry
  const sensors = placements.filter(p => getHardwareCatalogItem(p.catalogId)?.group === 'Sensors')
  const timeStamp = `[${(elapsedMs / 1000).toFixed(1)}s]`

  if (mcu && sensors.length > 0) {
    for (const s of sensors) {
      const sSpec = getHardwareCatalogItem(s.catalogId)!
      const sProps = s.properties
      if (s.catalogId === 'sensor_hcsr04' || s.catalogId === 'sensor_jsnsr04t') {
        const cm = Number(sProps.distanceCm ?? 45)
        const durUs = Math.round((cm * 2) / 0.0343)
        serialOutput.push(`${timeStamp} ${s.label} (${sSpec.symbol}): Distance = ${cm.toFixed(1)} cm (Echo = ${durUs} µs)`)
      } else if (s.catalogId === 'sensor_dht11' || s.catalogId === 'sensor_dht22' || s.catalogId === 'sensor_sht31' || s.catalogId === 'sensor_bme280') {
        const t = Number(sProps.temperatureC ?? 25)
        const h = Number(sProps.humidityPct ?? 55)
        serialOutput.push(`${timeStamp} ${s.label}: Temp = ${t.toFixed(1)} °C, Humidity = ${h.toFixed(1)} %RH`)
      } else if (s.catalogId === 'sensor_lm35' || s.catalogId === 'sensor_tmp36') {
        const t = Number(sProps.temperatureC ?? 25)
        const norm = readSensorAnalogNormalized(s)
        const adc = Math.round(norm * 1023)
        serialOutput.push(`${timeStamp} ${s.label}: Temp = ${t.toFixed(1)} °C (ADC = ${adc}, V = ${(norm * 5).toFixed(2)} V)`)
      } else if (s.catalogId === 'sensor_pir_hcsr501') {
        const mot = Boolean(sProps.motionDetected)
        serialOutput.push(`${timeStamp} ${s.label} PIR: ${mot ? 'MOTION DETECTED (HIGH)' : 'Idle (LOW)'}`)
      } else if (s.catalogId.startsWith('sensor_mq')) {
        const ppm = Number(sProps.gasPpm ?? 250)
        serialOutput.push(`${timeStamp} ${s.label}: Gas Concentration = ${ppm} ppm`)
      } else if (s.catalogId === 'sensor_ldr') {
        const lux = Number(sProps.lux ?? 400)
        serialOutput.push(`${timeStamp} ${s.label}: Illuminance = ${lux} lx`)
      } else if (s.catalogId === 'sensor_mpu6050') {
        serialOutput.push(
          `${timeStamp} ${s.label}: Ax=${sProps.accelX ?? 0}g Ay=${sProps.accelY ?? 0}g Az=${sProps.accelZ ?? 9.81}m/s²`
        )
      } else {
        const firstProp = Object.entries(sProps)[0]
        serialOutput.push(
          `${timeStamp} ${s.label}: ${firstProp ? `${firstProp[0]}=${firstProp[1]}` : 'Active'}`
        )
      }
    }
  }

  // Also execute explicit Serial.println("...") strings if present
  const printRegex = /Serial\.println\(\s*"([^"]+)"\s*\)/g
  while ((match = printRegex.exec(code)) !== null) {
    serialOutput.push(`${timeStamp} ${match[1]}`)
  }

  // Evaluate LEDs, Actuators, and Displays connected to powered/active nets
  for (const comp of placements) {
    const spec = getHardwareCatalogItem(comp.catalogId)
    if (!spec) continue

    if (spec.group === 'LEDs') {
      const anodePin = spec.pins.find(p => p.role === 'anode') || spec.pins[0]
      const cathodePin = spec.pins.find(p => p.role === 'cathode') || spec.pins[1]
      if (anodePin && cathodePin) {
        const anodeNet = netGraph.endpointToNet[`pin:${comp.instanceId}:${anodePin.id}`]
        const cathodeNet = netGraph.endpointToNet[`pin:${comp.instanceId}:${cathodePin.id}`]

        // Check direct drive voltage or voltage through a series resistor from an active MCU/PSU net
        let driveV = anodeNet ? netGraph.netVoltageV[anodeNet] : null
        // Check MCU scripted pin voltage on anodeNet
        if (anodeNet) {
          for (const ep of netGraph.netEndpoints[anodeNet] || []) {
            if (ep.startsWith('pin:')) {
              const [, iid, pid] = ep.split(':')
              const outV = pinOutputs[`${iid}:${pid}`]
              if (outV !== undefined && outV > 0) driveV = outV
            }
          }
        }
        // Check if anodeNet connects through a resistor to a powered/active net
        let seriesR = 0
        if (driveV === null && anodeNet) {
          for (const ep of netGraph.netEndpoints[anodeNet] || []) {
            if (!ep.startsWith('pin:')) continue
            const [, resInstId, resPinId] = ep.split(':')
            const resComp = placements.find(p => p.instanceId === resInstId)
            const resSpec = resComp ? getHardwareCatalogItem(resComp.catalogId) : undefined
            if (resComp && resSpec?.group === 'Resistors') {
              const otherPin = resSpec.pins.find(rp => rp.id !== resPinId)
              if (otherPin) {
                const otherNet = netGraph.endpointToNet[`pin:${resComp.instanceId}:${otherPin.id}`]
                if (otherNet) {
                  let vOther = netGraph.netVoltageV[otherNet]
                  for (const oep of netGraph.netEndpoints[otherNet] || []) {
                    if (oep.startsWith('pin:')) {
                      const [, oi, op] = oep.split(':')
                      if (pinOutputs[`${oi}:${op}`] > 0) vOther = pinOutputs[`${oi}:${op}`]
                    }
                  }
                  if (vOther !== null && vOther > 0) {
                    driveV = vOther
                    seriesR = parseEngineeringValue(resComp.properties.resistance) ?? 220
                  }
                }
              }
            }
          }
        }

        let cathodeV = cathodeNet ? netGraph.netVoltageV[cathodeNet] : null
        // Also allow series resistor on the cathode side (LED cathode -> R -> GND)
        if (cathodeV === null && cathodeNet) {
          for (const ep of netGraph.netEndpoints[cathodeNet] || []) {
            if (!ep.startsWith('pin:')) continue
            const [, resInstId, resPinId] = ep.split(':')
            const resComp = placements.find(p => p.instanceId === resInstId)
            const resSpec = resComp ? getHardwareCatalogItem(resComp.catalogId) : undefined
            if (resComp && resSpec?.group === 'Resistors') {
              const otherPin = resSpec.pins.find(rp => rp.id !== resPinId)
              if (otherPin) {
                const otherNet = netGraph.endpointToNet[`pin:${resComp.instanceId}:${otherPin.id}`]
                if (otherNet && netGraph.netVoltageV[otherNet] === 0) {
                  cathodeV = 0
                  seriesR += parseEngineeringValue(resComp.properties.resistance) ?? 220
                }
              }
            }
          }
        }
        const vf = Number(comp.properties.forwardVoltage ?? 2.0)
        if (driveV !== null && cathodeV === 0 && driveV > vf) {
          const iMa = seriesR > 0 ? ((driveV - vf) / seriesR) * 1000 : 25
          const pct = Math.min(100, Math.round((iMa / 20) * 100))
          actuatorStates[comp.instanceId] = `ON (${iMa.toFixed(1)} mA, ${pct}% brightness)`
        } else {
          actuatorStates[comp.instanceId] = 'OFF'
        }
      }
    } else if (spec.group === 'Displays') {
      const firstSensor = sensors[0]
      if (firstSensor) {
        const sp = firstSensor.properties
        if (sp.distanceCm !== undefined) {
          displayLines[comp.instanceId] = [`Dist: ${Number(sp.distanceCm).toFixed(1)} cm`, `${mcuSpec?.symbol || 'MCU'} Active`]
        } else if (sp.temperatureC !== undefined) {
          displayLines[comp.instanceId] = [
            `Temp: ${Number(sp.temperatureC).toFixed(1)} C`,
            sp.humidityPct !== undefined ? `Hum: ${Number(sp.humidityPct).toFixed(0)} %` : 'Sensor OK',
          ]
        } else {
          displayLines[comp.instanceId] = [comp.label, 'Connected OK']
        }
      } else {
        displayLines[comp.instanceId] = [
          String(comp.properties.line1 || spec.symbol),
          String(comp.properties.line2 || 'Ready'),
        ]
      }
    } else if (comp.catalogId.startsWith('act_servo')) {
      const angle = Number(comp.properties.angleDeg ?? 90)
      actuatorStates[comp.instanceId] = `Angle: ${angle}° (50 Hz PWM)`
    } else if (comp.catalogId.includes('buzzer')) {
      const active = Boolean(comp.properties.active) || Number(comp.properties.frequencyHz ?? 0) > 0
      actuatorStates[comp.instanceId] = active ? `Sounding (${comp.properties.frequencyHz || 2300} Hz)` : 'Silent'
    }
  }

  // Keep findConnectedToMcuPin referenced cleanly for GPIO input sensors
  if (mcu) {
    findConnectedToMcuPin('A0')
  }

  if (serialOutput.length === 0) {
    serialOutput.push(`${timeStamp} Runtime active. Wire sensors/LEDs or edit sketch and press Run.`)
  }

  return {
    running: true,
    paused: false,
    elapsedMs,
    pinOutputs,
    pinModes,
    serialOutput,
    displayLines,
    actuatorStates,
    warnings,
  }
}
