import React, { useCallback, useEffect, useRef, useState } from 'react'
import { BottomPanel, BottomTab } from './components/BottomPanel'
import { BreadboardCanvas } from './components/BreadboardCanvas'
import { CalculatorsPanel } from './components/CalculatorsPanel'
import { CanvasTool, CircuitCanvas } from './components/CircuitCanvas'
import { ComponentInfoModal } from './components/ComponentInfoModal'
import { ComponentLibraryPanel } from './components/ComponentLibraryPanel'
import { ConnectionAssistantModal } from './components/ConnectionAssistantModal'
import { ExperimentModal } from './components/ExperimentModal'
import { McuBottomPanel, McuBottomTab } from './components/McuBottomPanel'
import { PropertiesPanel } from './components/PropertiesPanel'
import { SaveLoadModal } from './components/SaveLoadModal'
import { Toolbar } from './components/Toolbar'
import { WorkbenchRightPanel } from './components/WorkbenchRightPanel'
import { getComponentSpec, getDefaultLabelPrefix } from './data/componentLibrary'
import { getHardwareCatalogItem } from './data/expandedCatalog'
import { SAMPLE_CIRCUITS } from './data/sampleCircuits'
import { simulateAcSweep } from './engine/acSimulator'
import { buildAutoWiredSetup } from './engine/connectionAssistant'
import { WireRoutingMode } from './engine/wireRouter'
import {
  createEmptySequentialMemory,
  SequentialMemory,
  simulateDigitalCircuit,
} from './engine/digitalSimulator'
import { evaluateMcuWorkbench } from './engine/mcuRuntime'
import { simulateCircuitMNA } from './engine/mnaSimulator'
import {
  CircuitDocument,
  ComponentInstance,
  ComponentSpec,
  ComponentType,
  ExperimentDefinition,
  SimulationResult,
  SimulationSettings,
  WireEndpoint,
} from './types/circuit'
import {
  BreadboardPlacement,
  BreadboardWire,
  HardwareCatalogItem,
  JumperWireStyle,
  McuRuntimeState,
} from './types/hardware'
import {
  exportCanvasAsPng,
  exportCanvasAsSvg,
  exportCircuitAsJson,
  loadAutosave,
  saveAutosave,
  saveCircuitToStorage,
} from './utils/exportCircuit'
import { serializeEndpoint, snapPointToGrid } from './utils/geometry'

function makeInitialDocument(): CircuitDocument {
  const saved = loadAutosave()
  if (saved && saved.components && saved.components.length > 0) {
    return saved
  }
  return structuredClone(SAMPLE_CIRCUITS[1].circuit) // Voltage Divider starter circuit
}

const BB_STORAGE_KEY = 'ece-virtual-lab:breadboard-save'

function makeInitialBreadboardState(): {
  placements: BreadboardPlacement[]
  wires: BreadboardWire[]
  code: string
} {
  try {
    const raw = localStorage.getItem(BB_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.placements) && parsed.placements.length > 0) {
        return {
          placements: parsed.placements,
          wires: Array.isArray(parsed.wires) ? parsed.wires : [],
          code: typeof parsed.code === 'string' ? parsed.code : '',
        }
      }
    }
  } catch {
    // fallback to starter setup
  }
  const starter = buildAutoWiredSetup('mcu_arduino_uno_r3', 'sensor_hcsr04')!
  const ledSpec = getHardwareCatalogItem('led_color_red')!
  const resSpec = getHardwareCatalogItem('res_220')!
  return {
    placements: [
      ...starter.placements,
      {
        instanceId: 'res_1',
        catalogId: resSpec.id,
        label: 'R1 (220Ω)',
        x: 340,
        y: 332,
        rotation: 0,
        properties: { ...resSpec.defaultProperties },
      },
      {
        instanceId: 'led_1',
        catalogId: ledSpec.id,
        label: 'LED1',
        x: 420,
        y: 332,
        rotation: 0,
        properties: { ...ledSpec.defaultProperties },
      },
    ],
    wires: [
      ...starter.wires,
      { id: 'w_led_1', fromEndpoint: 'pin:mcu_1:d13_sck', toEndpoint: 'hole:bb_1:A_10', color: '#eab308', style: 'M-F' },
      { id: 'w_led_2', fromEndpoint: 'hole:bb_1:E_10', toEndpoint: 'pin:led_1:a_pos', color: '#f97316', style: 'M-M' },
      { id: 'w_led_3', fromEndpoint: 'pin:led_1:k_neg', toEndpoint: 'pin:res_1:1', color: '#22c55e', style: 'M-M' },
      { id: 'w_led_4', fromEndpoint: 'pin:res_1:2', toEndpoint: 'pin:mcu_1:gnd', color: '#1e293b', style: 'M-F' },
    ],
    code: `void setup() {\n  pinMode(13, OUTPUT);\n  Serial.begin(9600);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n  Serial.println("D13 LED ON");\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}`,
  }
}

