import React from 'react'
import { ComponentInstance, ComponentType } from '../types/circuit'

interface ComponentSymbolSvgProps {
  component: ComponentInstance
  branchCurrent?: number
  digitalState?: 0 | 1
  instrumentReading?: string
  isSelected?: boolean
}

export const ComponentSymbolSvg: React.FC<ComponentSymbolSvgProps> = ({
  component,
  branchCurrent = 0,
  digitalState,
  instrumentReading,
}) => {
  const t = component.type
  const stroke = 'var(--fg)'
  const accent = 'var(--accent)'

  const renderShape = () => {
    switch (t) {
      case ComponentType.Resistor:
      case ComponentType.VariableResistor:
        return (
          <g>
            <line x1={-40} y1={0} x2={-24} y2={0} stroke={stroke} strokeWidth={2} />
            <polyline
              points="-24,0 -20,-9 -12,9 -4,-9 4,9 12,-9 20,9 24,0"
              fill="none"
              stroke={stroke}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <line x1={24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            {t === ComponentType.VariableResistor && (
              <line x1={-16} y1={14} x2={16} y2={-14} stroke={accent} strokeWidth={1.8} />
            )}
          </g>
        )

      case ComponentType.Potentiometer:
        return (
          <g>
            <line x1={-40} y1={0} x2={-24} y2={0} stroke={stroke} strokeWidth={2} />
            <polyline
              points="-24,0 -20,-8 -12,8 -4,-8 4,8 12,-8 20,8 24,0"
              fill="none"
              stroke={stroke}
              strokeWidth={2}
            />
            <line x1={24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={0} y1={-40} x2={0} y2={-12} stroke={accent} strokeWidth={2} />
            <polygon points="-4,-14 4,-14 0,-7" fill={accent} />
          </g>
        )

      case ComponentType.Capacitor:
      case ComponentType.VariableCapacitor:
      case ComponentType.PolarizedCapacitor:
        return (
          <g>
            <line x1={-40} y1={0} x2={-5} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-5} y1={-14} x2={-5} y2={14} stroke={stroke} strokeWidth={2.5} />
            {t === ComponentType.PolarizedCapacitor ? (
              <>
                <path d="M 7,-14 Q 2,0 7,14" fill="none" stroke={stroke} strokeWidth={2.5} />
                <text x={-16} y={-8} fontSize={10} fill={accent} fontWeight="bold">+</text>
              </>
            ) : (
              <line x1={5} y1={-14} x2={5} y2={14} stroke={stroke} strokeWidth={2.5} />
            )}
            <line x1={5} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            {t === ComponentType.VariableCapacitor && (
              <line x1={-14} y1={15} x2={14} y2={-15} stroke={accent} strokeWidth={1.6} />
            )}
          </g>
        )

      case ComponentType.Inductor:
        return (
          <g>
            <line x1={-40} y1={0} x2={-24} y2={0} stroke={stroke} strokeWidth={2} />
            <path
              d="M -24,0 A 6,8 0 0,1 -12,0 A 6,8 0 0,1 0,0 A 6,8 0 0,1 12,0 A 6,8 0 0,1 24,0"
              fill="none"
              stroke={stroke}
              strokeWidth={2}
            />
            <line x1={24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.Transformer:
        return (
          <g>
            <line x1={-40} y1={-20} x2={-16} y2={-20} stroke={stroke} strokeWidth={2} />
            <line x1={-40} y1={20} x2={-16} y2={20} stroke={stroke} strokeWidth={2} />
            <path d="M -16,-20 A 6,7 0 0,1 -16,-7 A 6,7 0 0,1 -16,7 A 6,7 0 0,1 -16,20" fill="none" stroke={stroke} strokeWidth={2} />
            <line x1={-2} y1={-22} x2={-2} y2={22} stroke={accent} strokeWidth={1.8} />
            <line x1={3} y1={-22} x2={3} y2={22} stroke={accent} strokeWidth={1.8} />
            <path d="M 16,-20 A 6,7 0 0,0 16,-7 A 6,7 0 0,0 16,7 A 6,7 0 0,0 16,20" fill="none" stroke={stroke} strokeWidth={2} />
            <line x1={16} y1={-20} x2={40} y2={-20} stroke={stroke} strokeWidth={2} />
            <line x1={16} y1={20} x2={40} y2={20} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.Crystal:
        return (
          <g>
            <line x1={-40} y1={0} x2={-10} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-10} y1={-12} x2={-10} y2={12} stroke={stroke} strokeWidth={2} />
            <rect x={-5} y={-10} width={10} height={20} fill="var(--card)" stroke={accent} strokeWidth={2} />
            <line x1={10} y1={-12} x2={10} y2={12} stroke={stroke} strokeWidth={2} />
            <line x1={10} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.Fuse:
        return (
          <g>
            <line x1={-40} y1={0} x2={-20} y2={0} stroke={stroke} strokeWidth={2} />
            <rect x={-20} y={-8} width={40} height={16} rx={3} fill="var(--card)" stroke={component.properties.blown ? 'var(--error)' : stroke} strokeWidth={2} />
            {!component.properties.blown ? (
              <path d="M -18,0 Q -9,-6 0,0 T 18,0" fill="none" stroke={accent} strokeWidth={1.8} />
            ) : (
              <line x1={-6} y1={-5} x2={6} y2={5} stroke="var(--error)" strokeWidth={2} />
            )}
            <line x1={20} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.Switch:
      case ComponentType.PushButton: {
        const closed = String(component.properties.state) === 'closed'
        return (
          <g>
            <line x1={-40} y1={0} x2={-16} y2={0} stroke={stroke} strokeWidth={2} />
            <circle cx={-14} cy={0} r={3} fill={accent} />
            <line
              x1={-12}
              y1={0}
              x2={14}
              y2={closed ? 0 : -13}
              stroke={closed ? accent : 'var(--warning)'}
              strokeWidth={2.5}
            />
            <circle cx={14} cy={0} r={3} fill={accent} />
            <line x1={16} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )
      }

      case ComponentType.PNJunctionDiode:
      case ComponentType.ZenerDiode:
      case ComponentType.SchottkyDiode:
      case ComponentType.LED:
      case ComponentType.Photodiode: {
        const isLed = t === ComponentType.LED
        const lit = isLed && branchCurrent > 0.0005
        const ledColor = String(component.properties.color || 'Red').toLowerCase()
        const glowFill =
          ledColor === 'green'
            ? '#22c55e'
            : ledColor === 'blue'
            ? '#38bdf8'
            : ledColor === 'yellow'
            ? '#eab308'
            : ledColor === 'white'
            ? '#f8fafc'
            : '#ef4444'
        return (
          <g>
            {lit && (
              <circle cx={0} cy={0} r={20} fill={glowFill} opacity={0.28} />
            )}
            <line x1={-40} y1={0} x2={-10} y2={0} stroke={stroke} strokeWidth={2} />
            <polygon
              points="-10,-12 -10,12 10,0"
              fill={lit ? glowFill : 'var(--card)'}
              stroke={stroke}
              strokeWidth={2}
            />
            <line x1={10} y1={-12} x2={10} y2={12} stroke={stroke} strokeWidth={2.5} />
            {t === ComponentType.ZenerDiode && (
              <>
                <line x1={10} y1={-12} x2={4} y2={-15} stroke={stroke} strokeWidth={2} />
                <line x1={10} y1={12} x2={16} y2={15} stroke={stroke} strokeWidth={2} />
              </>
            )}
            {t === ComponentType.SchottkyDiode && (
              <>
                <polyline points="6,-12 10,-12 10,12 14,12" fill="none" stroke={stroke} strokeWidth={2} />
              </>
            )}
            {(isLed || t === ComponentType.Photodiode) && (
              <>
                <line x1={-2} y1={-16} x2={5} y2={-23} stroke={lit ? glowFill : accent} strokeWidth={1.5} />
                <line x1={5} y1={-13} x2={12} y2={-20} stroke={lit ? glowFill : accent} strokeWidth={1.5} />
              </>
            )}
            <line x1={10} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )
      }

      case ComponentType.NPNTransistor:
      case ComponentType.PNPTransistor:
        return (
          <g>
            <circle cx={4} cy={0} r={22} fill="var(--card)" stroke={stroke} strokeWidth={1.8} />
            <line x1={-40} y1={0} x2={-6} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-6} y1={-13} x2={-6} y2={13} stroke={stroke} strokeWidth={3} />
            <line x1={-6} y1={-6} x2={20} y2={-22} stroke={stroke} strokeWidth={2} />
            <line x1={20} y1={-22} x2={20} y2={-40} stroke={stroke} strokeWidth={2} />
            <line x1={-6} y1={6} x2={20} y2={22} stroke={stroke} strokeWidth={2} />
            <line x1={20} y1={22} x2={20} y2={40} stroke={stroke} strokeWidth={2} />
            <polygon
              points={t === ComponentType.NPNTransistor ? '12,18 18,21 15,13' : '-2,-8 4,-11 1,-3'}
              fill={accent}
            />
          </g>
        )

      case ComponentType.NMOS:
      case ComponentType.PMOS:
      case ComponentType.JFET:
        return (
          <g>
            <circle cx={4} cy={0} r={22} fill="var(--card)" stroke={stroke} strokeWidth={1.8} />
            <line x1={-40} y1={0} x2={-10} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-10} y1={-14} x2={-10} y2={14} stroke={stroke} strokeWidth={2} />
            <line x1={-3} y1={-14} x2={-3} y2={14} stroke={accent} strokeWidth={2} strokeDasharray="5,3" />
            <line x1={-3} y1={-10} x2={20} y2={-10} stroke={stroke} strokeWidth={2} />
            <line x1={20} y1={-10} x2={20} y2={-40} stroke={stroke} strokeWidth={2} />
            <line x1={-3} y1={10} x2={20} y2={10} stroke={stroke} strokeWidth={2} />
            <line x1={20} y1={10} x2={20} y2={40} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.SCR:
      case ComponentType.TRIAC:
        return (
          <g>
            <line x1={-40} y1={0} x2={-12} y2={0} stroke={stroke} strokeWidth={2} />
            <polygon points="-12,-12 -12,12 10,0" fill="var(--card)" stroke={stroke} strokeWidth={2} />
            <line x1={10} y1={-12} x2={10} y2={12} stroke={stroke} strokeWidth={2.5} />
            <line x1={10} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={0} y1={40} x2={0} y2={8} stroke={accent} strokeWidth={2} />
          </g>
        )

      case ComponentType.DcVoltageSource:
      case ComponentType.Battery:
      case ComponentType.SolarCell:
        return (
          <g>
            <line x1={-40} y1={0} x2={-8} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-8} y1={-15} x2={-8} y2={15} stroke={accent} strokeWidth={2.8} />
            <line x1={2} y1={-8} x2={2} y2={8} stroke={stroke} strokeWidth={2} />
            <line x1={10} y1={-15} x2={10} y2={15} stroke={accent} strokeWidth={2.8} />
            <line x1={18} y1={-8} x2={18} y2={8} stroke={stroke} strokeWidth={2} />
            <line x1={18} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            <text x={-20} y={-10} fontSize={11} fill={accent} fontWeight="bold">+</text>
          </g>
        )

      case ComponentType.AcVoltageSource:
      case ComponentType.SineSource:
      case ComponentType.SquareSource:
      case ComponentType.TriangleSource:
      case ComponentType.PulseSource:
      case ComponentType.FunctionGenerator:
      case ComponentType.CurrentSource:
        return (
          <g>
            <line x1={-40} y1={0} x2={-18} y2={0} stroke={stroke} strokeWidth={2} />
            <circle cx={0} cy={0} r={18} fill="var(--card)" stroke={accent} strokeWidth={2} />
            {t === ComponentType.CurrentSource ? (
              <path d="M -8,0 L 8,0 M 3,-5 L 8,0 L 3,5" fill="none" stroke={stroke} strokeWidth={2} />
            ) : t === ComponentType.SquareSource || t === ComponentType.PulseSource ? (
              <polyline points="-10,4 -10,-5 0,-5 0,5 10,5 10,-4" fill="none" stroke={stroke} strokeWidth={1.8} />
            ) : t === ComponentType.TriangleSource ? (
              <polyline points="-10,4 -5,-5 5,5 10,-4" fill="none" stroke={stroke} strokeWidth={1.8} />
            ) : (
              <path d="M -10,0 Q -5,-10 0,0 T 10,0" fill="none" stroke={stroke} strokeWidth={2} />
            )}
            <line x1={18} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            <text x={-24} y={-8} fontSize={10} fill={accent} fontWeight="bold">+</text>
          </g>
        )

      case ComponentType.ClockSource: {
        const high = String(component.properties.state) === '1'
        return (
          <g>
            <rect x={-30} y={-15} width={50} height={30} rx={5} fill="var(--card)" stroke={high ? accent : stroke} strokeWidth={2} />
            <polyline points="-20,5 -20,-5 -10,-5 -10,5 0,5 0,-5 10,-5" fill="none" stroke={high ? accent : stroke} strokeWidth={1.8} />
            <line x1={20} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )
      }

      case ComponentType.Ground:
        return (
          <g>
            <line x1={0} y1={-20} x2={0} y2={0} stroke={stroke} strokeWidth={2} />
            <line x1={-16} y1={0} x2={16} y2={0} stroke={accent} strokeWidth={2.5} />
            <line x1={-10} y1={6} x2={10} y2={6} stroke={accent} strokeWidth={2} />
            <line x1={-4} y1={12} x2={4} y2={12} stroke={accent} strokeWidth={2} />
          </g>
        )

      case ComponentType.OperationalAmplifier:
      case ComponentType.Comparator:
        return (
          <g>
            <polygon points="-24,-28 -24,28 24,0" fill="var(--card)" stroke={accent} strokeWidth={2} />
            <line x1={-40} y1={-20} x2={-24} y2={-20} stroke={stroke} strokeWidth={2} />
            <line x1={-40} y1={20} x2={-24} y2={20} stroke={stroke} strokeWidth={2} />
            <line x1={24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            <text x={-20} y={-15} fontSize={11} fill={accent} fontWeight="bold">+</text>
            <text x={-20} y={24} fontSize={12} fill={stroke} fontWeight="bold">−</text>
            {t === ComponentType.OperationalAmplifier && (
              <>
                <line x1={0} y1={-40} x2={0} y2={-14} stroke={stroke} strokeWidth={1.5} />
                <line x1={0} y1={40} x2={0} y2={14} stroke={stroke} strokeWidth={1.5} />
              </>
            )}
          </g>
        )

      case ComponentType.AndGate:
      case ComponentType.NandGate:
        return (
          <g>
            <line x1={-40} y1={-20} x2={-20} y2={-20} stroke={stroke} strokeWidth={2} />
            <line x1={-40} y1={20} x2={-20} y2={20} stroke={stroke} strokeWidth={2} />
            <path d="M -20,-24 L 0,-24 A 24,24 0 0,1 0,24 L -20,24 Z" fill="var(--card)" stroke={accent} strokeWidth={2} />
            {t === ComponentType.NandGate && <circle cx={27} cy={0} r={4} fill="var(--card)" stroke={accent} strokeWidth={2} />}
            <line x1={t === ComponentType.NandGate ? 31 : 24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.OrGate:
      case ComponentType.NorGate:
      case ComponentType.XorGate:
      case ComponentType.XnorGate: {
        const hasBubble = t === ComponentType.NorGate || t === ComponentType.XnorGate
        const hasXor = t === ComponentType.XorGate || t === ComponentType.XnorGate
        return (
          <g>
            <line x1={-40} y1={-20} x2={-18} y2={-20} stroke={stroke} strokeWidth={2} />
            <line x1={-40} y1={20} x2={-18} y2={20} stroke={stroke} strokeWidth={2} />
            {hasXor && <path d="M -26,-24 Q -16,0 -26,24" fill="none" stroke={accent} strokeWidth={2} />}
            <path d="M -20,-24 Q -10,0 -20,24 Q 10,24 24,0 Q 10,-24 -20,-24 Z" fill="var(--card)" stroke={accent} strokeWidth={2} />
            {hasBubble && <circle cx={28} cy={0} r={4} fill="var(--card)" stroke={accent} strokeWidth={2} />}
            <line x1={hasBubble ? 32 : 24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )
      }

      case ComponentType.NotGate:
        return (
          <g>
            <line x1={-40} y1={0} x2={-16} y2={0} stroke={stroke} strokeWidth={2} />
            <polygon points="-16,-16 -16,16 16,0" fill="var(--card)" stroke={accent} strokeWidth={2} />
            <circle cx={20} cy={0} r={4} fill="var(--card)" stroke={accent} strokeWidth={2} />
            <line x1={24} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )

      case ComponentType.LogicInput: {
        const high = String(component.properties.state) === '1'
        return (
          <g>
            <rect
              x={-26}
              y={-15}
              width={46}
              height={30}
              rx={6}
              fill={high ? 'var(--accent-dim)' : 'var(--card)'}
              stroke={high ? accent : stroke}
              strokeWidth={2}
            />
            <text x={-3} y={5} textAnchor="middle" fontSize={13} fontWeight="bold" fill={high ? accent : stroke}>
              {high ? '1' : '0'}
            </text>
            <line x1={20} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
          </g>
        )
      }

      case ComponentType.LogicOutput: {
        const high = digitalState === 1
        return (
          <g>
            <line x1={-40} y1={0} x2={-18} y2={0} stroke={stroke} strokeWidth={2} />
            <circle
              cx={0}
              cy={0}
              r={16}
              fill={high ? accent : 'var(--card)'}
              stroke={high ? accent : stroke}
              strokeWidth={2}
            />
            <text x={0} y={5} textAnchor="middle" fontSize={13} fontWeight="bold" fill={high ? '#0b0e14' : stroke}>
              {digitalState ?? '—'}
            </text>
          </g>
        )
      }

      case ComponentType.Voltmeter:
      case ComponentType.Ammeter:
      case ComponentType.Dmm:
      case ComponentType.Wattmeter:
      case ComponentType.FrequencyCounter: {
        const letter =
          t === ComponentType.Voltmeter
            ? 'V'
            : t === ComponentType.Ammeter
            ? 'A'
            : t === ComponentType.Wattmeter
            ? 'W'
            : t === ComponentType.FrequencyCounter
            ? 'Hz'
            : 'DMM'
        return (
          <g>
            <line x1={-40} y1={0} x2={-20} y2={0} stroke={stroke} strokeWidth={2} />
            <circle cx={0} cy={0} r={20} fill="var(--card)" stroke="var(--info)" strokeWidth={2} />
            <text x={0} y={4} textAnchor="middle" fontSize={12} fontWeight="bold" fill="var(--info)">
              {letter}
            </text>
            <line x1={20} y1={0} x2={40} y2={0} stroke={stroke} strokeWidth={2} />
            {instrumentReading && (
              <text x={0} y={-26} textAnchor="middle" fontSize={10} fill={accent} className="font-mono">
                {instrumentReading}
              </text>
            )}
          </g>
        )
      }

      default: {
        // Generic IC / Multi-pin block (555, Regulators, MUX, DMUX, Flip-Flops, Counter, Shift Register, Oscilloscope)
        const isWide =
          t === ComponentType.Timer555 ||
          t === ComponentType.Multiplexer ||
          t === ComponentType.Demultiplexer ||
          t === ComponentType.Encoder ||
          t === ComponentType.Decoder ||
          t === ComponentType.SrLatch ||
          t === ComponentType.DFlipFlop ||
          t === ComponentType.JkFlipFlop ||
          t === ComponentType.TFlipFlop ||
          t === ComponentType.Counter ||
          t === ComponentType.ShiftRegister
        const w = isWide ? 84 : 52
        const h =
          t === ComponentType.Multiplexer
            ? 110
            : t === ComponentType.Timer555 || t === ComponentType.Demultiplexer
            ? 100
            : isWide
            ? 84
            : 44
        return (
          <g>
            <rect
              x={-w / 2}
              y={-h / 2}
              width={w}
              height={h}
              rx={5}
              fill="var(--card)"
              stroke={accent}
              strokeWidth={2}
            />
            <text x={0} y={4} textAnchor="middle" fontSize={11} fontWeight="bold" fill={stroke}>
              {component.type.replace(/_/g, ' ').slice(0, 8).toUpperCase()}
            </text>
          </g>
        )
      }
    }
  }

  return <>{renderShape()}</>
}
