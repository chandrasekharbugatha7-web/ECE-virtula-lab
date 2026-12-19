import { CircuitDocument } from '../types/circuit'

const SAVED_CIRCUITS_KEY = 'ece-virtual-lab:saved-circuits'
const AUTOSAVE_KEY = 'ece-virtual-lab:autosave'
const EXPERIMENT_RESULTS_KEY = 'ece-virtual-lab:experiment-results'

export interface SavedCircuitRecord {
  id: string
  name: string
  savedAt: string
  document: CircuitDocument
}

export interface SavedExperimentResult {
  experimentId: string
  experimentName: string
  savedAt: string
  summary: string
}

export function listSavedCircuits(): SavedCircuitRecord[] {
  try {
    const raw = localStorage.getItem(SAVED_CIRCUITS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCircuitToStorage(doc: CircuitDocument): SavedCircuitRecord {
  const list = listSavedCircuits()
  const existingIdx = list.findIndex(item => item.name === doc.name)
  const record: SavedCircuitRecord = {
    id: existingIdx >= 0 ? list[existingIdx].id : `circ_${Date.now()}`,
    name: doc.name || 'Untitled Circuit',
    savedAt: new Date().toISOString(),
    document: doc,
  }
  if (existingIdx >= 0) list[existingIdx] = record
  else list.unshift(record)
  localStorage.setItem(SAVED_CIRCUITS_KEY, JSON.stringify(list))
  return record
}

export function deleteSavedCircuit(id: string): SavedCircuitRecord[] {
  const next = listSavedCircuits().filter(c => c.id !== id)
  localStorage.setItem(SAVED_CIRCUITS_KEY, JSON.stringify(next))
  return next
}

export function saveAutosave(doc: CircuitDocument) {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(doc))
  } catch {
    // Ignore quota errors
  }
}

export function loadAutosave(): CircuitDocument | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY)
    return raw ? (JSON.parse(raw) as CircuitDocument) : null
  } catch {
    return null
  }
}

export function saveExperimentResult(record: SavedExperimentResult) {
  try {
    const raw = localStorage.getItem(EXPERIMENT_RESULTS_KEY)
    const list: SavedExperimentResult[] = raw ? JSON.parse(raw) : []
    list.unshift(record)
    localStorage.setItem(EXPERIMENT_RESULTS_KEY, JSON.stringify(list.slice(0, 50)))
  } catch {
    // Ignore storage errors
  }
}

export function listExperimentResults(): SavedExperimentResult[] {
  try {
    const raw = localStorage.getItem(EXPERIMENT_RESULTS_KEY)
    return raw ? (JSON.parse(raw) as SavedExperimentResult[]) : []
  } catch {
    return []
  }
}

export function exportCircuitAsJson(doc: CircuitDocument) {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' })
  triggerDownload(blob, `${sanitizeFilename(doc.name)}.ece.json`)
}

export function importCircuitFromJson(jsonText: string): CircuitDocument {
  const parsed = JSON.parse(jsonText)
  if (!parsed || !Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
    throw new Error('Invalid circuit JSON file: missing components or wires array.')
  }
  return {
    name: parsed.name || 'Imported Circuit',
    components: parsed.components,
    wires: parsed.wires,
    junctions: Array.isArray(parsed.junctions) ? parsed.junctions : [],
    settings: parsed.settings || { mode: 'dc', duration: 0.05, timeStep: 0.0005, maxIterations: 50 },
  }
}

export function exportCanvasAsSvg(svgEl: SVGSVGElement | null, name: string) {
  if (!svgEl) return
  const clone = svgEl.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const serializer = new XMLSerializer()
  const svgStr = serializer.serializeToString(clone)
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' })
  triggerDownload(blob, `${sanitizeFilename(name)}.svg`)
}

export function exportCanvasAsPng(svgEl: SVGSVGElement | null, name: string) {
  if (!svgEl) return
  const clone = svgEl.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const rect = svgEl.getBoundingClientRect()
  const width = Math.max(800, Math.round(rect.width))
  const height = Math.max(500, Math.round(rect.height))
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))

  const serializer = new XMLSerializer()
  const svgStr = serializer.serializeToString(clone)
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#0b0e14'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(pngBlob => {
        if (pngBlob) triggerDownload(pngBlob, `${sanitizeFilename(name)}.png`)
        URL.revokeObjectURL(url)
      }, 'image/png')
    } else {
      URL.revokeObjectURL(url)
    }
  }
  img.src = url
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function sanitizeFilename(name: string): string {
  return (name || 'circuit').replace(/[^a-z0-9_\-]+/gi, '_').toLowerCase()
}