export function App() {
  const [labMode, setLabMode] = useState<'schematic' | 'breadboard'>('schematic')
  const [doc, setDoc] = useState<CircuitDocument>(makeInitialDocument)
  const [historyPast, setHistoryPast] = useState<CircuitDocument[]>([])
  const [historyFuture, setHistoryFuture] = useState<CircuitDocument[]>([])

  // Breadboard & MCU Workbench State
  const initialBb = useRef(makeInitialBreadboardState())
  const [bbPlacements, setBbPlacements] = useState<BreadboardPlacement[]>(initialBb.current.placements)
  const [bbWires, setBbWires] = useState<BreadboardWire[]>(initialBb.current.wires)
  const [bbHistoryPast, setBbHistoryPast] = useState<{ placements: BreadboardPlacement[]; wires: BreadboardWire[] }[]>([])
  const [bbHistoryFuture, setBbHistoryFuture] = useState<{ placements: BreadboardPlacement[]; wires: BreadboardWire[] }[]>([])
  const [bbCode, setBbCode] = useState<string>(initialBb.current.code)
  const [bbSelectedId, setBbSelectedId] = useState<string | null>(null)
  const [bbSelectedWireId, setBbSelectedWireId] = useState<string | null>(null)
  const [armedHardware, setArmedHardware] = useState<HardwareCatalogItem | null>(null)
  const [wireColor, setWireColor] = useState<string>('#ef4444')
  const [wireStyle, setWireStyle] = useState<JumperWireStyle>('M-M')
  const [routingMode, setRoutingMode] = useState<WireRoutingMode>('orthogonal')
  const [bbZoom, setBbZoom] = useState<number>(1)
  const [bbPan, setBbPan] = useState<{ x: number; y: number }>({ x: 80, y: 40 })
  const [bbRuntime, setBbRuntime] = useState<McuRuntimeState | null>(null)
  const [bbRunning, setBbRunning] = useState<boolean>(false)
  const [bbPaused, setBbPaused] = useState<boolean>(false)
  const [bbBottomTab, setBbBottomTab] = useState<McuBottomTab>('serial')
  const [bbElapsedMs, setBbElapsedMs] = useState<number>(0)

  const [infoHardwareSpec, setInfoHardwareSpec] = useState<HardwareCatalogItem | null>(null)
  const [assistantState, setAssistantState] = useState<{ open: boolean; moduleId?: string }>({
    open: false,
  })

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null)
  const [clipboard, setClipboard] = useState<ComponentInstance[]>([])

  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [tool, setTool] = useState<CanvasTool>('select')
  const [armedSpec, setArmedSpec] = useState<ComponentSpec | null>(null)
  const [showNodeVoltages, setShowNodeVoltages] = useState<boolean>(true)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 30 })

  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null)
  const [simulationError, setSimulationError] = useState<string | null>(null)
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    'ECE Virtual Lab initialized. Place components, wire terminals, and click Run to simulate.',
  ])

  const [bottomTab, setBottomTab] = useState<BottomTab>('measurements')
  const [bottomCollapsed, setBottomCollapsed] = useState<boolean>(false)
  const [isRunningLive, setIsRunningLive] = useState<boolean>(false)

  const [calculatorsOpen, setCalculatorsOpen] = useState(false)
  const [experimentsOpen, setExperimentsOpen] = useState(false)
  const [saveModalState, setSaveModalState] = useState<{
    open: boolean
    tab: 'samples' | 'saved'
  }>({ open: false, tab: 'samples' })
  const [toast, setToast] = useState<string | null>(null)

  const svgRef = useRef<SVGSVGElement>(null)
  const seqMemRef = useRef<SequentialMemory>(createEmptySequentialMemory())
  const clockCycleRef = useRef<number>(0)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }, [])

  // Persist theme attribute & autosave
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  useEffect(() => {
    saveAutosave(doc)
  }, [doc])

  const commitDoc = useCallback((updater: (prev: CircuitDocument) => CircuitDocument) => {
    setDoc(prev => {
      const next = updater(prev)
      setHistoryPast(past => [...past.slice(-39), structuredClone(prev)])
      setHistoryFuture([])
      return next
    })
  }, [])

  const handleUndo = useCallback(() => {
    setHistoryPast(past => {
      if (past.length === 0) return past
      const previous = past[past.length - 1]
      setHistoryFuture(future => [structuredClone(doc), ...future])
      setDoc(previous)
      setSelectedIds([])
      setSelectedWireId(null)
      return past.slice(0, -1)
    })
  }, [doc])

  const handleRedo = useCallback(() => {
    setHistoryFuture(future => {
      if (future.length === 0) return future
      const next = future[0]
      setHistoryPast(past => [...past, structuredClone(doc)])
      setDoc(next)
      setSelectedIds([])
      setSelectedWireId(null)
      return future.slice(1)
    })
  }, [doc])

  const runSimulationOnce = useCallback(
    (targetDoc: CircuitDocument = doc, clockEdge = false) => {
      try {
        if (targetDoc.settings.mode === 'digital') {
          const res = simulateDigitalCircuit(
            targetDoc.components,
            targetDoc.wires,
            targetDoc.junctions,
            seqMemRef.current,
            clockEdge,
            clockCycleRef.current
          )
          setSimulationResult(res)
          setSimulationError(null)
          setConsoleLogs(prev => [...prev.slice(-40), ...res.logs])
        } else if (targetDoc.settings.mode === 'ac') {
          const res = simulateAcSweep(
            targetDoc.components,
            targetDoc.wires,
            targetDoc.junctions,
            targetDoc.settings
          )
          setSimulationResult(res)
          setSimulationError(null)
          setConsoleLogs(prev => [...prev.slice(-40), ...res.logs])
          setBottomTab('bode')
        } else {
          const res = simulateCircuitMNA(
            targetDoc.components,
            targetDoc.wires,
            targetDoc.junctions,
            targetDoc.settings
          )
          setSimulationResult(res)
          setSimulationError(null)
          setConsoleLogs(prev => [...prev.slice(-40), ...res.logs])
          if (targetDoc.settings.mode === 'transient' && bottomTab === 'measurements') {
            setBottomTab('oscilloscope')
          }
        }
      } catch (err: any) {
        const msg = err?.message || 'Simulation failed.'
        setSimulationError(msg)
        setSimulationResult(null)
        setConsoleLogs(prev => [...prev.slice(-40), `[ERROR] ${msg}`])
      }
    },
    [doc, bottomTab]
  )

  const handleStepClock = useCallback(() => {
    clockCycleRef.current += 1
    const updatedDoc: CircuitDocument = {
      ...doc,
      components: doc.components.map(c =>
        c.type === ComponentType.ClockSource
          ? { ...c, properties: { ...c.properties, state: '1' } }
          : c
      ),
    }
    setDoc(updatedDoc)
    runSimulationOnce(updatedDoc, true)
    setTimeout(() => {
      setDoc(curr => ({
        ...curr,
        components: curr.components.map(c =>
          c.type === ComponentType.ClockSource
            ? { ...c, properties: { ...c.properties, state: '0' } }
            : c
        ),
      }))
    }, 180)
  }, [doc, runSimulationOnce])

  // Live simulation loop for Schematic Lab
  useEffect(() => {
    if (!isRunningLive || labMode !== 'schematic') return
    const timer = setInterval(() => {
      if (doc.settings.mode === 'digital') {
        handleStepClock()
      } else {
        runSimulationOnce(doc, false)
      }
    }, 700)
    return () => clearInterval(timer)
  }, [isRunningLive, labMode, doc, handleStepClock, runSimulationOnce])

  // Live simulation loop for Breadboard & MCU Workbench
  useEffect(() => {
    if (!bbRunning || bbPaused || labMode !== 'breadboard') return
    const timer = setInterval(() => {
      setBbElapsedMs(prev => {
        const next = prev + 500
        setBbRuntime(evaluateMcuWorkbench(bbPlacements, bbWires, bbCode, next))
        return next
      })
    }, 500)
    return () => clearInterval(timer)
  }, [bbRunning, bbPaused, labMode, bbPlacements, bbWires, bbCode])

  const commitBreadboard = useCallback(
    (nextPlacements: BreadboardPlacement[], nextWires: BreadboardWire[]) => {
      setBbHistoryPast(past => [
        ...past.slice(-39),
        { placements: structuredClone(bbPlacements), wires: structuredClone(bbWires) },
      ])
      setBbHistoryFuture([])
      setBbPlacements(nextPlacements)
      setBbWires(nextWires)
    },
    [bbPlacements, bbWires]
  )

  const handleBbUndo = useCallback(() => {
    setBbHistoryPast(past => {
      if (past.length === 0) return past
      const prev = past[past.length - 1]
      setBbHistoryFuture(f => [
        { placements: structuredClone(bbPlacements), wires: structuredClone(bbWires) },
        ...f,
      ])
      setBbPlacements(prev.placements)
      setBbWires(prev.wires)
      setBbSelectedId(null)
      setBbSelectedWireId(null)
      return past.slice(0, -1)
    })
  }, [bbPlacements, bbWires])

  const handleBbRedo = useCallback(() => {
    setBbHistoryFuture(future => {
      if (future.length === 0) return future
      const next = future[0]
      setBbHistoryPast(p => [
        ...p,
        { placements: structuredClone(bbPlacements), wires: structuredClone(bbWires) },
      ])
      setBbPlacements(next.placements)
      setBbWires(next.wires)
      setBbSelectedId(null)
      setBbSelectedWireId(null)
      return future.slice(1)
    })
  }, [bbPlacements, bbWires])

  const handlePlaceHardware = useCallback(
    (spec: HardwareCatalogItem, pos: { x: number; y: number }) => {
      const id = `hw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`
      const existingCount = bbPlacements.filter(p => p.catalogId === spec.id).length
      const next: BreadboardPlacement = {
        instanceId: id,
        catalogId: spec.id,
        label: `${spec.symbol}${existingCount > 0 ? existingCount + 1 : ''}`,
        x: Math.round(pos.x / 4) * 4,
        y: Math.round(pos.y / 4) * 4,
        rotation: 0,
        properties: { ...spec.defaultProperties },
      }
      commitBreadboard([...bbPlacements, next], bbWires)
      setBbSelectedId(id)
      setBbSelectedWireId(null)
      setArmedHardware(null)
      if (spec.group === 'Microcontrollers' && (!bbCode || bbCode.trim().length === 0)) {
        setBbCode(spec.sampleCode)
      }
    },
    [bbPlacements, bbWires, bbCode, commitBreadboard]
  )

  const handleMoveHardware = useCallback(
    (id: string, pos: { x: number; y: number }, commitHistory: boolean) => {
      // Never shift wire endpoints or auto-snap to nearby holes; preserve exact component ID & pin IDs
      const nextPlacements = bbPlacements.map(p =>
        p.instanceId === id ? { ...p, x: pos.x, y: pos.y } : p
      )
      if (commitHistory) {
        commitBreadboard(nextPlacements, bbWires)
      } else {
        setBbPlacements(nextPlacements)
      }
    },
    [bbPlacements, bbWires, commitBreadboard]
  )

  const generateUniqueLabel = (type: ComponentType, existing: ComponentInstance[]) => {
    const prefix = getDefaultLabelPrefix(type)
    if (type === ComponentType.Ground) return 'GND'
    let idx = 1
    const labels = new Set(existing.map(c => c.label))
    while (labels.has(`${prefix}${idx}`)) idx++
    return `${prefix}${idx}`
  }

  const handlePlaceComponent = useCallback(
    (spec: ComponentSpec, pos: { x: number; y: number }) => {
      const snapped = snapPointToGrid(pos)
      const id = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      commitDoc(prev => {
        const newComp: ComponentInstance = {
          id,
          type: spec.id,
          label: generateUniqueLabel(spec.id, prev.components),
          position: snapped,
          rotation: 0,
          properties: { ...spec.defaultProperties },
        }
        return { ...prev, components: [...prev.components, newComp] }
      })
      setSelectedIds([id])
      setSelectedWireId(null)
      setArmedSpec(null)
    },
    [commitDoc]
  )

  const handleQuickAdd = useCallback(
    (spec: ComponentSpec) => {
      const offset = (doc.components.length % 6) * 20
      handlePlaceComponent(spec, { x: 260 + offset, y: 180 + offset })
    },
    [doc.components.length, handlePlaceComponent]
  )

  const handleMoveComponents = useCallback(
    (moves: { id: string; x: number; y: number }[], recordHistory: boolean) => {
      const moveMap = new Map(moves.map(m => [m.id, { x: m.x, y: m.y }]))
      const apply = (prev: CircuitDocument): CircuitDocument => ({
        ...prev,
        components: prev.components.map(c =>
          moveMap.has(c.id) ? { ...c, position: moveMap.get(c.id)! } : c
        ),
      })
      if (recordHistory) commitDoc(apply)
      else setDoc(apply)
    },
    [commitDoc]
  )

  const handleAddWire = useCallback(
    (from: WireEndpoint, to: WireEndpoint) => {
      const k1 = serializeEndpoint(from)
      const k2 = serializeEndpoint(to)
      if (k1 === k2) return
      commitDoc(prev => {
        const exists = prev.wires.some(
          w =>
            (serializeEndpoint(w.from) === k1 && serializeEndpoint(w.to) === k2) ||
            (serializeEndpoint(w.from) === k2 && serializeEndpoint(w.to) === k1)
        )
        if (exists) return prev
        return {
          ...prev,
          wires: [...prev.wires, { id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, from, to }],
        }
      })
    },
    [commitDoc]
  )

  const handleSplitWireWithJunction = useCallback(
    (wireId: string, point: { x: number; y: number }, connectFrom?: WireEndpoint) => {
      commitDoc(prev => {
        const target = prev.wires.find(w => w.id === wireId)
        if (!target) return prev
        const jId = `j_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`
        const jEp: WireEndpoint = { kind: 'junction', junctionId: jId }
        const remaining = prev.wires.filter(w => w.id !== wireId)
        const newWires = [
          ...remaining,
          { id: `${wireId}_a`, from: target.from, to: jEp },
          { id: `${wireId}_b`, from: jEp, to: target.to },
        ]
        if (connectFrom) {
          newWires.push({
            id: `w_${Date.now()}`,
            from: connectFrom,
            to: jEp,
          })
        }
        return {
          ...prev,
          junctions: [...prev.junctions, { id: jId, x: point.x, y: point.y }],
          wires: newWires,
        }
      })
    },
    [commitDoc]
  )

  const handleMoveJunction = useCallback(
    (id: string, pos: { x: number; y: number }, recordHistory: boolean) => {
      const apply = (prev: CircuitDocument): CircuitDocument => ({
        ...prev,
        junctions: prev.junctions.map(j => (j.id === id ? { ...j, x: pos.x, y: pos.y } : j)),
      })
      if (recordHistory) commitDoc(apply)
      else setDoc(apply)
    },
    [commitDoc]
  )

  const handleUpdateWireWaypoints = useCallback(
    (wireId: string, waypoints: { x: number; y: number }[]) => {
      setDoc(prev => ({
        ...prev,
        wires: prev.wires.map(w => (w.id === wireId ? { ...w, waypoints } : w)),
      }))
    },
    []
  )

  const handleDeleteSelected = useCallback(() => {
    if (selectedWireId) {
      commitDoc(prev => ({
        ...prev,
        wires: prev.wires.filter(w => w.id !== selectedWireId),
      }))
      setSelectedWireId(null)
      return
    }
    if (selectedIds.length === 0) return
    const idSet = new Set(selectedIds)
    commitDoc(prev => ({
      ...prev,
      components: prev.components.filter(c => !idSet.has(c.id)),
      wires: prev.wires.filter(
        w =>
          !(w.from.kind === 'terminal' && w.from.componentId && idSet.has(w.from.componentId)) &&
          !(w.to.kind === 'terminal' && w.to.componentId && idSet.has(w.to.componentId))
      ),
    }))
    setSelectedIds([])
  }, [selectedIds, selectedWireId, commitDoc])

  const handleRotateSelected = useCallback(() => {
    if (selectedIds.length === 0) return
    const idSet = new Set(selectedIds)
    commitDoc(prev => ({
      ...prev,
      components: prev.components.map(c =>
        idSet.has(c.id) ? { ...c, rotation: (c.rotation + 90) % 360 } : c
      ),
    }))
  }, [selectedIds, commitDoc])

  const handleCopy = useCallback(() => {
    if (selectedIds.length === 0) return
    const idSet = new Set(selectedIds)
    setClipboard(structuredClone(doc.components.filter(c => idSet.has(c.id))))
    showToast(`Copied ${selectedIds.length} component(s)`)
  }, [selectedIds, doc.components, showToast])

  const handlePaste = useCallback(() => {
    if (clipboard.length === 0) return
    const newIds: string[] = []
    commitDoc(prev => {
      const additions = clipboard.map(orig => {
        const id = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        newIds.push(id)
        return {
          ...structuredClone(orig),
          id,
          label: generateUniqueLabel(orig.type, [...prev.components]),
          position: { x: orig.position.x + 40, y: orig.position.y + 40 },
        }
      })
      return { ...prev, components: [...prev.components, ...additions] }
    })
    setSelectedIds(newIds)
  }, [clipboard, commitDoc])

  const handleToggleInteractiveComponent = useCallback(
    (componentId: string) => {
      let nextDoc: CircuitDocument | null = null
      commitDoc(prev => {
        const updated: CircuitDocument = {
          ...prev,
          components: prev.components.map(c => {
            if (c.id !== componentId) return c
            if (c.type === ComponentType.Switch || c.type === ComponentType.PushButton) {
              const nextState = String(c.properties.state) === 'closed' ? 'open' : 'closed'
              return { ...c, properties: { ...c.properties, state: nextState } }
            }
            if (c.type === ComponentType.LogicInput || c.type === ComponentType.ClockSource) {
              const nextState = String(c.properties.state) === '1' ? '0' : '1'
              return { ...c, properties: { ...c.properties, state: nextState } }
            }
            return c
          }),
        }
        nextDoc = updated
        return updated
      })
      if (simulationResult && nextDoc) {
        setTimeout(() => runSimulationOnce(nextDoc!, false), 0)
      }
    },
    [commitDoc, simulationResult, runSimulationOnce]
  )

  const handleFitScreen = useCallback(
    (targetDoc: CircuitDocument = doc) => {
      if (targetDoc.components.length === 0) {
        setZoom(1)
        setPan({ x: 40, y: 30 })
        return
      }
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const c of targetDoc.components) {
        minX = Math.min(minX, c.position.x - 60)
        minY = Math.min(minY, c.position.y - 60)
        maxX = Math.max(maxX, c.position.x + 60)
        maxY = Math.max(maxY, c.position.y + 60)
      }
      const w = Math.max(200, maxX - minX)
      const h = Math.max(200, maxY - minY)
      const fittedZoom = Math.min(1.4, Math.max(0.5, Math.min(680 / w, 380 / h)))
      setZoom(Number(fittedZoom.toFixed(2)))
      setPan({ x: Math.round(60 - minX * fittedZoom), y: Math.round(40 - minY * fittedZoom) })
    },
    [doc]
  )

  const handleLoadCircuitDocument = useCallback(
    (loaded: CircuitDocument) => {
      seqMemRef.current = createEmptySequentialMemory()
      clockCycleRef.current = 0
      setIsRunningLive(false)
      commitDoc(() => loaded)
      setSelectedIds([])
      setSelectedWireId(null)
      setSimulationResult(null)
      setSimulationError(null)
      handleFitScreen(loaded)
      if (loaded.settings.mode === 'digital') setBottomTab('digital')
      else if (loaded.settings.mode === 'ac') setBottomTab('bode')
      else if (loaded.settings.mode === 'transient') setBottomTab('oscilloscope')
      else setBottomTab('measurements')
      showToast(`Loaded "${loaded.name}"`)
      setTimeout(() => runSimulationOnce(loaded, false), 50)
    },
    [commitDoc, handleFitScreen, runSimulationOnce, showToast]
  )

  const handleLoadExperiment = useCallback(
    (circuit: CircuitDocument, exp: ExperimentDefinition) => {
      handleLoadCircuitDocument(circuit)
      setConsoleLogs(prev => [
        ...prev.slice(-30),
        `Loaded Experiment #${exp.number}: ${exp.name} (${exp.formula})`,
      ])
    },
    [handleLoadCircuitDocument]
  )

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      if (e.key === 'Escape') {
        setArmedSpec(null)
        setArmedHardware(null)
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (labMode === 'breadboard') {
          if (bbSelectedWireId) {
            commitBreadboard(bbPlacements, bbWires.filter(w => w.id !== bbSelectedWireId))
            setBbSelectedWireId(null)
          } else if (bbSelectedId) {
            commitBreadboard(
              bbPlacements.filter(p => p.instanceId !== bbSelectedId),
              bbWires.filter(
                w =>
                  !w.fromEndpoint.startsWith(`pin:${bbSelectedId}:`) &&
                  !w.toEndpoint.startsWith(`pin:${bbSelectedId}:`) &&
                  !w.fromEndpoint.startsWith(`hole:${bbSelectedId}:`) &&
                  !w.toEndpoint.startsWith(`hole:${bbSelectedId}:`)
              )
            )
            setBbSelectedId(null)
          }
        } else {
          handleDeleteSelected()
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (labMode === 'breadboard') handleBbUndo()
        else handleUndo()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        if (labMode === 'breadboard') handleBbRedo()
        else handleRedo()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        if (labMode === 'schematic') handleCopy()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault()
        if (labMode === 'schematic') handlePaste()
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        if (labMode === 'breadboard' && bbSelectedId) {
          commitBreadboard(
            bbPlacements.map(p =>
              p.instanceId === bbSelectedId ? { ...p, rotation: (p.rotation + 90) % 360 } : p
            ),
            bbWires
          )
        } else {
          handleRotateSelected()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    labMode,
    bbPlacements,
    bbWires,
    bbSelectedId,
    bbSelectedWireId,
    commitBreadboard,
    handleBbUndo,
    handleBbRedo,
    handleDeleteSelected,
    handleUndo,
    handleRedo,
    handleCopy,
    handlePaste,
    handleRotateSelected,
  ])

  const selectedComponent =
    selectedIds.length === 1
      ? doc.components.find(c => c.id === selectedIds[0]) || null
      : null

  const selectedBbPlacement = bbSelectedId
    ? bbPlacements.find(p => p.instanceId === bbSelectedId) || null
    : null

  return (
    <div className="h-screen w-screen flex flex-col bg-bg text-fg overflow-hidden">
      <Toolbar
        labMode={labMode}
        circuitName={doc.name}
        theme={theme}
        tool={tool}
        analysisMode={doc.settings.mode}
        isRunningLive={labMode === 'breadboard' ? bbRunning : isRunningLive}
        isBbPaused={bbPaused}
        canUndo={labMode === 'breadboard' ? bbHistoryPast.length > 0 : historyPast.length > 0}
        canRedo={labMode === 'breadboard' ? bbHistoryFuture.length > 0 : historyFuture.length > 0}
        hasSelection={
          labMode === 'breadboard'
            ? bbSelectedId !== null || bbSelectedWireId !== null
            : selectedIds.length > 0 || selectedWireId !== null
        }
        hasClipboard={clipboard.length > 0}
        showNodeVoltages={showNodeVoltages}
        wireColor={wireColor}
        wireStyle={wireStyle}
        routingMode={routingMode}
        onSwitchLabMode={mode => {
          setLabMode(mode)
          setArmedSpec(null)
          setArmedHardware(null)
        }}
        onChangeName={name => setDoc(prev => ({ ...prev, name }))}
        onNewCircuit={() => {
          if (labMode === 'breadboard') {
            setBbRunning(false)
            setBbPaused(false)
            setBbRuntime(null)
            setBbPlacements([])
            setBbWires([])
            setBbSelectedId(null)
            setBbSelectedWireId(null)
            showToast('Cleared Breadboard & MCU workspace')
            return
          }
          setIsRunningLive(false)
          seqMemRef.current = createEmptySequentialMemory()
          clockCycleRef.current = 0
          commitDoc(() => ({
            name: 'Untitled Circuit',
            components: [],
            wires: [],
            junctions: [],
            settings: { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
          }))
          setSelectedIds([])
          setSelectedWireId(null)
          setSimulationResult(null)
          setSimulationError(null)
        }}
        onOpenSaveModal={() => setSaveModalState({ open: true, tab: 'saved' })}
        onQuickSave={() => {
          if (labMode === 'breadboard') {
            localStorage.setItem(
              BB_STORAGE_KEY,
              JSON.stringify({ placements: bbPlacements, wires: bbWires, code: bbCode })
            )
            showToast('Saved Breadboard & MCU workbench to browser storage')
            return
          }
          saveCircuitToStorage(doc)
          showToast(`Saved "${doc.name}" to browser storage`)
        }}
        onExportJson={() => exportCircuitAsJson(doc)}
        onExportSvg={() => exportCanvasAsSvg(svgRef.current, doc.name)}
        onExportPng={() => exportCanvasAsPng(svgRef.current, doc.name)}
        onUndo={() => (labMode === 'breadboard' ? handleBbUndo() : handleUndo())}
        onRedo={() => (labMode === 'breadboard' ? handleBbRedo() : handleRedo())}
        onCopy={handleCopy}
        onPaste={handlePaste}
        onDelete={() => {
          if (labMode === 'breadboard') {
            if (bbSelectedWireId) {
              commitBreadboard(bbPlacements, bbWires.filter(w => w.id !== bbSelectedWireId))
              setBbSelectedWireId(null)
            } else if (bbSelectedId) {
              commitBreadboard(
                bbPlacements.filter(p => p.instanceId !== bbSelectedId),
                bbWires.filter(
                  w =>
                    !w.fromEndpoint.startsWith(`pin:${bbSelectedId}:`) &&
                    !w.toEndpoint.startsWith(`pin:${bbSelectedId}:`) &&
                    !w.fromEndpoint.startsWith(`hole:${bbSelectedId}:`) &&
                    !w.toEndpoint.startsWith(`hole:${bbSelectedId}:`)
                )
              )
              setBbSelectedId(null)
            }
          } else {
            handleDeleteSelected()
          }
        }}
        onRotate={() => {
          if (labMode === 'breadboard' && bbSelectedId) {
            commitBreadboard(
              bbPlacements.map(p =>
                p.instanceId === bbSelectedId ? { ...p, rotation: (p.rotation + 90) % 360 } : p
              ),
              bbWires
            )
          } else {
            handleRotateSelected()
          }
        }}
        onSetTool={setTool}
        onZoomIn={() => {
          if (labMode === 'breadboard') setBbZoom(z => Math.min(2.5, Number((z + 0.15).toFixed(2))))
          else setZoom(z => Math.min(3, Number((z + 0.2).toFixed(2))))
        }}
        onZoomOut={() => {
          if (labMode === 'breadboard') setBbZoom(z => Math.max(0.35, Number((z - 0.15).toFixed(2))))
          else setZoom(z => Math.max(0.25, Number((z - 0.2).toFixed(2))))
        }}
        onFitScreen={() => handleFitScreen(doc)}
        onRunSimulation={() => {
          if (labMode === 'breadboard') {
            setBbPaused(false)
            setBbRunning(true)
            setBbRuntime(evaluateMcuWorkbench(bbPlacements, bbWires, bbCode, bbElapsedMs))
          } else {
            runSimulationOnce(doc, false)
          }
        }}
        onPauseSimulation={() => setBbPaused(p => !p)}
        onStopSimulation={() => {
          if (labMode === 'breadboard') {
            setBbRunning(false)
            setBbPaused(false)
          } else {
            setIsRunningLive(false)
          }
        }}
        onResetSimulation={() => {
          if (labMode === 'breadboard') {
            setBbRunning(false)
            setBbPaused(false)
            setBbElapsedMs(0)
            setBbRuntime(null)
            return
          }
          setIsRunningLive(false)
          seqMemRef.current = createEmptySequentialMemory()
          clockCycleRef.current = 0
          setSimulationResult(null)
          setSimulationError(null)
          setConsoleLogs(prev => [...prev.slice(-30), 'Simulation state reset.'])
        }}
        onStepClock={handleStepClock}
        onToggleTheme={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
        onToggleNodeVoltages={() => setShowNodeVoltages(v => !v)}
        onChangeWireColor={setWireColor}
        onChangeWireStyle={setWireStyle}
        onChangeRoutingMode={setRoutingMode}
        onOpenSamples={() => setSaveModalState({ open: true, tab: 'samples' })}
        onOpenExperiments={() => setExperimentsOpen(true)}
        onOpenCalculators={() => setCalculatorsOpen(true)}
        onOpenConnectionAssistant={() => setAssistantState({ open: true })}
      />

      {/* Main 3-Column Engineering Workspace */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        <ComponentLibraryPanel
          labMode={labMode}
          armedSpec={armedSpec}
          armedHardware={armedHardware}
          onArmSpec={setArmedSpec}
          onQuickAdd={handleQuickAdd}
          onArmHardware={item => {
            setLabMode('breadboard')
            setArmedHardware(item)
          }}
          onQuickAddHardware={item => {
            setLabMode('breadboard')
            handlePlaceHardware(item, { x: 320 + (bbPlacements.length % 5) * 30, y: 220 })
          }}
          onOpenHardwareInfo={item => setInfoHardwareSpec(item)}
        />

        {labMode === 'schematic' ? (
          <>
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <CircuitCanvas
                svgRef={svgRef}
                components={doc.components}
                wires={doc.wires}
                junctions={doc.junctions}
                selectedIds={selectedIds}
                selectedWireId={selectedWireId}
                zoom={zoom}
                pan={pan}
                tool={tool}
                armedSpec={armedSpec}
                showNodeVoltages={showNodeVoltages}
                simulationResult={simulationResult}
                onSelectComponents={setSelectedIds}
                onSelectWire={setSelectedWireId}
                onMoveComponents={handleMoveComponents}
                onPlaceComponent={handlePlaceComponent}
                onAddWire={handleAddWire}
                onSplitWireWithJunction={handleSplitWireWithJunction}
                onMoveJunction={handleMoveJunction}
                onUpdateWireWaypoints={handleUpdateWireWaypoints}
                onToggleInteractiveComponent={handleToggleInteractiveComponent}
                onChangePan={setPan}
                onChangeZoom={(z, nextPan) => {
                  setZoom(z)
                  if (nextPan) setPan(nextPan)
                }}
              />

              <BottomPanel
                activeTab={bottomTab}
                collapsed={bottomCollapsed}
                components={doc.components}
                simulationResult={simulationResult}
                simulationError={simulationError}
                consoleLogs={consoleLogs}
                isTransientRunning={isRunningLive}
                onSelectTab={setBottomTab}
                onToggleCollapse={() => setBottomCollapsed(c => !c)}
                onStartScope={() => {
                  runSimulationOnce(doc, false)
                  setIsRunningLive(true)
                }}
                onStopScope={() => setIsRunningLive(false)}
                onClearScope={() => setSimulationResult(null)}
                onStepClock={handleStepClock}
                onRunAcSweep={() => {
                  const acDoc: CircuitDocument = {
                    ...doc,
                    settings: { ...doc.settings, mode: 'ac' },
                  }
                  setDoc(acDoc)
                  runSimulationOnce(acDoc, false)
                }}
              />
            </div>

            <PropertiesPanel
              selectedComponent={selectedComponent}
              selectedCount={selectedIds.length}
              simulationResult={simulationResult}
              settings={doc.settings}
              onUpdateComponent={(id, patch) => {
                commitDoc(prev => ({
                  ...prev,
                  components: prev.components.map(c => (c.id === id ? { ...c, ...patch } : c)),
                }))
              }}
              onUpdateSettings={(partial: Partial<SimulationSettings>) => {
                setDoc(prev => ({
                  ...prev,
                  settings: { ...prev.settings, ...partial },
                }))
              }}
            />
          </>
        ) : (
          <>
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <BreadboardCanvas
                placements={bbPlacements}
                wires={bbWires}
                selectedId={bbSelectedId}
                selectedWireId={bbSelectedWireId}
                armedHardware={armedHardware}
                wireColor={wireColor}
                wireStyle={wireStyle}
                routingMode={routingMode}
                zoom={bbZoom}
                pan={bbPan}
                runtime={bbRuntime}
                onSelectPlacement={setBbSelectedId}
                onSelectWire={setBbSelectedWireId}
                onPlaceHardware={handlePlaceHardware}
                onMovePlacement={handleMoveHardware}
                onAddWire={(fromEndpoint, toEndpoint) => {
                  const exists = bbWires.some(
                    w =>
                      (w.fromEndpoint === fromEndpoint && w.toEndpoint === toEndpoint) ||
                      (w.fromEndpoint === toEndpoint && w.toEndpoint === fromEndpoint)
                  )
                  if (exists) return
                  const nextWires = [
                    ...bbWires,
                    {
                      id: `bw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      fromEndpoint,
                      toEndpoint,
                      color: wireColor,
                      style: wireStyle,
                    },
                  ]
                  commitBreadboard(bbPlacements, nextWires)
                }}
                onChangePan={setBbPan}
                onChangeZoom={(z, nextPan) => {
                  setBbZoom(z)
                  if (nextPan) setBbPan(nextPan)
                }}
              />

              <McuBottomPanel
                activeTab={bbBottomTab}
                collapsed={bottomCollapsed}
                code={bbCode}
                runtime={bbRuntime}
                onSelectTab={setBbBottomTab}
                onToggleCollapse={() => setBottomCollapsed(c => !c)}
                onChangeCode={setBbCode}
                onClearSerial={() =>
                  setBbRuntime(r => (r ? { ...r, serialOutput: [] } : null))
                }
              />
            </div>

            <WorkbenchRightPanel
              selectedPlacement={selectedBbPlacement}
              runtime={bbRuntime}
              onUpdatePlacement={(id, patch) => {
                setBbPlacements(prev => {
                  const next = prev.map(p => (p.instanceId === id ? { ...p, ...patch } : p))
                  if (bbRunning) {
                    setBbRuntime(evaluateMcuWorkbench(next, bbWires, bbCode, bbElapsedMs))
                  }
                  return next
                })
              }}
              onDeletePlacement={id => {
                setBbPlacements(prev => prev.filter(p => p.instanceId !== id))
                setBbWires(prev =>
                  prev.filter(
                    w => !w.fromEndpoint.startsWith(`pin:${id}:`) && !w.toEndpoint.startsWith(`pin:${id}:`)
                  )
                )
                setBbSelectedId(null)
              }}
              onOpenInfo={spec => setInfoHardwareSpec(spec)}
              onOpenAssistant={spec => setAssistantState({ open: true, moduleId: spec?.id })}
            />
          </>
        )}
      </div>

      {/* Modals */}
      <CalculatorsPanel open={calculatorsOpen} onClose={() => setCalculatorsOpen(false)} />
      <ExperimentModal
        open={experimentsOpen}
        onClose={() => setExperimentsOpen(false)}
        onLoadExperiment={(circuit, exp) => {
          setLabMode('schematic')
          handleLoadExperiment(circuit, exp)
        }}
      />
      <SaveLoadModal
        open={saveModalState.open}
        initialTab={saveModalState.tab}
        onClose={() => setSaveModalState(s => ({ ...s, open: false }))}
        onLoadCircuit={loaded => {
          setLabMode('schematic')
          handleLoadCircuitDocument(loaded)
        }}
      />
      <ComponentInfoModal
        spec={infoHardwareSpec}
        onClose={() => setInfoHardwareSpec(null)}
        onPlaceInWorkbench={spec => {
          setLabMode('breadboard')
          handlePlaceHardware(spec, { x: 340, y: 220 })
        }}
        onOpenConnectionAssistant={spec =>
          setAssistantState({ open: true, moduleId: spec.id })
        }
      />
      <ConnectionAssistantModal
        open={assistantState.open}
        initialModuleId={assistantState.moduleId}
        onClose={() => setAssistantState({ open: false })}
        onApplyAutoWire={(placements, wires, sampleCode) => {
          setLabMode('breadboard')
          setBbPlacements(placements)
          setBbWires(wires)
          setBbCode(sampleCode)
          setBbElapsedMs(0)
          setBbRunning(true)
          setBbPaused(false)
          setBbRuntime(evaluateMcuWorkbench(placements, wires, sampleCode, 0))
          setBbBottomTab('serial')
          showToast('Auto-wired circuit loaded in Breadboard & MCU Lab!')
        }}
      />

      {toast && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded bg-accent text-bg text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  )
}
export default App
