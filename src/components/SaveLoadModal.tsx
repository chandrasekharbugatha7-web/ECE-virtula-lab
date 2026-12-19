import React, { useRef, useState } from 'react'
import { FolderOpen, Layers, Trash2, Upload, X } from 'lucide-react'
import { SAMPLE_CIRCUITS } from '../data/sampleCircuits'
import { CircuitDocument } from '../types/circuit'
import {
  deleteSavedCircuit,
  importCircuitFromJson,
  listSavedCircuits,
  SavedCircuitRecord,
} from '../utils/exportCircuit'

interface SaveLoadModalProps {
  open: boolean
  initialTab: 'samples' | 'saved'
  onClose: () => void
  onLoadCircuit: (doc: CircuitDocument) => void
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  open,
  initialTab,
  onClose,
  onLoadCircuit,
}) => {
  const [tab, setTab] = useState<'samples' | 'saved'>(initialTab)
  const [savedList, setSavedList] = useState<SavedCircuitRecord[]>(() => listSavedCircuits())
  const [importError, setImportError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) {
      setTab(initialTab)
      setSavedList(listSavedCircuits())
      setImportError(null)
    }
  }, [open, initialTab])

  if (!open) return null

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const doc = importCircuitFromJson(text)
      onLoadCircuit(doc)
      onClose()
    } catch (err: any) {
      setImportError(err.message || 'Failed to parse JSON circuit file.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl w-full max-w-3xl max-h-[84vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('samples')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold ${
                tab === 'samples' ? 'bg-accent text-bg' : 'bg-card text-fg hover:border-accent border border-border'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Sample Circuits ({SAMPLE_CIRCUITS.length})
            </button>
            <button
              onClick={() => setTab('saved')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold ${
                tab === 'saved' ? 'bg-accent text-bg' : 'bg-card text-fg hover:border-accent border border-border'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Circuits ({savedList.length})
            </button>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-card text-muted hover:text-fg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Import JSON bar */}
          <div className="flex items-center justify-between p-3 rounded border border-dashed border-border bg-card/50">
            <div>
              <div className="text-xs font-semibold text-fg">Import Circuit JSON</div>
              <div className="text-[11px] text-muted">Load a previously exported `.ece.json` schematic file</div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-info/20 text-info border border-info/40 hover:bg-info/30"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
          </div>

          {importError && (
            <div className="p-2.5 rounded border border-error bg-error/10 text-xs text-error">
              {importError}
            </div>
          )}

          {tab === 'samples' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SAMPLE_CIRCUITS.map(sample => (
                <div
                  key={sample.id}
                  className="bg-card border border-border rounded p-3 flex flex-col justify-between hover:border-accent/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-fg">{sample.name}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-bg-secondary text-accent">
                        {sample.circuit.settings.mode.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-[10px] text-info mt-0.5">{sample.category}</div>
                    <p className="text-[11px] text-muted mt-1.5 leading-relaxed">
                      {sample.description}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      onLoadCircuit(structuredClone(sample.circuit))
                      onClose()
                    }}
                    className="mt-3 w-full py-1.5 rounded text-xs font-semibold bg-accent-dim text-accent hover:bg-accent hover:text-bg transition-colors"
                  >
                    Load into Circuit Editor
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'saved' && (
            <div className="space-y-2">
              {savedList.length === 0 ? (
                <div className="text-center py-10 text-xs text-muted">
                  No saved circuits in browser storage yet. Click <strong>Save</strong> in the toolbar to save your current design.
                </div>
              ) : (
                savedList.map(rec => (
                  <div
                    key={rec.id}
                    className="bg-card border border-border rounded p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-fg">{rec.name}</div>
                      <div className="text-[11px] text-muted font-mono">
                        {rec.document.components.length} components • {rec.document.wires.length} wires • Saved{' '}
                        {new Date(rec.savedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          onLoadCircuit(structuredClone(rec.document))
                          onClose()
                        }}
                        className="px-3 py-1.5 rounded text-xs font-semibold bg-accent text-bg"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => setSavedList(deleteSavedCircuit(rec.id))}
                        className="p-1.5 rounded text-muted hover:text-error hover:bg-error/10"
                        title="Delete saved circuit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
