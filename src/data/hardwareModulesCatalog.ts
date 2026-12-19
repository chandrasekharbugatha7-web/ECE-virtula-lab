import { HardwareCatalogItem, HardwareLibraryGroup, HardwarePin } from '../types/hardware'

function cleanPinId(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+/g, '_pos')
    .replace(/-/g, '_neg')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function rowPins(specs: [string, HardwarePin['role'], string][], y = 26): HardwarePin[] {
  const spacing = 22
  const startX = -((specs.length - 1) * spacing) / 2
  const used = new Set<string>()
  return specs.map(([name, role, v], idx) => {
    const base = cleanPinId(name) || `pin_${idx + 1}`
    let id = base
    let n = 2
    while (used.has(id)) id = `${base}_${n++}`
    used.add(id)
    return {
      id,
      name,
      number: idx + 1,
      role,
      voltageLevel: v,
      dx: Math.round((startX + idx * spacing) / 2) * 2,
      dy: y,
    }
  })
}

export const LED_COLORS: { name: string; hex: string; vf: number }[] = [
  { name: 'Red', hex: '#ef4444', vf: 2.0 },
  { name: 'Green', hex: '#22c55e', vf: 2.2 },
  { name: 'Blue', hex: '#3b82f6', vf: 3.1 },
  { name: 'Yellow', hex: '#eab308', vf: 2.1 },
  { name: 'Orange', hex: '#f97316', vf: 2.0 },
  { name: 'White', hex: '#f8fafc', vf: 3.2 },
  { name: 'Warm White', hex: '#fde68a', vf: 3.1 },
  { name: 'Cool White', hex: '#e0f2fe', vf: 3.2 },
  { name: 'Pink', hex: '#f472b6', vf: 3.0 },
  { name: 'Purple', hex: '#a855f7', vf: 3.2 },
  { name: 'Cyan', hex: '#06b6d4', vf: 3.1 },
  { name: 'UV', hex: '#7c3aed', vf: 3.4 },
  { name: 'Infrared', hex: '#991b1b', vf: 1.3 },
]

// ==================== MODULE 3: BREADBOARDS (5) ====================
export const BREADBOARDS_CATALOG: HardwareCatalogItem[] = [
  {
    id: 'bb_full_size',
    name: 'Full-Size Breadboard (830 Tie-Points)',
    group: 'Breadboards',
    subCategory: 'Solderless Breadboard',
    symbol: 'BB-830',
    operatingVoltage: '0–15V DC',
    logicLevelV: 0,
    minVoltageV: 0,
    maxVoltageV: 15,
    currentRequirement: '1 A max/rail',
    interfaceType: '63 Cols (A–E, F–J) + 4 Power Rails',
    simulationSupport: 'full_electrical',
    simulationNote: 'Accurate horizontal power rails and vertical A-E / F-J 5-hole strips separated by center IC gap.',
    description: 'Standard 830-point solderless prototyping breadboard with 63 numbered columns, A–E / F–J terminal strips, center IC gap, and dual +/− power rails.',
    workingPrinciple: 'Spring-loaded phosphor-bronze clips link 5 vertical holes per strip (A–E and F–J) and horizontal power bus rails.',
    applications: ['DIP IC prototyping', 'MCU + sensor breadboarding'],
    compatibleBoards: ['Arduino Nano', 'ESP32 DevKit V1', 'Raspberry Pi Pico'],
    datasheetUrl: 'https://en.wikipedia.org/wiki/Breadboard',
    sampleCode: '// Insert components across columns A-E or F-J; bridge center gap for DIP ICs',
    width: 780,
    height: 220,
    pins: [],
    defaultProperties: { cols: 63, hasRails: true, style: 'full' },
  },
  {
    id: 'bb_half_size',
    name: 'Half-Size Breadboard (400 Tie-Points)',
    group: 'Breadboards',
    subCategory: 'Solderless Breadboard',
    symbol: 'BB-400',
    operatingVoltage: '0–15V DC',
    logicLevelV: 0,
    minVoltageV: 0,
    maxVoltageV: 15,
    currentRequirement: '1 A max/rail',
    interfaceType: '30 Cols (A–E, F–J) + 4 Power Rails',
    simulationSupport: 'full_electrical',
    simulationNote: 'Accurate 30-column A-E / F-J strips and +/- power rails.',
    description: 'Compact 400-tie-point breadboard ideal for Arduino Nano, ESP8266, and sensor sub-circuits.',
    workingPrinciple: '30 vertical 5-hole columns on each side of the center DIP trench plus top and bottom power rails.',
    applications: ['Compact sensor experiments', 'Portable lab kits'],
    compatibleBoards: ['Arduino Nano', 'Arduino Micro', 'Raspberry Pi Pico'],
    datasheetUrl: 'https://en.wikipedia.org/wiki/Breadboard',
    sampleCode: '// 30 columns x (A-E + F-J) + +/- rails',
    width: 440,
    height: 220,
    pins: [],
    defaultProperties: { cols: 30, hasRails: true, style: 'half' },
  },
  {
    id: 'bb_mini',
    name: 'Mini Breadboard (170 Tie-Points)',
    group: 'Breadboards',
    subCategory: 'Mini Breadboard',
    symbol: 'BB-170',
    operatingVoltage: '0–15V DC',
    logicLevelV: 0,
    minVoltageV: 0,
    maxVoltageV: 15,
    currentRequirement: '1 A max',
    interfaceType: '17 Cols (A–E, F–J)',
    simulationSupport: 'full_electrical',
    simulationNote: 'Accurate 17-column A-E / F-J terminal strips (no side power rails).',
    description: 'Ultra-compact 170-point solderless breadboard commonly mounted on Arduino Proto Shields.',
    workingPrinciple: '17 vertical 5-hole strips on both sides of a central DIP gap.',
    applications: ['Shield prototyping', 'Small LED & button circuits'],
    compatibleBoards: ['Arduino Uno R3', 'ESP32'],
    datasheetUrl: 'https://en.wikipedia.org/wiki/Breadboard',
    sampleCode: '// 17 columns A-E & F-J',
    width: 280,
    height: 150,
    pins: [],
    defaultProperties: { cols: 17, hasRails: false, style: 'mini' },
  },
  {
    id: 'bb_solderless',
    name: 'Solderless Prototyping Breadboard (40-Col)',
    group: 'Breadboards',
    subCategory: 'Solderless Breadboard',
    symbol: 'BB-SL40',
    operatingVoltage: '0–15V DC',
    logicLevelV: 0,
    minVoltageV: 0,
    maxVoltageV: 15,
    currentRequirement: '1 A max',
    interfaceType: '40 Cols (A–E, F–J) + Power Rails',
    simulationSupport: 'full_electrical',
    simulationNote: 'Accurate 40-column strip continuity and power rails.',
    description: '40-column mid-size solderless breadboard with interlocking tabs.',
    workingPrinciple: 'Internal phosphor-bronze bus clips connect A–E and F–J columns independently.',
    applications: ['Multi-IC digital and analog circuits'],
    compatibleBoards: ['Arduino', 'ESP32', 'STM32 Blue Pill'],
    datasheetUrl: 'https://en.wikipedia.org/wiki/Breadboard',
    sampleCode: '// 40-column solderless breadboard',
    width: 560,
    height: 220,
    pins: [],
    defaultProperties: { cols: 40, hasRails: true, style: 'solderless' },
  },
  {
    id: 'bb_power_module',
    name: 'Breadboard Power Supply Module (MB102)',
    group: 'Breadboards',
    subCategory: 'Power Module',
    symbol: 'MB102',
    operatingVoltage: '6.5–12V DC in → 5V / 3.3V out',
    logicLevelV: 5,
    minVoltageV: 3.3,
    maxVoltageV: 5,
    currentRequirement: '700 mA max',
    interfaceType: 'Dual Rail (3.3V / 5V Switchable)',
    simulationSupport: 'full_electrical',
    simulationNote: 'Drives breadboard + / - power rails at selectable 3.3 V or 5 V.',
    description: 'Plug-in MB102 breadboard power adapter with AMS1117 5V & 3.3V regulators, barrel jack, and USB port.',
    workingPrinciple: 'Dual linear LDO regulators step 7–12 V barrel input down to regulated 5 V and 3.3 V rails.',
    applications: ['Powering breadboard sensors & MCUs safely'],
    compatibleBoards: ['Full-Size Breadboard', 'Half-Size Breadboard'],
    datasheetUrl: 'https://www.alldatasheet.com/view.jsp?Searchword=AMS1117',
    sampleCode: '// Toggle rail voltage between 3.3V and 5V in Properties',
    width: 90,
    height: 70,
    pins: rowPins([['VCC', 'power', '5V'], ['3V3', 'power', '3.3V'], ['GND', 'ground', '0V']], 32),
    defaultProperties: { outputVoltage: '5', railVoltageV: 5 },
  },
]

