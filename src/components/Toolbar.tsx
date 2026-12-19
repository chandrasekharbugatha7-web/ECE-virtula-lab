import React from 'react'
import {
  Calculator,
  Copy,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FlaskConical,
  FolderOpen,
  GitCommitHorizontal,
  Hand,
  HelpCircle,
  Link2,
  Maximize2,
  Moon,
  MousePointer2,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Square,
  StepForward,
  Sun,
  Trash2,
  Undo2,
  Workflow,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { AnalysisMode } from '../types/circuit'
import { JumperWireStyle } from '../types/hardware'
import { WireRoutingMode } from '../engine/wireRouter'
import { JUMPER_COLORS } from './BreadboardCanvas'
import { CanvasTool } from './CircuitCanvas'

interface ToolbarProps {
  labMode: 'schematic' | 'breadboard'
  circuitName: string
  theme: 'dark' | 'light'
  tool: CanvasTool
  analysisMode: AnalysisMode
  isRunningLive: boolean
  isBbPaused: boolean
  canUndo: boolean
  canRedo: boolean
  hasSelection: boolean
  hasClipboard: boolean
  showNodeVoltages: boolean
  wireColor: string
  wireStyle: JumperWireStyle
  routingMode: WireRoutingMode
  onSwitchLabMode: (mode: 'schematic' | 'breadboard') => void
  onChangeName: (name: string) => void
  onNewCircuit: () => void
  onOpenSaveModal: () => void
  onQuickSave: () => void
  onExportJson: () => void
  onExportSvg: () => void
  onExportPng: () => void
  onUndo: () => void
  onRedo: () => void
  onCopy: () => void
  onPaste: () => void
  onDelete: () => void
  onRotate: () => void
  onSetTool: (tool: CanvasTool) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onFitScreen: () => void
  onRunSimulation: () => void
  onPauseSimulation: () => void
  onStopSimulation: () => void
  onResetSimulation: () => void
  onStepClock: () => void
  onToggleTheme: () => void
  onToggleNodeVoltages: () => void
  onChangeWireColor: (color: string) => void
  onChangeWireStyle: (style: JumperWireStyle) => void
  onChangeRoutingMode: (mode: WireRoutingMode) => void
  onOpenSamples: () => void
  onOpenExperiments: () => void
  onOpenCalculators: () => void
  onOpenConnectionAssistant: () => void
}

export const Toolbar: React.FC<ToolbarProps> = ({
  labMode,
  circuitName,
  theme,
  tool,
  analysisMode,
  isRunningLive,
  isBbPaused,
  canUndo,
  canRedo,
  hasSelection,
  hasClipboard,
  showNodeVoltages,
  wireColor,
  wireStyle,
  routingMode,
  onSwitchLabMode,
  onChangeName,
  onNewCircuit,
  onOpenSaveModal,
  onQuickSave,
  onExportJson,
  onExportSvg,
  onExportPng,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onDelete,
  onRotate,
  onSetTool,
  onZoomIn,
  onZoomOut,
  onFitScreen,
  onRunSimulation,
  onPauseSimulation,
  onStopSimulation,
  onResetSimulation,
  onStepClock,
  onToggleTheme,
  onToggleNodeVoltages,
  onChangeWireColor,
  onChangeWireStyle,
  onChangeRoutingMode,
  onOpenSamples,
  onOpenExperiments,
  onOpenCalculators,
  onOpenConnectionAssistant,
}) => {
  const btn =
    'inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-fg hover:bg-card border border-transparent hover:border-border disabled:opacity-35 disabled:pointer-events-none transition-colors'

  return (
    <header className="bg-bg-secondary border-b border-border px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30">
      {/* Brand + Lab Mode Switcher */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 pr-2 border-r border-border">
          <div className="w-7 h-7 rounded bg-accent/20 border border-accent/40 flex items-center justify-center text-accent">
            <Zap className="w-4 h-4" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="text-xs font-bold tracking-wide text-fg">ECE VIRTUAL LAB</div>
            <div className="text-[10px] text-muted">MNA • MCU • Breadboard</div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center bg-card border border-border rounded p-0.5">
          <button
            onClick={() => onSwitchLabMode('schematic')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              labMode === 'schematic'
                ? 'bg-accent text-bg font-semibold'
                : 'text-muted hover:text-fg'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            Schematic Lab
          </button>
          <button
            onClick={() => onSwitchLabMode('breadboard')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              labMode === 'breadboard'
                ? 'bg-accent text-bg font-semibold'
                : 'text-muted hover:text-fg'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Breadboard &amp; MCU
          </button>
        </div>

        {labMode === 'schematic' && (
          <input
            type="text"
            value={circuitName}
            onChange={e => onChangeName(e.target.value)}
            aria-label="Circuit Name"
            className="w-36 md:w-44 px-2 py-1 text-xs font-medium bg-card border border-border rounded text-fg focus:outline-none focus:border-accent"
          />
        )}
      </div>

      {/* Main Engineering Controls */}
      <div className="flex flex-wrap items-center gap-1">
        <button onClick={onNewCircuit} className={btn} title="New / Clear Workspace">
          <FilePlus2 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">{labMode === 'breadboard' ? 'Clear' : 'New'}</span>
        </button>

        {labMode === 'schematic' && (
          <button onClick={onOpenSaveModal} className={btn} title="Open / Load / Import">
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Open</span>
          </button>
        )}

        <button onClick={onQuickSave} className={btn} title="Save to LocalStorage">
          <Save className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Save</span>
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        <button onClick={onUndo} disabled={!canUndo} className={btn} title="Undo (Ctrl+Z)">
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button onClick={onRedo} disabled={!canRedo} className={btn} title="Redo (Ctrl+Y)">
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {labMode === 'schematic' ? (
          <>
            <button onClick={onCopy} disabled={!hasSelection} className={btn} title="Copy (Ctrl+C)">
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button onClick={onPaste} disabled={!hasClipboard} className={btn} title="Paste (Ctrl+V)">
              Paste
            </button>
          </>
        ) : (
          <>
            <select
              value={wireStyle}
              onChange={e => onChangeWireStyle(e.target.value as JumperWireStyle)}
              className="px-1.5 py-1 text-xs bg-card border border-border rounded text-fg font-mono"
              title="Jumper Wire Connector Type"
            >
              <option value="M-M">M-M</option>
              <option value="M-F">M-F</option>
              <option value="F-F">F-F</option>
            </select>
            <select
              value={wireColor}
              onChange={e => onChangeWireColor(e.target.value)}
              className="px-1.5 py-1 text-xs bg-card border border-border rounded text-fg"
              title="Jumper Wire Color"
            >
              {JUMPER_COLORS.map(c => (
                <option key={c.hex} value={c.hex}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={routingMode}
              onChange={e => onChangeRoutingMode(e.target.value as WireRoutingMode)}
              className="px-1.5 py-1 text-xs bg-card border border-border rounded text-fg"
              title="Wire Routing Style"
            >
              <option value="orthogonal">Orthogonal</option>
              <option value="straight">Straight</option>
            </select>
          </>
        )}

        <button onClick={onRotate} disabled={!hasSelection} className={btn} title="Rotate 90° (R)">
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onDelete}
          disabled={!hasSelection}
          className={`${btn} hover:text-error`}
          title="Delete Selected (Del)"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        {labMode === 'schematic' && (
          <>
            <div className="w-px h-5 bg-border mx-1" />
            <button
              onClick={() => onSetTool('select')}
              className={`${btn} ${tool === 'select' ? 'bg-accent-dim text-accent border-accent/50' : ''}`}
              title="Select & Wire Tool"
            >
              <MousePointer2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onSetTool('pan')}
              className={`${btn} ${tool === 'pan' ? 'bg-accent-dim text-accent border-accent/50' : ''}`}
              title="Pan Canvas Tool"
            >
              <Hand className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onSetTool('junction')}
              className={`${btn} ${tool === 'junction' ? 'bg-accent-dim text-accent border-accent/50' : ''}`}
              title="Add Wire Junction (Click any wire)"
            >
              <GitCommitHorizontal className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <div className="w-px h-5 bg-border mx-1" />

        <button onClick={onZoomIn} className={btn} title="Zoom In">
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button onClick={onZoomOut} className={btn} title="Zoom Out">
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        {labMode === 'schematic' && (
          <>
            <button onClick={onFitScreen} className={btn} title="Fit to Screen">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleNodeVoltages}
              className={`${btn} ${showNodeVoltages ? 'bg-accent-dim text-accent border-accent/50' : ''}`}
              title="Toggle Live Node Voltage Labels on Canvas"
            >
              {showNodeVoltages ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </>
        )}

        <div className="w-px h-5 bg-border mx-1" />

        {/* Simulation Controls */}
        <button
          onClick={onRunSimulation}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-accent text-bg hover:opacity-90 transition-opacity"
          title="Run Simulation"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Run
        </button>
        {labMode === 'breadboard' && (
          <button
            onClick={onPauseSimulation}
            disabled={!isRunningLive && !isBbPaused}
            className={btn}
            title={isBbPaused ? 'Resume' : 'Pause'}
          >
            <Pause className="w-3.5 h-3.5 text-warning" />
            <span className="hidden lg:inline">{isBbPaused ? 'Resume' : 'Pause'}</span>
          </button>
        )}
        <button
          onClick={onStopSimulation}
          disabled={!isRunningLive}
          className={btn}
          title="Stop Live Simulation"
        >
          <Square className="w-3.5 h-3.5 text-error" />
          <span className="hidden lg:inline">Stop</span>
        </button>
        <button onClick={onResetSimulation} className={btn} title="Reset Simulation">
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Reset</span>
        </button>
        {labMode === 'schematic' && analysisMode === 'digital' && (
          <button
            onClick={onStepClock}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-info/15 text-info border border-info/40 hover:bg-info/25"
            title="Pulse Clock Rising Edge"
          >
            <StepForward className="w-3.5 h-3.5" />
            Step CLK
          </button>
        )}
      </div>

      {/* Right Feature Launchers + Export + Theme */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenConnectionAssistant}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-card border border-border hover:border-accent text-accent transition-colors"
        >
          <Link2 className="w-3.5 h-3.5" />
          Wizard
        </button>
        <button
          onClick={onOpenSamples}
          className="px-2.5 py-1.5 rounded text-xs font-medium bg-card border border-border hover:border-accent text-fg transition-colors"
        >
          Samples
        </button>
        <button
          onClick={onOpenExperiments}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-card border border-border hover:border-warning text-warning transition-colors"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          30 Experiments
        </button>
        <button
          onClick={onOpenCalculators}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-card border border-border hover:border-info text-info transition-colors"
        >
          <Calculator className="w-3.5 h-3.5" />
          Calculators
        </button>

        {labMode === 'schematic' && (
          <div className="relative group">
            <button className={btn} title="Export Circuit">
              <Download className="w-3.5 h-3.5" />
            </button>
            <div className="hidden group-hover:block absolute right-0 top-full pt-1 z-50">
              <div className="w-36 bg-card border border-border rounded shadow-xl py-1 text-xs">
                <button
                  onClick={onExportJson}
                  className="w-full text-left px-3 py-1.5 hover:bg-accent-dim text-fg"
                >
                  Export JSON
                </button>
                <button
                  onClick={onExportSvg}
                  className="w-full text-left px-3 py-1.5 hover:bg-accent-dim text-fg"
                >
                  Download SVG
                </button>
                <button
                  onClick={onExportPng}
                  className="w-full text-left px-3 py-1.5 hover:bg-accent-dim text-fg"
                >
                  Download PNG
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="relative group">
          <button className={btn} title="Keyboard Shortcuts">
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
          <div className="hidden group-hover:block absolute right-0 top-full pt-1 z-50">
            <div className="w-60 bg-card border border-border rounded shadow-xl p-3 text-[11px] space-y-1">
              <div className="font-semibold text-accent mb-1">Keyboard &amp; Canvas Shortcuts</div>
              <div className="flex justify-between"><span className="text-muted">Rotate Component</span><span className="font-mono">R</span></div>
              <div className="flex justify-between"><span className="text-muted">Copy / Paste</span><span className="font-mono">Ctrl+C / V</span></div>
              <div className="flex justify-between"><span className="text-muted">Undo / Redo</span><span className="font-mono">Ctrl+Z / Y</span></div>
              <div className="flex justify-between"><span className="text-muted">Delete Selected</span><span className="font-mono">Del / Backspace</span></div>
              <div className="flex justify-between"><span className="text-muted">Toggle Switch / Logic</span><span className="font-mono">Double-Click</span></div>
              <div className="flex justify-between"><span className="text-muted">Pan Canvas</span><span className="font-mono">Alt+Drag / Middle</span></div>
            </div>
          </div>
        </div>

        <button
          onClick={onToggleTheme}
          className={btn}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-warning" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-info" />
          )}
        </button>
      </div>
    </header>
  )
}
