# ECE Virtual Lab – Interactive Electronic Circuit Design and Simulation

A complete, interactive B.Tech Electronics & Communication Engineering (ECE) virtual laboratory built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, an **SVG schematic circuit editor**, a **Modified Nodal Analysis (MNA)** analog/transient circuit simulator, and a **digital logic simulator**.

## Features

- **Engineering Workbench UI**: Left component library (search + expandable categories), center grid SVG circuit editor (zoom/pan, snap-to-grid, orthogonal wire routing, wire junctions), right property & simulation settings panel, top toolbar, and collapsible bottom measurements/oscilloscope/digital/console panel. Dark theme default with Light theme toggle.
- **Comprehensive Component Library (68 Components)**:
  - **Passive**: Resistor, Variable Resistor, Potentiometer, Capacitor, Variable Capacitor, Polarized Capacitor, Inductor, Transformer, Crystal, Fuse, Switch, Push Button
  - **Semiconductors**: PN Junction Diode, Zener Diode, Schottky Diode, LED (live glow), Photodiode, NPN & PNP BJT, NMOS, PMOS, JFET, SCR, TRIAC, Solar Cell
  - **Sources**: DC Voltage, AC Voltage, Battery, Current Source, Pulse, Sine, Square, Triangle, Clock Source, Ground
  - **Analog ICs**: Op-Amp, Comparator, 555 Timer, 7805/7812/7912 Voltage Regulators, LM317
  - **Digital**: AND, OR, NOT, NAND, NOR, XOR, XNOR, 4:1 MUX, 1:4 DMUX, 4:2 Encoder, 2:4 Decoder, SR Latch, D/JK/T Flip-Flops, 4-bit Binary Counter, 4-bit Shift Register, Logic Input, Logic Output
  - **Instruments**: Voltmeter, Ammeter, Digital Multimeter, Oscilloscope, Function Generator, Frequency Counter, Wattmeter
- **Real Modified Nodal Analysis (MNA) Simulator**:
  - DC operating point & Backward-Euler transient analysis
  - Newton-Raphson nonlinear solver for diodes, Zener diodes, LEDs, BJTs, MOSFETs, Op-Amps, and regulators
  - Clear diagnostics for missing ground, floating nodes, invalid component values, and singular matrices
- **Dual-Channel Oscilloscope**: Channel A & B node selection, Time/div, Volts/div, Start/Stop/Clear, Trigger level & rising/falling edge, auto-measured Frequency, Period, Vpp, and Vmax.
- **Digital Logic Simulator**: Combinational & sequential logic evaluation, rising-edge clock stepping, and automatic Truth Table generation.
- **30 Practical ECE Experiments**: Complete with Aim, Apparatus, SVG Circuit Preview, Theory, Formula, Procedure, Observations, Expected Results, Conclusion, and one-click **"Load Experiment into Circuit Lab"**.
- **14 ECE Engineering Calculators**: Ohm's Law, Resistor Color Code (with visual bands), Series/Parallel Resistors, Voltage Divider, Capacitive/Inductive Reactance, RC Time Constant, RLC Resonance, Frequency & Wavelength, Decibel, Op-Amp Gain, LED Resistor, and BJT Current.
- **Save & Export**: LocalStorage autosave & named circuit management, JSON export/import, SVG download, PNG download, and saved experiment reports.

## Project Structure

```text
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.cjs
├── postcss.config.cjs
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── tailwind.css
    ├── types/
    │   └── circuit.ts
    ├── utils/
    │   ├── exportCircuit.ts
    │   ├── geometry.ts
    │   └── units.ts
    ├── data/
    │   ├── componentLibrary.ts
    │   ├── experiments.ts
    │   └── sampleCircuits.ts
    ├── engine/
    │   ├── calculators.ts
    │   ├── digitalSimulator.ts
    │   ├── mnaSimulator.ts
    │   ├── nodeGraph.ts
    │   └── __tests__/
    │       └── simulator.test.ts
    └── components/
        ├── BottomPanel.tsx
        ├── CalculatorsPanel.tsx
        ├── CircuitCanvas.tsx
        ├── ComponentLibraryPanel.tsx
        ├── ComponentSymbolSvg.tsx
        ├── ExperimentModal.tsx
        ├── OscilloscopeView.tsx
        ├── PropertiesPanel.tsx
        ├── SaveLoadModal.tsx
        └── Toolbar.tsx
```

## Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start development server (http://localhost:3000)
npm run dev

# 3. Run TypeScript type check
npm run lint

# 4. Run automated verification tests
npm test

# 5. Build for production (outputs to dist/)
npm run build
```

## Deployment (Vercel / Netlify)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Connect the repository in **Vercel** or **Netlify**:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Deploy — Vite produces static assets in `dist/` ready for CDN hosting.