// ==================== MODULE 4: LED LIBRARY ====================
export const LEDS_CATALOG: HardwareCatalogItem[] = [
  ...LED_COLORS.map(c => ({
    id: `led_color_${c.name.toLowerCase().replace(/\s+/g, '_')}`,
    name: `${c.name} LED (5mm)`,
    group: 'LEDs' as const,
    subCategory: 'Single Colour LEDs',
    symbol: `LED-${c.name.slice(0, 3).toUpperCase()}`,
    operatingVoltage: `Vf = ${c.vf}V`,
    logicLevelV: 0 as const,
    minVoltageV: c.vf,
    maxVoltageV: 5,
    currentRequirement: '20 mA (use 220–330Ω resistor)',
    interfaceType: '2-Pin Polarized Diode',
    simulationSupport: 'full_electrical' as const,
    simulationNote: `True Vf = ${c.vf}V diode model; warns if powered without current-limiting resistor.`,
    description: `5mm ${c.name} Light-Emitting Diode with forward voltage Vf ≈ ${c.vf} V.`,
    workingPrinciple: 'Electroluminescence emits photons when forward current flows from Anode (+) to Cathode (−).',
    applications: ['Status indicators', 'GPIO output debugging'],
    compatibleBoards: ['All Microcontrollers'],
    datasheetUrl: 'https://en.wikipedia.org/wiki/Light-emitting_diode',
    sampleCode: `digitalWrite(13, HIGH); // Remember 220Ω series resistor!`,
    width: 56,
    height: 56,
    pins: rowPins([['A (+)', 'anode', `${c.vf}V`], ['K (-)', 'cathode', '0V']]),
    defaultProperties: { color: c.name, hex: c.hex, forwardVoltage: c.vf, brightness: 100 },
  })),
  ...([
    ['led_type_3mm', '3mm Standard LED', 'LED-3mm', 'Red', '#ef4444', 2.0, [['A (+)', 'anode', '2V'], ['K (-)', 'cathode', '0V']]],
    ['led_type_5mm', '5mm Standard LED', 'LED-5mm', 'Green', '#22c55e', 2.2, [['A (+)', 'anode', '2.2V'], ['K (-)', 'cathode', '0V']]],
    ['led_type_10mm', '10mm Jumbo LED', 'LED-10mm', 'Blue', '#3b82f6', 3.1, [['A (+)', 'anode', '3.1V'], ['K (-)', 'cathode', '0V']]],
    ['led_type_rgb', 'RGB LED (4-Pin)', 'RGB-LED', 'Multi', '#00d4aa', 2.2, [['R', 'anode', '2V'], ['COM', 'cathode', '0V'], ['G', 'anode', '2.2V'], ['B', 'anode', '3.1V']]],
    ['led_type_rgb_ca', 'Common Anode RGB LED', 'RGB-CA', 'Multi', '#a855f7', 2.2, [['R', 'cathode', '0V'], ['+V', 'anode', '5V'], ['G', 'cathode', '0V'], ['B', 'cathode', '0V']]],
    ['led_type_rgb_cc', 'Common Cathode RGB LED', 'RGB-CC', 'Multi', '#38bdf8', 2.2, [['R', 'anode', '2V'], ['GND', 'cathode', '0V'], ['G', 'anode', '2.2V'], ['B', 'anode', '3.1V']]],
    ['led_type_bicolor', 'Bi-Colour LED (Red/Green)', 'BI-LED', 'Red/Green', '#eab308', 2.0, [['R (+)', 'anode', '2V'], ['COM', 'cathode', '0V'], ['G (+)', 'anode', '2.2V']]],
    ['led_type_ws2812b', 'Addressable RGB LED (WS2812B)', 'WS2812B', 'RGB', '#00d4aa', 5.0, [['5V', 'power', '5V'], ['DIN', 'digital', '5V'], ['DOUT', 'digital', '5V'], ['GND', 'ground', '0V']]],
    ['led_type_neopixel', 'NeoPixel Ring / Pixel', 'NEOPIXEL', 'RGB', '#f472b6', 5.0, [['5V', 'power', '5V'], ['DIN', 'digital', '5V'], ['GND', 'ground', '0V']]],
    ['led_type_strip', 'Addressable LED Strip (WS2812)', 'LED-STRIP', 'RGB', '#06b6d4', 5.0, [['5V', 'power', '5V'], ['DIN', 'digital', '5V'], ['GND', 'ground', '0V']]],
    ['led_type_matrix_8x8', '8x8 LED Matrix (MAX7219)', '8x8-MAT', 'Red', '#ef4444', 5.0, [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['DIN', 'spi_mosi', '5V'], ['CS', 'spi_cs', '5V'], ['CLK', 'spi_sck', '5V']]],
    ['led_type_rgb_matrix', 'RGB LED Matrix (8x8 WS2812)', 'RGB-MAT', 'RGB', '#a855f7', 5.0, [['5V', 'power', '5V'], ['DIN', 'digital', '5V'], ['GND', 'ground', '0V']]],
    ['led_type_high_power', 'High Power 1W/3W Star LED', 'HP-LED', 'Cool White', '#e0f2fe', 3.4, [['A (+)', 'anode', '3.4V'], ['K (-)', 'cathode', '0V']]],
    ['led_type_7seg', 'Seven Segment Display (1-Digit)', '7-SEG', 'Red', '#ef4444', 2.0, [['A', 'anode', '2V'], ['B', 'anode', '2V'], ['C', 'anode', '2V'], ['D', 'anode', '2V'], ['COM', 'cathode', '0V']]],
  ] as const).map(([id, name, symbol, color, hex, vf, pins]) => ({
    id,
    name,
    group: 'LEDs' as const,
    subCategory: 'LED Types & Modules',
    symbol,
    operatingVoltage: `${vf}V`,
    logicLevelV: (vf >= 4 ? 5 : 0) as 3.3 | 5 | 0,
    minVoltageV: vf,
    maxVoltageV: 5.5,
    currentRequirement: id.includes('high_power') ? '350 mA – 700 mA' : id.includes('strip') ? '60 mA/LED' : '20 mA',
    interfaceType: id.includes('ws2812') || id.includes('neo') || id.includes('strip') ? '1-Wire NeoPixel (800 kHz)' : 'Diode / Multiplexed',
    simulationSupport: (id.includes('ws2812') || id.includes('matrix') ? 'behavioral_mcu' : 'full_electrical') as HardwareCatalogItem['simulationSupport'],
    simulationNote: 'Supports live color switching, brightness %, and GPIO/power drive visualization.',
    description: `${name} indicator / display element.`,
    workingPrinciple: 'PN electroluminescent junction or integrated constant-current WS2812/MAX7219 driver.',
    applications: ['Visual status', 'Numeric readouts', 'RGB lighting'],
    compatibleBoards: ['Arduino Uno R3', 'ESP32 DevKit V1', 'Raspberry Pi Pico'],
    datasheetUrl: `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(symbol)}`,
    sampleCode: `// Control ${name} via GPIO / PWM / FastLED`,
    width: Math.max(64, pins.length * 22 + 12),
    height: 60,
    pins: rowPins(pins as unknown as [string, HardwarePin['role'], string][]),
    defaultProperties: { color, hex, forwardVoltage: vf, brightness: 100 },
  })),
]

