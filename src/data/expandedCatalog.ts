import { HardwareCatalogItem, HardwareLibraryGroup } from '../types/hardware'
import {
  BREADBOARDS_CATALOG,
  CAPACITORS_CATALOG,
  COMMUNICATION_CATALOG,
  CONNECTORS_CATALOG,
  DISPLAYS_CATALOG,
  INTERFACING_CATALOG,
  LEDS_CATALOG,
  MOTORS_ACTUATORS_CATALOG,
  POWER_CATALOG,
  RESISTORS_CATALOG,
} from './hardwareModulesCatalog'
import { MICROCONTROLLERS_CATALOG } from './microcontrollersCatalog'
import { SENSORS_CATALOG } from './sensorsCatalog'

export const EXPANDED_HARDWARE_CATALOG: HardwareCatalogItem[] = [
  ...SENSORS_CATALOG,
  ...MICROCONTROLLERS_CATALOG,
  ...BREADBOARDS_CATALOG,
  ...LEDS_CATALOG,
  ...RESISTORS_CATALOG,
  ...CAPACITORS_CATALOG,
  ...CONNECTORS_CATALOG,
  ...POWER_CATALOG,
  ...INTERFACING_CATALOG,
  ...COMMUNICATION_CATALOG,
  ...MOTORS_ACTUATORS_CATALOG,
  ...DISPLAYS_CATALOG,
]

export const HARDWARE_GROUP_ORDER: HardwareLibraryGroup[] = [
  'Microcontrollers',
  'Sensors',
  'Breadboards',
  'LEDs',
  'Resistors',
  'Capacitors',
  'Power Supplies',
  'Connectors',
  'Interfacing',
  'Communication',
  'Motors & Actuators',
  'Displays',
]

const CATALOG_MAP = new Map<string, HardwareCatalogItem>(
  EXPANDED_HARDWARE_CATALOG.map(item => [item.id, item])
)

export function getHardwareCatalogItem(id: string): HardwareCatalogItem | undefined {
  return CATALOG_MAP.get(id)
}
