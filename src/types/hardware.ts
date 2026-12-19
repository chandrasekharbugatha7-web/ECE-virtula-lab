export type HardwareLibraryGroup =
  | 'Sensors'
  | 'Microcontrollers'
  | 'Breadboards'
  | 'LEDs'
  | 'Resistors'
  | 'Capacitors'
  | 'Connectors'
  | 'Power Supplies'
  | 'Interfacing'
  | 'Communication'
  | 'Motors & Actuators'
  | 'Displays'

export type PinSignalRole =
  | 'power'
  | 'ground'
  | 'digital'
  | 'analog'
  | 'pwm'
  | 'i2c_sda'
  | 'i2c_scl'
  | 'spi_mosi'
  | 'spi_miso'
  | 'spi_sck'
  | 'spi_cs'
  | 'uart_tx'
  | 'uart_rx'
  | 'onewire'
  | 'trigger'
  | 'echo'
  | 'passive'
  | 'anode'
  | 'cathode'

export interface HardwarePin {
  id: string
  name: string
  number?: number | string
  role: PinSignalRole
  voltageLevel: string // e.g., '5V', '3.3V', '3.3V-5V', '0V'
  capabilities?: string[] // e.g., ['GPIO', 'PWM', 'ADC', 'I2C']
  description?: string
  /** Local pixel offset relative to component origin on Breadboard Workbench */
  dx: number
  dy: number
}

export type SimulationSupportLevel = 'full_electrical' | 'behavioral_mcu' | 'pin_validated_only'

export interface HardwareCatalogItem {
  id: string
  name: string
  group: HardwareLibraryGroup
  subCategory: string
  symbol: string
  boardClass?: 'Microcontroller' | 'Single-Board Computer'
  operatingVoltage: string
  logicLevelV: 3.3 | 5 | 0 // 0 = passive / multi
  minVoltageV: number
  maxVoltageV: number
  currentRequirement: string
  interfaceType: string // Analog, Digital, I2C, SPI, UART, 1-Wire, PWM, Passive, Power
  simulationSupport: SimulationSupportLevel
  simulationNote: string
  description: string
  workingPrinciple: string
  applications: string[]
  compatibleBoards: string[]
  datasheetUrl: string
  sampleCode: string
  width: number
  height: number
  pins: HardwarePin[]
  defaultProperties: Record<string, string | number | boolean>
}

export type JumperWireStyle = 'M-M' | 'M-F' | 'F-F'

export interface BreadboardPlacement {
  instanceId: string
  catalogId: string
  label: string
  x: number
  y: number
  rotation: number // 0, 90, 180, 270
  properties: Record<string, string | number | boolean>
  /** Maps pin.id -> snapped breadboard hole id if inserted into a breadboard */
  snappedHoles?: Record<string, string>
}

export interface BreadboardWire {
  id: string
  fromEndpoint: string // `hole:<boardId>:<holeId>` or `pin:<instanceId>:<pinId>`
  toEndpoint: string
  color: string // red, black, yellow, green, blue, white, orange
  style: JumperWireStyle
}

export interface ConnectionRuleSuggestion {
  fromPin: HardwarePin
  toPin: HardwarePin
  wireColor: string
  rationale: string
}

export interface ConnectionValidationIssue {
  severity: 'error' | 'warning' | 'info'
  title: string
  message: string
  involvedEndpoints: string[]
}

export interface McuRuntimeState {
  running: boolean
  paused: boolean
  elapsedMs: number
  pinOutputs: Record<string, number> // `${instanceId}:${pinId}` -> voltage (0, 3.3, 5)
  pinModes: Record<string, 'INPUT' | 'OUTPUT' | 'PWM' | 'ANALOG'>
  serialOutput: string[]
  displayLines: Record<string, string[]> // LCD/OLED text per instanceId
  actuatorStates: Record<string, string> // Servo angle, motor RPM, buzzer Hz, LED brightness
  warnings: ConnectionValidationIssue[]
}