// ==================== MODULE 5: RESISTORS, CAPACITORS, CONNECTORS, POWER, INTERFACING, COMM ====================
function makePassiveList(
  group: HardwareLibraryGroup,
  subCategory: string,
  items: [string, string, string, Record<string, string | number | boolean>][]
): HardwareCatalogItem[] {
  return items.map(([id, name, symbol, defaultProperties]) => ({
    id,
    name,
    group,
    subCategory,
    symbol,
    operatingVoltage: '0–50V',
    logicLevelV: 0,
    minVoltageV: 0,
    maxVoltageV: 50,
    currentRequirement: '0.25W – 0.5W',
    interfaceType: defaultProperties.wiperPosition !== undefined ? '3-Pin Variable' : '2-Pin Passive',
    simulationSupport: 'full_electrical',
    simulationNote: 'Supports exact electrical resistance/capacitance calculations and current-limiting validation.',
    description: `${name} for breadboard and microcontroller circuits.`,
    workingPrinciple:
      group === 'Resistors'
        ? 'Limits current and divides voltage according to Ohm’s Law (V = I × R).'
        : 'Stores electric charge (Q = C × V) for decoupling, timing, and filtering.',
    applications: ['LED current limiting', 'Pull-up/pull-down', 'RC filtering & decoupling'],
    compatibleBoards: ['All Microcontrollers & Breadboards'],
    datasheetUrl: `https://en.wikipedia.org/wiki/${group === 'Resistors' ? 'Resistor' : 'Capacitor'}`,
    sampleCode: `// ${name}`,
    width: defaultProperties.wiperPosition !== undefined ? 80 : 72,
    height: 44,
    pins:
      defaultProperties.wiperPosition !== undefined
        ? rowPins([['1', 'passive', '0-5V'], ['W', 'analog', '0-5V'], ['2', 'passive', '0-5V']])
        : rowPins([['1', 'passive', '0-5V'], ['2', 'passive', '0-5V']]),
    defaultProperties,
  }))
}

export const RESISTORS_CATALOG = makePassiveList('Resistors', 'Fixed & Variable Resistors', [
  ['res_100', '100Ω Resistor', '100Ω', { resistance: '100' }],
  ['res_220', '220Ω Resistor (LED Standard)', '220Ω', { resistance: '220' }],
  ['res_330', '330Ω Resistor', '330Ω', { resistance: '330' }],
  ['res_470', '470Ω Resistor', '470Ω', { resistance: '470' }],
  ['res_1k', '1kΩ Resistor', '1kΩ', { resistance: '1 k' }],
  ['res_2k2', '2.2kΩ Resistor', '2.2kΩ', { resistance: '2.2 k' }],
  ['res_4k7', '4.7kΩ Resistor (I2C/1-Wire Pull-up)', '4.7kΩ', { resistance: '4.7 k' }],
  ['res_10k', '10kΩ Resistor (Button Pull-up/down)', '10kΩ', { resistance: '10 k' }],
  ['res_100k', '100kΩ Resistor', '100kΩ', { resistance: '100 k' }],
  ['res_1m', '1MΩ Resistor', '1MΩ', { resistance: '1 M' }],
  ['res_var', 'Variable Resistor (Rheostat)', 'RVAR', { resistance: '10 k' }],
  ['res_pot_10k', 'Potentiometer 10kΩ', 'POT10K', { resistance: '10 k', wiperPosition: 50 }],
  ['res_pot_100k', 'Potentiometer 100kΩ', 'POT100K', { resistance: '100 k', wiperPosition: 50 }],
  ['res_pullup', 'Pull-Up Resistor Network (10kΩ)', 'PULL-UP', { resistance: '10 k', config: 'pull-up' }],
  ['res_pulldown', 'Pull-Down Resistor Network (10kΩ)', 'PULL-DN', { resistance: '10 k', config: 'pull-down' }],
])

export const CAPACITORS_CATALOG = makePassiveList('Capacitors', 'Ceramic, Electrolytic & Variable', [
  ['cap_ceramic', 'Ceramic Disc Capacitor', 'C-CER', { capacitance: '100 n', type: 'ceramic' }],
  ['cap_electrolytic', 'Electrolytic Capacitor', 'C-ELEC', { capacitance: '100 µ', type: 'electrolytic' }],
  ['cap_10nf', '10nF Ceramic Capacitor (103)', '10nF', { capacitance: '10 n' }],
  ['cap_100nf', '100nF Decoupling Capacitor (104)', '100nF', { capacitance: '100 n' }],
  ['cap_1uf', '1µF Capacitor', '1µF', { capacitance: '1 µ' }],
  ['cap_10uf', '10µF Electrolytic Capacitor', '10µF', { capacitance: '10 µ' }],
  ['cap_100uf', '100µF Power Filter Capacitor', '100µF', { capacitance: '100 µ' }],
  ['cap_470uf', '470µF Bulk Filter Capacitor', '470µF', { capacitance: '470 µ' }],
  ['cap_variable', 'Variable Trimmer Capacitor', 'CVAR', { capacitance: '100 p' }],
])

