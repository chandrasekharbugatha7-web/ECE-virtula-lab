import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Info, Plus, Search } from 'lucide-react'
import { COMPONENT_LIBRARY } from '../data/componentLibrary'
import { EXPANDED_HARDWARE_CATALOG, HARDWARE_GROUP_ORDER } from '../data/expandedCatalog'
import { ComponentCategory, ComponentSpec } from '../types/circuit'
import { HardwareCatalogItem } from '../types/hardware'

interface ComponentLibraryPanelProps {
  labMode: 'schematic' | 'breadboard'
  armedSpec: ComponentSpec | null
  armedHardware: HardwareCatalogItem | null
  onArmSpec: (spec: ComponentSpec | null) => void
  onQuickAdd: (spec: ComponentSpec) => void
  onArmHardware: (item: HardwareCatalogItem | null) => void
  onQuickAddHardware: (item: HardwareCatalogItem) => void
  onOpenHardwareInfo: (item: HardwareCatalogItem) => void
}

const SCHEMATIC_CATEGORY_ORDER: ComponentCategory[] = [
  ComponentCategory.Passive,
  ComponentCategory.Sources,
  ComponentCategory.Semiconductor,
  ComponentCategory.AnalogIC,
  ComponentCategory.Digital,
  ComponentCategory.Instruments,
]

