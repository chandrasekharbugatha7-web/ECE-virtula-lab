import React, { useMemo, useState } from 'react'
import { NodeId, SimulationResult } from '../types/circuit'
import { formatFrequency } from '../utils/units'

interface BodePlotViewProps {
  simulationResult: SimulationResult | null
  onRunAcSweep: () => void
}

export const BodePlotView: React.FC<BodePlotViewProps> = ({
  simulationResult,
  onRunAcSweep,
}) => {
  const nonGroundNodes = useMemo(() => {
    if (!simulationResult) return []
    return simulationResult.nodes.filter(n => !n.isGround).map(n => n.id)
  }, [simulationResult])

  const [selectedNode, setSelectedNode] = useState<NodeId>('N2')
  const activeNode = nonGroundNodes.includes(selectedNode)
    ? selectedNode
    : nonGroundNodes[nonGroundNodes.length - 1] || nonGroundNodes[0] || ''

  const sweep = simulationResult?.acSweepData

  const metrics = useMemo(() => {
    if (!sweep || sweep.length === 0 || !activeNode) return null
    let maxDb = -Infinity
    let minDb = Infinity
    let peakFreq = sweep[0].frequency
    for (const pt of sweep) {
      const db = pt.nodeDb[activeNode] ?? -120
      if (db > maxDb) {
        maxDb = db
        peakFreq = pt.frequency
      }
      if (db < minDb) minDb = db
    }
    const target3dB = maxDb - 3
    const cutoffs: number[] = []
    for (let i = 1; i < sweep.length; i++) {
      const prev = sweep[i - 1].nodeDb[activeNode] ?? -120
      const curr = sweep[i].nodeDb[activeNode] ?? -120
      if ((prev >= target3dB && curr < target3dB) || (prev <= target3dB && curr > target3dB)) {
        const frac = (target3dB - prev) / (curr - prev || 1)
        const fCross =
          sweep[i - 1].frequency *
          Math.pow(sweep[i].frequency / sweep[i - 1].frequency, frac)
        cutoffs.push(fCross)
      }
    }
    return { maxDb, minDb, peakFreq, cutoffs }
  }, [sweep, activeNode])

  if (!sweep || sweep.length === 0) {
    return (
      <div className="p-4 flex items-center justify-between text-xs text-muted">
        <span>
          Switch Analysis Mode to <strong>AC</strong> and click <strong>Run</strong> to plot Magnitude (dB) and Phase (°) vs Frequency.
        </span>
        <button
          onClick={onRunAcSweep}
          className="px-3 py-1.5 rounded bg-accent text-bg font-semibold"
        >
          Run AC Sweep
        </button>
      </div>
    )
  }

  const width = 680
  const height = 165
  const fMin = sweep[0].frequency
  const fMax = sweep[sweep.length - 1].frequency
  const logSpan = Math.log10(fMax / fMin) || 1

  const dbMin = Math.max(-80, Math.floor((metrics?.minDb ?? -40) / 10) * 10 - 5)
  const dbMax = Math.ceil((metrics?.maxDb ?? 0) / 10) * 10 + 5
  const dbSpan = Math.max(10, dbMax - dbMin)

  const magPoints = sweep
    .map(pt => {
      const x = (Math.log10(pt.frequency / fMin) / logSpan) * width
      const db = Math.max(dbMin, Math.min(dbMax, pt.nodeDb[activeNode] ?? dbMin))
      const y = height - ((db - dbMin) / dbSpan) * height
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const phasePoints = sweep
    .map(pt => {
      const x = (Math.log10(pt.frequency / fMin) / logSpan) * width
      const ph = pt.nodePhasesDeg[activeNode] ?? 0
      const y = height - ((ph + 180) / 360) * height
      return `${x.toFixed(1)},${Math.max(2, Math.min(height - 2, y)).toFixed(1)}`
    })
    .join(' ')

  return (
    <div className="flex flex-col lg:flex-row gap-3 p-2 h-full">
      <div className="flex-1 bg-[#06090f] border border-border rounded p-1 min-h-[165px] flex items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          {/* Vertical decade gridlines */}
          {Array.from({ length: 6 }, (_, i) => {
            const x = (i * width) / 5
            return <line key={i} x1={x} y1={0} x2={x} y2={height} stroke="#1e293b" strokeWidth={1} />
          })}
          {/* Horizontal gridlines */}
          {Array.from({ length: 5 }, (_, i) => {
            const y = (i * height) / 4
            return <line key={i} x1={0} y1={y} x2={width} y2={y} stroke="#1e293b" strokeWidth={1} />
          })}
          {/* Phase trace (dashed blue) */}
          <polyline points={phasePoints} fill="none" stroke="#38bdf8" strokeWidth={1.5} strokeDasharray="4,3" />
          {/* Magnitude trace (solid accent) */}
          <polyline points={magPoints} fill="none" stroke="#00d4aa" strokeWidth={2.2} />
        </svg>
      </div>

      <div className="w-full lg:w-72 shrink-0 bg-card border border-border rounded p-2.5 text-xs space-y-2">
        <div>
          <label className="block text-[10px] text-muted mb-1">Probe Node</label>
          <select
            value={activeNode}
            onChange={e => setSelectedNode(e.target.value)}
            className="w-full px-2 py-1 bg-bg-secondary border border-border rounded font-mono text-fg"
          >
            {nonGroundNodes.map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1 font-mono text-[11px] pt-1 border-t border-border">
          <div className="flex justify-between">
            <span className="text-accent">Peak Gain</span>
            <span>{metrics?.maxDb.toFixed(2)} dB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Peak Freq</span>
            <span>{metrics ? formatFrequency(metrics.peakFreq) : '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-warning">−3 dB Cutoff(s)</span>
            <span>
              {metrics && metrics.cutoffs.length > 0
                ? metrics.cutoffs.map(f => formatFrequency(f)).join(', ')
                : '—'}
            </span>
          </div>
          <div className="flex items-center gap-3 pt-1 text-[10px] text-muted">
            <span className="text-accent">━━ Mag (dB)</span>
            <span className="text-info">╍╍ Phase (°)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