function buildModuleCatalog(
  group: HardwareLibraryGroup,
  subCategory: string,
  defs: [
    string, // id
    string, // name
    string, // symbol
    string, // operatingVoltage
    3.3 | 5 | 0, // logicLevelV
    string, // current
    string, // interfaceType
    HardwareCatalogItem['simulationSupport'],
    string, // desc
    [string, HardwarePin['role'], string][],
    Record<string, string | number | boolean>?,
  ][]
): HardwareCatalogItem[] {
  return defs.map(([id, name, symbol, opV, logicV, curr, iface, simSup, desc, pins, defProps]) => ({
    id,
    name,
    group,
    subCategory,
    symbol,
    operatingVoltage: opV,
    logicLevelV: logicV,
    minVoltageV: logicV === 3.3 ? 3 : 0,
    maxVoltageV: logicV === 3.3 ? 3.6 : 12,
    currentRequirement: curr,
    interfaceType: iface,
    simulationSupport: simSup,
    simulationNote:
      simSup === 'pin_validated_only'
        ? 'Pinout, voltage safety, and wiring validated (RF/USB/complex protocol packets are not emulated at PHY layer).'
        : 'Supports behavioral MCU interaction, pin-level electrical checks, and live state updates.',
    description: desc,
    workingPrinciple: `${name} (${iface}) operating at ${opV}.`,
    applications: ['Embedded systems', 'Hardware prototyping', 'Robotics'],
    compatibleBoards: ['Arduino Uno R3', 'ESP32 DevKit V1', 'Raspberry Pi 4', 'STM32 Blue Pill'],
    datasheetUrl: `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(symbol)}`,
    sampleCode: `// ${name} example wiring`,
    width: Math.max(88, pins.length * 22 + 12),
    height: 62,
    pins: rowPins(pins),
    defaultProperties: defProps || {},
  }))
}

export const CONNECTORS_CATALOG = buildModuleCatalog('Connectors', 'Connectors & Jumpers', [
  ['conn_wire_mm', 'Jumper Wire (Male-to-Male)', 'M-M', '0–24V', 0, '2 A max', 'Jumper', 'full_electrical', 'Male-to-Male breadboard jumper wire (available in 7 colors).', [['END1', 'passive', '0-5V'], ['END2', 'passive', '0-5V']], { style: 'M-M', color: 'red' }],
  ['conn_wire_mf', 'Jumper Wire (Male-to-Female)', 'M-F', '0–24V', 0, '2 A max', 'Jumper', 'full_electrical', 'Male-to-Female jumper connecting breadboard holes to header pins.', [['M', 'passive', '0-5V'], ['F', 'passive', '0-5V']], { style: 'M-F', color: 'yellow' }],
  ['conn_wire_ff', 'Jumper Wire (Female-to-Female)', 'F-F', '0–24V', 0, '2 A max', 'Jumper', 'full_electrical', 'Female-to-Female jumper connecting MCU headers directly to sensors.', [['F1', 'passive', '0-5V'], ['F2', 'passive', '0-5V']], { style: 'F-F', color: 'blue' }],
  ['conn_usb_a', 'USB Type-A Breakout', 'USB-A', '5V', 5, '500 mA – 2 A', 'USB 2.0 Power/Data', 'pin_validated_only', 'Standard USB-A 4-pin breakout (VBUS, D-, D+, GND).', [['VBUS', 'power', '5V'], ['D-', 'digital', '3.3V'], ['D+', 'digital', '3.3V'], ['GND', 'ground', '0V']]],
  ['conn_usb_b', 'USB Type-B Connector', 'USB-B', '5V', 5, '500 mA', 'USB 2.0', 'pin_validated_only', 'Full-size USB-B connector used on Arduino Uno & Mega.', [['VBUS', 'power', '5V'], ['D-', 'digital', '3.3V'], ['D+', 'digital', '3.3V'], ['GND', 'ground', '0V']]],
  ['conn_micro_usb', 'Micro USB Breakout', 'µUSB', '5V', 5, '1.8 A', 'USB 2.0', 'pin_validated_only', '5-pin Micro-USB breakout for 5V power and serial data.', [['VBUS', 'power', '5V'], ['D-', 'digital', '3.3V'], ['D+', 'digital', '3.3V'], ['GND', 'ground', '0V']]],
  ['conn_usb_c', 'USB Type-C PD Breakout', 'USB-C', '5V (up to 20V)', 5, '3 A', 'USB-C', 'pin_validated_only', 'Reversible USB-C power & data breakout with 5.1k CC resistors.', [['VBUS', 'power', '5V'], ['CC1', 'passive', '3.3V'], ['D-', 'digital', '3.3V'], ['D+', 'digital', '3.3V'], ['GND', 'ground', '0V']]],
  ['conn_dc_barrel', 'DC Barrel Jack (5.5×2.1 mm)', 'DC-JACK', '5–24V', 5, '3 A', 'DC Power', 'full_electrical', 'Center-positive DC barrel power socket.', [['VIN (+)', 'power', '9V'], ['GND (-)', 'ground', '0V']]],
  ['conn_dupont', 'Dupont 4-Pin Housing', 'DUPONT', '0–12V', 0, '2 A', '2.54 mm Header', 'full_electrical', '2.54 mm pitch modular Dupont wire housing.', [['1', 'passive', '0-5V'], ['2', 'passive', '0-5V'], ['3', 'passive', '0-5V'], ['4', 'passive', '0-5V']]],
  ['conn_screw_term', 'Screw Terminal Block (2-Pin)', 'TERM-2', '0–300V', 0, '10 A', '5.08 mm Screw', 'full_electrical', 'PCB screw terminal block for motors and high-current wires.', [['1', 'passive', '0-12V'], ['2', 'passive', '0-12V']]],
  ['conn_jst', 'JST-PH 2-Pin Battery Connector', 'JST-PH', '3.7V', 0, '2 A', '2.0 mm JST', 'full_electrical', 'Polarized LiPo battery JST connector.', [['+', 'power', '3.7V'], ['-', 'ground', '0V']]],
  ['conn_pin_headers', 'Breakaway Pin Headers (1×4)', 'HDR', '0–12V', 0, '3 A', '2.54 mm', 'full_electrical', '2.54 mm pitch male/female PCB interconnect header.', [['1', 'passive', '0-5V'], ['2', 'passive', '0-5V'], ['3', 'passive', '0-5V'], ['4', 'passive', '0-5V']]],
  ['conn_female_headers', 'Female Socket Header (1×4)', 'F-HDR', '0–12V', 0, '3 A', '2.54 mm', 'full_electrical', '2.54 mm female receptacle strip.', [['1', 'passive', '0-5V'], ['2', 'passive', '0-5V'], ['3', 'passive', '0-5V'], ['4', 'passive', '0-5V']]],
  ['conn_male_headers', 'Male Pin Header (1×4)', 'M-HDR', '0–12V', 0, '3 A', '2.54 mm', 'full_electrical', '2.54 mm gold-plated male pin strip.', [['1', 'passive', '0-5V'], ['2', 'passive', '0-5V'], ['3', 'passive', '0-5V'], ['4', 'passive', '0-5V']]],
  ['conn_ic_socket', 'DIP-8 IC Socket', 'DIP-8', '0–15V', 0, '1 A', 'DIP-8', 'full_electrical', '8-pin IC socket protecting 555 timers and op-amps.', [['1', 'passive', '0-5V'], ['2', 'passive', '0-5V'], ['3', 'passive', '0-5V'], ['4', 'passive', '0-5V']]],
  ['conn_gpio_breakout', '40-Pin GPIO T-Cobbler Breakout', 'GPIO-BRK', '3.3V / 5V', 3.3, '1 A', 'Ribbon Breakout', 'pin_validated_only', 'Raspberry Pi 40-pin breadboard breakout adapter.', [['3V3', 'power', '3.3V'], ['5V', 'power', '5V'], ['SDA', 'i2c_sda', '3.3V'], ['SCL', 'i2c_scl', '3.3V'], ['GND', 'ground', '0V']]],
])