export const ComponentLibraryPanel: React.FC<ComponentLibraryPanelProps> = ({
  labMode,
  armedSpec,
  armedHardware,
  onArmSpec,
  onQuickAdd,
  onArmHardware,
  onQuickAddHardware,
  onOpenHardwareInfo,
}) => {
  const [search, setSearch] = useState('')
  const [browseHardwareInSchematic, setBrowseHardwareInSchematic] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    [ComponentCategory.Passive]: true,
    [ComponentCategory.Sources]: true,
    [ComponentCategory.Semiconductor]: true,
    [ComponentCategory.AnalogIC]: true,
    [ComponentCategory.Digital]: true,
    [ComponentCategory.Instruments]: true,
    Microcontrollers: true,
    Sensors: true,
    Breadboards: true,
    LEDs: false,
    Resistors: false,
    Capacitors: false,
    'Power Supplies': false,
    Connectors: false,
    Interfacing: false,
    Communication: false,
    'Motors & Actuators': false,
    Displays: false,
  })

  const showHardware = labMode === 'breadboard' || browseHardwareInSchematic

  const groupedSchematic = useMemo(() => {
    const q = search.trim().toLowerCase()
    return SCHEMATIC_CATEGORY_ORDER.map(cat => ({
      category: cat,
      items: COMPONENT_LIBRARY.filter(
        c =>
          c.category === cat &&
          (!q ||
            c.name.toLowerCase().includes(q) ||
            c.symbol.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q))
      ),
    })).filter(g => g.items.length > 0)
  }, [search])

  const groupedHardware = useMemo(() => {
    const q = search.trim().toLowerCase()
    return HARDWARE_GROUP_ORDER.map(group => ({
      group,
      items: EXPANDED_HARDWARE_CATALOG.filter(
        item =>
          item.group === group &&
          (!q ||
            item.name.toLowerCase().includes(q) ||
            item.symbol.toLowerCase().includes(q) ||
            item.subCategory.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q))
      ),
    })).filter(g => g.items.length > 0)
  }, [search])

  const toggleCategory = (cat: string) => {
    setExpanded(prev => ({ ...prev, [cat]: !prev[cat] }))
  }

  return (
    <aside className="w-68 w-64 bg-bg-secondary border-r border-border flex flex-col h-full select-none shrink-0">
      <div className="p-3 border-b border-border space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-fg">
            {showHardware
              ? `Hardware (${EXPANDED_HARDWARE_CATALOG.length})`
              : `Schematic (${COMPONENT_LIBRARY.length})`}
          </h2>
          {(armedSpec || armedHardware) && (
            <button
              onClick={() => {
                onArmSpec(null)
                onArmHardware(null)
              }}
              className="text-[11px] px-1.5 py-0.5 rounded bg-accent/20 text-accent hover:bg-accent/30"
            >
              Cancel
            </button>
          )}
        </div>

        {labMode === 'schematic' && (
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => setBrowseHardwareInSchematic(false)}
              className={`py-1 rounded text-[11px] font-medium border ${
                !browseHardwareInSchematic
                  ? 'bg-accent-dim text-accent border-accent/50'
                  : 'bg-card text-muted border-border hover:text-fg'
              }`}
            >
              MNA Parts ({COMPONENT_LIBRARY.length})
            </button>
            <button
              onClick={() => setBrowseHardwareInSchematic(true)}
              className={`py-1 rounded text-[11px] font-medium border ${
                browseHardwareInSchematic
                  ? 'bg-accent-dim text-accent border-accent/50'
                  : 'bg-card text-muted border-border hover:text-fg'
              }`}
            >
              Sensors/MCUs ({EXPANDED_HARDWARE_CATALOG.length})
            </button>
          </div>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              showHardware
                ? 'Search LM35, ESP32, SG90, OLED...'
                : 'Search resistor, 555, AND...'
            }
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-card border border-border rounded text-fg placeholder:text-muted focus:outline-none focus:border-accent"
          />
        </div>
        <p className="text-[11px] text-muted">
          {showHardware
            ? 'Drag to Breadboard Lab or click (i) for pinout & code.'
            : 'Drag onto canvas or click to place.'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {!showHardware &&
          groupedSchematic.map(({ category, items }) => {
            const isOpen = search.trim().length > 0 || expanded[category]
            return (
              <div key={category} className="border border-border rounded bg-card/50">
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-fg hover:bg-card transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-accent" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-muted" />
                    )}
                    {category}
                  </span>
                  <span className="text-[10px] text-muted font-mono">{items.length}</span>
                </button>

                {isOpen && (
                  <div className="grid grid-cols-2 gap-1.5 p-2 pt-0">
                    {items.map(spec => {
                      const isArmed = armedSpec?.id === spec.id
                      return (
                        <div
                          key={spec.id}
                          draggable
                          onDragStart={e => {
                            e.dataTransfer.setData('application/ece-component', spec.id)
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onClick={() => onArmSpec(isArmed ? null : spec)}
                          title={`${spec.name}: ${spec.description}`}
                          className={`group relative border rounded p-2 cursor-grab active:cursor-grabbing transition-all ${
                            isArmed
                              ? 'border-accent bg-accent-dim'
                              : 'border-border bg-bg-secondary hover:border-accent/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono font-bold text-accent">
                              {spec.symbol}
                            </span>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                onQuickAdd(spec)
                              }}
                              title={`Quick add ${spec.name}`}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-accent/20 text-muted hover:text-accent transition-opacity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-[11px] text-fg leading-tight mt-1 line-clamp-2">
                            {spec.name}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

        {showHardware &&
          groupedHardware.map(({ group, items }) => {
            const isOpen = search.trim().length > 0 || expanded[group]
            return (
              <div key={group} className="border border-border rounded bg-card/50">
                <button
                  onClick={() => toggleCategory(group)}
                  className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-fg hover:bg-card transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-accent" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-muted" />
                    )}
                    {group}
                  </span>
                  <span className="text-[10px] text-muted font-mono">{items.length}</span>
                </button>

                {isOpen && (
                  <div className="space-y-1 p-1.5 pt-0">
                    {items.map(item => {
                      const isArmed = armedHardware?.id === item.id
                      return (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={e => {
                            e.dataTransfer.setData('application/ece-hardware', item.id)
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onClick={() => {
                            if (labMode === 'breadboard') {
                              onArmHardware(isArmed ? null : item)
                            } else {
                              onOpenHardwareInfo(item)
                            }
                          }}
                          title={`${item.name} (${item.operatingVoltage})`}
                          className={`group flex items-center justify-between gap-1.5 border rounded px-2 py-1.5 cursor-grab active:cursor-grabbing transition-all ${
                            isArmed
                              ? 'border-accent bg-accent-dim'
                              : 'border-border bg-bg-secondary hover:border-accent/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-bold text-accent shrink-0">
                                {item.symbol}
                              </span>
                              <span className="text-[10px] text-muted truncate">
                                {item.subCategory}
                              </span>
                            </div>
                            <div className="text-[11px] text-fg leading-tight truncate">
                              {item.name}
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                onOpenHardwareInfo(item)
                              }}
                              title="Pinout, Specs & Sample Code"
                              className="p-1 rounded hover:bg-info/20 text-muted hover:text-info"
                            >
                              <Info className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                onQuickAddHardware(item)
                              }}
                              title="Place in Breadboard Lab"
                              className="p-1 rounded hover:bg-accent/20 text-muted hover:text-accent"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

        {((!showHardware && groupedSchematic.length === 0) ||
          (showHardware && groupedHardware.length === 0)) && (
          <div className="text-center py-8 text-xs text-muted">
            No matching components found.
          </div>
        )}
      </div>
    </aside>
  )
}