export const POWER_CATALOG = buildModuleCatalog('Power Supplies', 'Batteries, Regulators & Chargers', [
  ['pwr_9v_batt', '9V Alkaline Battery', '9V-BAT', '9V', 0, '500 mA', 'DC Source', 'full_electrical', 'Standard 9V PP3 battery for Arduino VIN or LM7805.', [['+', 'power', '9V'], ['-', 'ground', '0V']], { voltageV: 9 }],
  ['pwr_aa_holder', '4×AA Battery Holder (6V)', '4xAA', '6V', 0, '2 A', 'DC Source', 'full_electrical', '6V battery pack for servo motors and mobile robots.', [['+', 'power', '6V'], ['-', 'ground', '0V']], { voltageV: 6 }],
  ['pwr_18650', '18650 Li-Ion Cell (3.7V)', '18650', '3.7V (4.2V full)', 3.3, '5 A', 'Li-Ion Cell', 'full_electrical', 'High-capacity 2600 mAh rechargeable cylindrical Li-ion cell.', [['+', 'power', '3.7V'], ['-', 'ground', '0V']], { voltageV: 3.7 }],
  ['pwr_lipo_3v7', '3.7V Li-Ion / LiPo Pouch Battery', '3.7V-LI', '3.7V', 3.3, '2 A', 'LiPo Cell', 'full_electrical', 'Lightweight 3.7V LiPo cell for IoT nodes and wearables.', [['+', 'power', '3.7V'], ['-', 'ground', '0V']], { voltageV: 3.7 }],
  ['pwr_5v_supply', 'Regulated 5V DC Supply', '5V-PSU', '5.0V', 5, '2 A', 'Regulated DC', 'full_electrical', 'Clean regulated +5 V bench power rail.', [['+5V', 'power', '5V'], ['GND', 'ground', '0V']], { voltageV: 5 }],
  ['pwr_3v3_supply', 'Regulated 3.3V DC Supply', '3.3V-PSU', '3.3V', 3.3, '1 A', 'Regulated DC', 'full_electrical', 'Clean regulated +3.3 V power rail for ESP32/RP2040.', [['+3V3', 'power', '3.3V'], ['GND', 'ground', '0V']], { voltageV: 3.3 }],
  ['pwr_bb_module', 'Breadboard Dual Power Module', 'BB-PSU', '3.3V / 5V', 5, '700 mA', 'Dual Rail', 'full_electrical', 'Dual 3.3V & 5V breadboard rail power module.', [['5V', 'power', '5V'], ['3V3', 'power', '3.3V'], ['GND', 'ground', '0V']], { voltageV: 5 }],
  ['pwr_buck', 'LM2596 DC-DC Buck Converter', 'BUCK', '4–35V in → 1.25–30V out', 5, '3 A', 'Step-Down SMPS', 'full_electrical', 'High-efficiency switching step-down voltage regulator.', [['IN+', 'power', '12V'], ['IN-', 'ground', '0V'], ['OUT+', 'power', '5V'], ['OUT-', 'ground', '0V']], { outputV: 5 }],
  ['pwr_boost', 'MT3608 DC-DC Boost Converter', 'BOOST', '2–24V in → up to 28V out', 5, '2 A', 'Step-Up SMPS', 'full_electrical', 'Step-up switching converter boosting 3.7V LiPo to 5V/12V.', [['IN+', 'power', '3.7V'], ['IN-', 'ground', '0V'], ['OUT+', 'power', '5V'], ['OUT-', 'ground', '0V']], { outputV: 5 }],
  ['pwr_lm7805', 'LM7805 5V Linear Regulator', '7805', '7–35V in → 5V out', 5, '1 A', 'Linear LDO', 'full_electrical', 'Classic TO-220 +5 V linear voltage regulator.', [['IN', 'power', '9V'], ['GND', 'ground', '0V'], ['OUT', 'power', '5V']], { outputV: 5 }],
  ['pwr_ams1117', 'AMS1117-3.3V LDO Regulator', 'AMS1117', '4.5–12V in → 3.3V out', 3.3, '800 mA', 'Linear LDO', 'full_electrical', 'Low-dropout +3.3 V regulator for ESP8266/ESP32/sensors.', [['GND', 'ground', '0V'], ['OUT', 'power', '3.3V'], ['IN', 'power', '5V']], { outputV: 3.3 }],
  ['pwr_tp4056', 'TP4056 1A Li-Ion Charger Module', 'TP4056', '5V USB in → 4.2V Batt', 3.3, '1 A CC/CV', 'Li-Ion Charger', 'pin_validated_only', 'USB-C/Micro-USB single-cell 3.7V Li-ion CC/CV battery charger with DW01 protection.', [['IN+', 'power', '5V'], ['IN-', 'ground', '0V'], ['B+', 'power', '3.7V'], ['B-', 'ground', '0V'], ['OUT+', 'power', '3.7V']]],
  ['pwr_bms_protect', '1S BMS Battery Protection Module', 'BMS-1S', '3.0V – 4.2V', 3.3, '3 A cutoff', 'Protection', 'pin_validated_only', 'Over-charge, over-discharge, and short-circuit protection PCB for 18650 cells.', [['B+', 'power', '3.7V'], ['B-', 'ground', '0V'], ['P+', 'power', '3.7V'], ['P-', 'ground', '0V']]],
])

export const INTERFACING_CATALOG = buildModuleCatalog('Interfacing', 'Level Shifters & Drivers', [
  ['if_level_shifter', '4-Ch Logic Level Converter (3.3V ↔ 5V)', 'LVL-3V5V', '3.3V & 5V', 0, '50 mA', 'Bidirectional BSS138', 'full_electrical', 'Safely translates I2C/UART/GPIO signals between 5V Arduino and 3.3V ESP32/RPi/Sensors.', [['HV', 'power', '5V'], ['LV', 'power', '3.3V'], ['GND', 'ground', '0V'], ['HV1', 'digital', '5V'], ['LV1', 'digital', '3.3V']]],
  ['if_tca9548a', 'TCA9548A 8-Ch I2C Multiplexer', 'TCA9548A', '1.65V – 5.5V', 3.3, '10 mA', 'I2C Mux (0x70)', 'pin_validated_only', 'Allows connecting up to 8 identical-address I2C sensors on one bus.', [['VIN', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['SDA', 'i2c_sda', '3.3V-5V'], ['SCL', 'i2c_scl', '3.3V-5V']]],
  ['if_i2c_mod', 'PCF8574 I2C I/O Expander Module', 'PCF8574', '2.5V – 6V', 5, '25 mA', 'I2C (0x20/0x27)', 'behavioral_mcu', '8-bit I2C GPIO expander commonly used as LCD I2C backpack.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['SDA', 'i2c_sda', '5V'], ['SCL', 'i2c_scl', '5V']]],
  ['if_spi_mod', 'SPI Logic Isolation / Buffer Module', 'SPI-MOD', '3.3V – 5V', 3.3, '20 mA', 'SPI', 'pin_validated_only', 'Buffered SPI bus interface for long cable runs and SD cards.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V'], ['SCK', 'spi_sck', '3.3V'], ['CS', 'spi_cs', '3.3V']]],
  ['if_uart_usb', 'CP2102 USB-to-UART Converter', 'CP2102', '5V USB / 3.3V IO', 3.3, '100 mA', 'USB ↔ UART', 'pin_validated_only', 'Bridges PC USB port to 3.3V/5V MCU TX/RX serial lines.', [['3V3', 'power', '3.3V'], ['5V', 'power', '5V'], ['GND', 'ground', '0V'], ['TXD', 'uart_tx', '3.3V'], ['RXD', 'uart_rx', '3.3V']]],
  ['if_max485', 'MAX485 RS-485 Transceiver Module', 'MAX485', '5V', 5, '30 mA', 'RS-485 Differential', 'pin_validated_only', 'Long-distance (1200 m) noise-immune industrial RS-485 serial bus converter.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['DI', 'uart_tx', '5V'], ['RO', 'uart_rx', '5V'], ['A', 'digital', '5V'], ['B', 'digital', '5V']]],
  ['if_usb_ttl', 'FT232RL USB to TTL Serial Adapter', 'FT232RL', '3.3V / 5V', 5, '50 mA', 'USB ↔ TTL', 'pin_validated_only', 'FTDI programmer for Arduino Pro Mini & ESP32-CAM.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['TX', 'uart_tx', '5V'], ['RX', 'uart_rx', '5V'], ['DTR', 'digital', '5V']]],
  ['if_relay_driver', '1-Channel 5V Relay Module (Opto)', 'RELAY-1CH', '5V', 5, '70 mA', 'Digital Active-LOW', 'behavioral_mcu', 'Opto-isolated electromechanical relay driver switching up to 10 A AC/DC loads.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['IN', 'digital', '5V']]],
  ['if_mosfet_driver', 'IRF520 MOSFET Driver Module', 'MOSFET-DRV', '3.3V–5V ctrl / 24V load', 5, '5 A load', 'PWM / Digital', 'behavioral_mcu', 'High-side/low-side power MOSFET PWM driver for DC motors, solenoids, and LED strips.', [['SIG', 'pwm', '3.3V-5V'], ['VCC', 'power', '5V'], ['GND', 'ground', '0V']]],
  ['if_uln2003', 'ULN2003 7-Ch Darlington Driver', 'ULN2003', '5V – 12V', 5, '500 mA/ch', '4-Phase Stepper', 'behavioral_mcu', '7-channel Darlington transistor array for driving 28BYJ-48 stepper motors.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['IN1', 'digital', '5V'], ['IN2', 'digital', '5V'], ['IN3', 'digital', '5V'], ['IN4', 'digital', '5V']]],
  ['if_l293d', 'L293D Dual H-Bridge Driver IC', 'L293D', '5V logic / 4.5–36V motor', 5, '600 mA/ch', 'Dual H-Bridge', 'behavioral_mcu', '16-pin DIP dual H-bridge driver for bidirectional control of 2 DC motors.', [['VCC1', 'power', '5V'], ['GND', 'ground', '0V'], ['IN1', 'digital', '5V'], ['IN2', 'digital', '5V'], ['EN1', 'pwm', '5V']]],
  ['if_l298n', 'L298N Dual H-Bridge Motor Driver', 'L298N', '5V logic / 5–35V motor', 5, '2 A/ch', 'Dual H-Bridge', 'behavioral_mcu', 'Heavy-duty dual H-bridge module with onboard 5V regulator for robot chassis.', [['12V', 'power', '12V'], ['GND', 'ground', '0V'], ['5V', 'power', '5V'], ['ENA', 'pwm', '5V'], ['IN1', 'digital', '5V'], ['IN2', 'digital', '5V']]],
  ['if_tb6612fng', 'TB6612FNG MOSFET Motor Driver', 'TB6612', '2.7–5.5V logic / 15V motor', 3.3, '1.2 A/ch', 'Dual MOSFET H-Bridge', 'behavioral_mcu', 'Low-loss MOSFET dual motor driver superior to L298N for battery robots.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['PWMA', 'pwm', '3.3V-5V'], ['AIN1', 'digital', '3.3V-5V'], ['AIN2', 'digital', '3.3V-5V']]],
  ['if_a4988', 'A4988 Stepper Motor Driver', 'A4988', '3.3–5V logic / 8–35V motor', 5, '2 A', 'STEP / DIR', 'behavioral_mcu', 'Microstepping bipolar stepper driver (full to 1/16 step) with current limit.', [['VDD', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['STEP', 'digital', '3.3V-5V'], ['DIR', 'digital', '3.3V-5V']]],
  ['if_drv8825', 'DRV8825 High-Current Stepper Driver', 'DRV8825', '2.5–5V logic / 8.2–45V motor', 5, '2.5 A', 'STEP / DIR', 'behavioral_mcu', '1/32 microstepping NEMA-17/23 bipolar stepper driver.', [['VMOT', 'power', '12V'], ['GND', 'ground', '0V'], ['STEP', 'digital', '3.3V-5V'], ['DIR', 'digital', '3.3V-5V']]],
  ['if_pca9685', 'PCA9685 16-Ch 12-Bit PWM Servo Driver', 'PCA9685', '3.3V – 5V', 5, '10 mA logic', 'I2C (0x40)', 'behavioral_mcu', '16-channel I2C PWM controller for robotic arms and hexapods.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['SDA', 'i2c_sda', '3.3V-5V'], ['SCL', 'i2c_scl', '3.3V-5V']]],
  ['if_optocoupler', 'PC817 Optocoupler Isolation Module', 'PC817', '3.3V – 24V', 5, '20 mA', 'Optical Isolation', 'behavioral_mcu', 'Galvanically isolates MCU GPIO from noisy inductive or high-voltage circuits.', [['IN+', 'digital', '3.3V-5V'], ['IN-', 'ground', '0V'], ['OUT', 'digital', '5V'], ['GND', 'ground', '0V']]],
  ['if_transistor_drv', 'NPN Transistor Relay/Load Driver', 'Q-DRV', '3.3V – 5V', 5, '500 mA', 'GPIO Switching', 'full_electrical', '2N2222 + 1k base resistor + flyback diode low-side load switch.', [['IN', 'digital', '3.3V-5V'], ['VCC', 'power', '5V'], ['GND', 'ground', '0V']]],
])

export const COMMUNICATION_CATALOG = buildModuleCatalog('Communication', 'Wireless & Network Modules', [
  ['comm_hc05', 'HC-05 Bluetooth Classic (Master/Slave)', 'HC-05', '5V VCC / 3.3V RX', 3.3, '40 mA', 'UART (9600/38400)', 'pin_validated_only', 'Bluetooth 2.0 SPP wireless serial transceiver (use 1k/2k divider on RX from 5V Arduino TX).', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['TXD', 'uart_tx', '3.3V'], ['RXD', 'uart_rx', '3.3V']]],
  ['comm_hc06', 'HC-06 Bluetooth Slave Module', 'HC-06', '5V VCC / 3.3V RX', 3.3, '35 mA', 'UART (9600)', 'pin_validated_only', 'Bluetooth 2.0 SPP slave serial module for smartphone app control.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['TXD', 'uart_tx', '3.3V'], ['RXD', 'uart_rx', '3.3V']]],
  ['comm_hc12', 'HC-12 433 MHz Long-Range RF', 'HC-12', '3.2V – 5.5V', 3.3, '100 mA TX', 'UART (433 MHz)', 'pin_validated_only', 'SI4463 sub-GHz wireless UART transceiver up to 1 km line-of-sight.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['RXD', 'uart_rx', '3.3V'], ['TXD', 'uart_tx', '3.3V']]],
  ['comm_nrf24l01', 'NRF24L01 2.4 GHz Transceiver', 'NRF24L01', '3.3V ONLY (5V tolerant I/O)', 3.3, '13 mA', 'SPI (2.4 GHz)', 'pin_validated_only', 'Ultra-low-power 2.4 GHz ISM packet transceiver. VCC MUST be 3.3V (never 5V!).', [['VCC', 'power', '3.3V'], ['GND', 'ground', '0V'], ['CE', 'digital', '3.3V'], ['CSN', 'spi_cs', '3.3V'], ['SCK', 'spi_sck', '3.3V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V']]],
  ['comm_lora_sx1278', 'LoRa SX1278 (Ra-02 433 MHz)', 'SX1278', '3.3V ONLY', 3.3, '120 mA TX', 'SPI (LoRa)', 'pin_validated_only', 'Long-range (5–10 km) spread-spectrum LoRa transceiver. Strict 3.3V supply and logic.', [['3.3V', 'power', '3.3V'], ['GND', 'ground', '0V'], ['NSS', 'spi_cs', '3.3V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V'], ['SCK', 'spi_sck', '3.3V']]],
  ['comm_wifi', 'ESP-12F Wi-Fi Transceiver Module', 'WIFI', '3.3V ONLY', 3.3, '170 mA', 'UART / SPI', 'pin_validated_only', '802.11 b/g/n Wi-Fi networking module.', [['VCC', 'power', '3.3V'], ['GND', 'ground', '0V'], ['TX', 'uart_tx', '3.3V'], ['RX', 'uart_rx', '3.3V']]],
  ['comm_gsm_sim800l', 'GSM/GPRS SIM800L Quad-Band', 'SIM800L', '3.7V – 4.2V (2A peak!)', 3.3, '2000 mA burst', 'UART (AT Cmds)', 'pin_validated_only', 'Cellular SMS/GPRS module requiring a 3.7–4.2 V high-current LiPo/buck supply (NOT Arduino 5V/3.3V pin!).', [['VCC', 'power', '3.7V'], ['GND', 'ground', '0V'], ['TXD', 'uart_tx', '3.3V'], ['RXD', 'uart_rx', '3.3V']]],
  ['comm_gps', 'GPS Receiver Module (UART)', 'GPS-MOD', '3.3V – 5V', 3.3, '45 mA', 'UART (9600)', 'behavioral_mcu', 'NMEA GPS positioning module.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['TX', 'uart_tx', '3.3V'], ['RX', 'uart_rx', '3.3V']]],
  ['comm_rfid', 'RFID 13.56 MHz Module', 'RFID', '3.3V ONLY', 3.3, '26 mA', 'SPI', 'pin_validated_only', '13.56 MHz RFID smart-card communication module.', [['3V3', 'power', '3.3V'], ['GND', 'ground', '0V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V'], ['SCK', 'spi_sck', '3.3V'], ['SS', 'spi_cs', '3.3V']]],
  ['comm_w5500', 'W5500 Hardware TCP/IP Ethernet', 'W5500', '3.3V (5V tolerant)', 3.3, '130 mA', 'SPI (RJ45)', 'pin_validated_only', 'Hardwired TCP/IP 10/100 Ethernet controller module.', [['3V3', 'power', '3.3V'], ['GND', 'ground', '0V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V'], ['SCK', 'spi_sck', '3.3V'], ['SCS', 'spi_cs', '3.3V']]],
])

// ==================== MODULE 6: OUTPUTS, ACTUATORS & DISPLAYS (23) ====================
export const MOTORS_ACTUATORS_CATALOG = buildModuleCatalog('Motors & Actuators', 'Motors, Relays & Sound', [
  ['act_dc_motor', 'DC Geared Motor (TT / 130)', 'DC-MTR', '3V – 12V', 5, '250 mA (1 A stall)', '2-Pin DC / PWM', 'behavioral_mcu', 'Brushed DC motor; drive via L298N/MOSFET (never directly from MCU GPIO!).', [['M+', 'power', '6V'], ['M-', 'ground', '0V']], { rpm: 0 }],
  ['act_servo_sg90', 'Servo Motor (SG90 Micro 9g)', 'SG90', '4.8V – 6V', 5, '200 mA (650 mA stall)', '50 Hz PWM (0–180°)', 'behavioral_mcu', 'Micro hobby servo controlled by 1–2 ms pulse width on PWM pin.', [['SIG', 'pwm', '5V'], ['VCC', 'power', '5V'], ['GND', 'ground', '0V']], { angleDeg: 90 }],
  ['act_servo_mg996r', 'Servo Motor (MG996R High-Torque)', 'MG996R', '4.8V – 7.2V', 5, '900 mA (2.5 A stall)', '50 Hz PWM', 'behavioral_mcu', 'Metal-gear high-torque servo; power from external 5–6V PSU, share GND with MCU.', [['SIG', 'pwm', '5V'], ['VCC', 'power', '6V'], ['GND', 'ground', '0V']], { angleDeg: 90 }],
  ['act_stepper', 'Stepper Motor (NEMA-17 / 28BYJ)', 'STEPPER', '5V / 12V', 5, '1.2 A', '4-Wire Bipolar/Unipolar', 'behavioral_mcu', 'Precision brushless stepped motor requiring A4988 or ULN2003 driver.', [['A1', 'digital', '12V'], ['A2', 'digital', '12V'], ['B1', 'digital', '12V'], ['B2', 'digital', '12V']], { steps: 0 }],
  ['act_bldc', 'Brushless DC Motor (BLDC + ESC)', 'BLDC', '7.4V – 14.8V', 5, '10 A+', '50 Hz ESC PWM', 'behavioral_mcu', '3-phase drone BLDC motor controlled via ESC PWM throttle.', [['SIG', 'pwm', '5V'], ['5V', 'power', '5V'], ['GND', 'ground', '0V']], { throttlePct: 0 }],
  ['act_relay', 'Electromechanical Relay (SPDT 5V)', 'RELAY', '5V Coil', 5, '70 mA coil', 'Digital via Driver', 'behavioral_mcu', 'SPDT relay isolating high-power AC/DC loads from control logic.', [['COIL1', 'digital', '5V'], ['COIL2', 'ground', '0V'], ['COM', 'passive', '12V'], ['NO', 'passive', '12V']], { energized: false }],
  ['act_buzzer', 'Piezo Buzzer (Standard)', 'BUZZ', '3V – 5V', 5, '25 mA', 'Digital / PWM', 'behavioral_mcu', 'Compact piezoelectric acoustic indicator.', [['+', 'digital', '5V'], ['-', 'ground', '0V']], { frequencyHz: 0 }],
  ['act_active_buzzer', 'Active Buzzer (5V DC)', 'ACT-BUZ', '3.3V – 5V', 5, '30 mA', 'Digital ON/OFF', 'behavioral_mcu', 'Built-in oscillator buzzer emitting fixed ~2.3 kHz tone when powered HIGH.', [['+', 'digital', '5V'], ['-', 'ground', '0V']], { active: false }],
  ['act_passive_buzzer', 'Passive Buzzer (Tone / PWM)', 'PAS-BUZ', '3V – 5V', 5, '20 mA', 'PWM tone(pin, freq)', 'behavioral_mcu', 'Requires AC/PWM square wave (tone()) to play musical notes.', [['+', 'pwm', '5V'], ['-', 'ground', '0V']], { frequencyHz: 440 }],
  ['act_speaker', '8Ω 0.5W Dynamic Speaker', 'SPKR', '1–5V Audio', 0, '250 mA', 'PWM / Amp', 'behavioral_mcu', '8 Ω miniature speaker for melodies and audio synthesis (use resistor or amp).', [['+', 'pwm', '5V'], ['-', 'ground', '0V']]],
  ['act_fan', '5V/12V Brushless Cooling Fan', 'FAN', '5V / 12V', 5, '150 mA', 'DC / PWM', 'behavioral_mcu', 'Axial DC brushless cooling fan.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V']]],
  ['act_solenoid', 'Push-Pull DC Solenoid (12V)', 'SOLENOID', '12V', 5, '1 A', 'Driver Controlled', 'behavioral_mcu', 'Linear electromagnetic actuator requiring MOSFET/Relay driver + flyback diode.', [['+', 'power', '12V'], ['-', 'ground', '0V']]],
  ['act_water_pump', 'Submersible Mini Water Pump (5V)', 'PUMP', '3V – 6V', 5, '220 mA', 'Relay / MOSFET', 'behavioral_mcu', 'Centrifugal DC mini water pump for automated plant irrigation.', [['+', 'power', '5V'], ['-', 'ground', '0V']]],
])

export const DISPLAYS_CATALOG = buildModuleCatalog('Displays', 'LCD, OLED, TFT & Matrix Displays', [
  ['disp_lcd_16x2', 'LCD 16×2 Character Display (HD44780)', 'LCD16x2', '5V', 5, '20 mA', 'Parallel 4/8-bit', 'behavioral_mcu', 'Classic 16-column × 2-row alphanumeric LCD (RS, E, D4–D7).', [['VSS', 'ground', '0V'], ['VDD', 'power', '5V'], ['RS', 'digital', '5V'], ['E', 'digital', '5V'], ['D4', 'digital', '5V'], ['D5', 'digital', '5V'], ['D6', 'digital', '5V'], ['D7', 'digital', '5V']], { line1: 'ECE Virtual Lab', line2: 'Ready...' }],
  ['disp_lcd_20x4', 'LCD 20×4 Character Display', 'LCD20x4', '5V', 5, '30 mA', 'Parallel / I2C', 'behavioral_mcu', 'Large 20-column × 4-row industrial character LCD.', [['VSS', 'ground', '0V'], ['VDD', 'power', '5V'], ['RS', 'digital', '5V'], ['E', 'digital', '5V'], ['D4', 'digital', '5V'], ['D5', 'digital', '5V']]],
  ['disp_i2c_lcd', 'I2C LCD 16×2 (PCF8574 Backpack)', 'I2C-LCD', '5V', 5, '20 mA', 'I2C (0x27 / 0x3F)', 'behavioral_mcu', '4-wire I2C character LCD saving 10 MCU GPIO pins.', [['GND', 'ground', '0V'], ['VCC', 'power', '5V'], ['SDA', 'i2c_sda', '5V'], ['SCL', 'i2c_scl', '5V']], { line1: 'I2C LCD 0x27', line2: 'Sensor OK' }],
  ['disp_oled_096', 'OLED 0.96" 128×64 (SSD1306)', 'OLED-096', '3.3V – 5V', 3.3, '20 mA', 'I2C (0x3C)', 'behavioral_mcu', 'Crisp high-contrast 128×64 monochrome/dual-color I2C OLED.', [['GND', 'ground', '0V'], ['VCC', 'power', '3.3V-5V'], ['SCL', 'i2c_scl', '3.3V'], ['SDA', 'i2c_sda', '3.3V']], { line1: 'SSD1306 128x64', line2: 'Live Telemetry' }],
  ['disp_oled_13', 'OLED 1.3" 128×64 (SH1106)', 'OLED-13', '3.3V – 5V', 3.3, '22 mA', 'I2C / SPI', 'behavioral_mcu', 'Larger 1.3-inch SH1106 graphical OLED module.', [['GND', 'ground', '0V'], ['VCC', 'power', '3.3V-5V'], ['SCL', 'i2c_scl', '3.3V'], ['SDA', 'i2c_sda', '3.3V']]],
  ['disp_tft', 'TFT Color Display (1.8" / 2.4" ST7735)', 'TFT-LCD', '3.3V (5V VCC)', 3.3, '60 mA', 'SPI', 'behavioral_mcu', 'Full-color 16-bit RGB SPI TFT graphical display.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['CS', 'spi_cs', '3.3V'], ['RST', 'digital', '3.3V'], ['DC', 'digital', '3.3V'], ['MOSI', 'spi_mosi', '3.3V'], ['SCK', 'spi_sck', '3.3V']]],
  ['disp_touchscreen', 'ILI9341 2.8" SPI Touchscreen Display', 'TOUCH-TFT', '3.3V', 3.3, '80 mA', 'SPI + XPT2046 Touch', 'pin_validated_only', '240×320 QVGA resistive touchscreen TFT display.', [['VCC', 'power', '3.3V'], ['GND', 'ground', '0V'], ['CS', 'spi_cs', '3.3V'], ['MOSI', 'spi_mosi', '3.3V'], ['MISO', 'spi_miso', '3.3V'], ['SCK', 'spi_sck', '3.3V']]],
  ['disp_7seg', '4-Digit 7-Segment Display (TM1637)', 'TM1637', '3.3V – 5V', 5, '40 mA', '2-Wire CLK/DIO', 'behavioral_mcu', '4-digit multiplexed 7-segment numeric LED display.', [['VCC', 'power', '3.3V-5V'], ['GND', 'ground', '0V'], ['DIO', 'digital', '3.3V-5V'], ['CLK', 'digital', '3.3V-5V']], { text: '12:34' }],
  ['disp_led_matrix', '8×8 LED Dot Matrix Module', 'LED-MAT', '5V', 5, '80 mA', 'SPI (MAX7219)', 'behavioral_mcu', '64-LED programmable scrolling dot matrix display.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['DIN', 'spi_mosi', '5V'], ['CS', 'spi_cs', '5V'], ['CLK', 'spi_sck', '5V']]],
  ['disp_dot_matrix', '4-in-1 32×8 Dot Matrix (FC-16)', 'DOT-32x8', '5V', 5, '160 mA', 'SPI (MAX7219)', 'behavioral_mcu', 'Cascaded 32×8 scrolling message banner.', [['VCC', 'power', '5V'], ['GND', 'ground', '0V'], ['DIN', 'spi_mosi', '5V'], ['CS', 'spi_cs', '5V'], ['CLK', 'spi_sck', '5V']]],
])
