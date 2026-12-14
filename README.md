<div align="center">

# Physics II Interactive Laboratory Simulator
### شبیه‌ساز تعاملی آزمایشگاه فیزیک ۲ — الکتریسیته، مغناطیس و مهندسی مواد

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2dd4bf?style=for-the-badge&logo=githubpages&logoColor=white)](https://0antuosh0-create.github.io/physics2-lab-sim/)
[![React](https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Tests-24%20Passing-22c55e?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

A browser-based virtual physics and electrical measurements laboratory tailored to Iranian undergraduate engineering curricula (**وزارت علوم**), pairing a deterministic **Modified Nodal Analysis (MNA)** circuit solver with **830-point breadboard wiring**, **real-time fault diagnostics**, and **Materials Engineering & Metallurgy** integration.

**[Open Live Simulator →](https://0antuosh0-create.github.io/physics2-lab-sim/)**

</div>

---

## Key Capabilities | امکانات کلیدی

### 1. Authentic Breadboard & Bench Instruments
- **830-Point Solderless Breadboard:** Accurate internal node mapping (split/continuous power rails, 5-pin terminal strips, DIP center ravine), live strip continuity preview, DC node voltage hover telemetry, and multi-color point-to-point curved jumper wires with animated current flow.
- **DC Power Supply (`PSU-2010`):** Variable `0–20 V`, current limiting (`CC` indicator), selectable internal source resistance ($r_s$) for loading experiments, and terminal jacks (`PSU+`, `PSU-`).
- **True-RMS Digital Multimeter (`DMM-6500`):** Interactive rotary selector (`OFF`, `V DC`, `V AC`, `Ω`, `mA`, `10A`), 4 physical jacks (`V/Ω`, `COM`, `mA`, `10A`), and realistic blown-fuse simulation + reset on overcurrent or miswiring.
- **Function Generator (`FG-120`):** `100 Hz – 12 kHz`, adjustable amplitude (`Vpp`), and Sine / Square / Triangle waveform generation.
- **Dual-Channel Oscilloscope (`DSO-2CH`):** Interactive `Y-T` and `X-Y` (Lissajous) modes, `Auto-Set`, independent channel toggles, `V/div` & `Time/div` scaling, interactive waveform cursor readout, and phase-difference ($\Delta\varphi$) measurement.
- **Solenoid Magnetic Rig:** Movable Hall probe along the solenoid axis with live magnetic flux density readout (`mT`).

### 2. Dual Learning Modes & Fault Detection
- **Guided Step-by-Step Mode (آموزش گام‌به‌گام):** Highlights target source/destination pins step-by-step, locks off-sequence wiring until verified, and tracks progress across checklists and the Theory Drawer.
- **Free Lab & Fault Diagnostics (تمرین آزاد و عیب‌یابی):** Allows unrestricted breadboard wiring while detecting short circuits, ammeter parallel shorts, wrong DMM dial/jack selection, floating oscilloscope ground clips, live ohmmeter danger, and reversed electrolytic capacitor polarity in Persian.

### 3. Physics-Driven MNA Circuit Engine
- **DC Linear & Nonlinear Solver:** Iterative convergence for temperature-dependent tungsten filament Joule heating ($R(T)$ coupled with Stefan–Boltzmann radiation + linear thermal conduction).
- **AC Complex Phasor Solver:** Frequency-domain nodal analysis (`src/engine/complex.ts`) computing node voltages, phase shifts, RLC resonance curves, and mutual coupling with core-loss modeling.
- **Transient Time-Domain Stepper:** Real-time $V_C(t)$ integration for RC charging/discharging with interactive SPDT switch control.

### 4. Materials Science & Metallurgy Integration
Every placed component maps to its physical material system in `src/materials/materialsData.ts`, dynamically linking electrical readings to microstructure and alloy properties:
- **Conductors & Precision Alloys:** Annealed ETP Copper ($\text{Cu}$), Aluminium ($\text{Al}$), Nichrome 80 ($\text{Ni}_{80}\text{Cr}_{20}$), Manganin ($\text{Cu}_{86}\text{Mn}_{12}\text{Ni}_2$), Carbon Film / $\text{Al}_2\text{O}_3$, and Drawn Tungsten ($\text{W}$ BCC).
- **Matthiessen's Rule & Thermal Drift:** Toggle between Manganin ($\alpha \approx 0$) and pure Copper ($\alpha = +0.0039\ \text{K}^{-1}$) across variable ambient temperatures in the Wheatstone Bridge, or observe phonon-scattering resistivity growth ($\rho(T)/\rho_0$) in heated tungsten filaments.
- **Dielectrics & Soft Magnetic Cores:** Non-polar Polypropylene film vs. polarized Anodized $\text{Al}_2\text{O}_3$ dielectrics, plus selectable Air Core ($\mu_r = 1$), Laminated Silicon Steel ($\text{Fe–3.2\%Si}$), and $\text{Mn–Zn}$ Ferrite cores affecting inductance, resonance quality factor ($Q$), core losses, and Faraday EMF.
- **Live Electron Scattering & Flux Schematic:** Dynamic lattice animation scaled by temperature and current alongside field-line diagrams.

---

## Experiment Curriculum | سرفصل ۹ آزمایش

| ID | Domain | Title (Persian) | Key Concepts |
| :--- | :--- | :--- | :--- |
| `exp-01` | `DC` | آزمایش ۱: آشنایی با مولتی‌متر، منبع تغذیه و کد رنگی مقاومت‌ها | DMM jacks/dials, 4-band resistor color code, series/parallel equivalence |
| `exp-02` | `DC` | آزمایش ۲: تحقیق قانون اهم و بررسی المان غیرخطی (لامپ رشته‌ای) | Ohmic $V\text{–}I$ linearity vs. tungsten filament Joule heating |
| `exp-03` | `DC` | آزمایش ۳: بررسی قوانین کیرشهف (KCL و KVL) در مدار چندحلقه | Multi-loop node voltages and branch current conservation |
| `exp-04` | `DC` | آزمایش ۴: پل وتستون و اندازه‌گیری دقیق مقاومت مجهول | Null-balance detection & Manganin vs. Copper thermal drift |
| `exp-05` | `DC` | آزمایش ۵: تعیین مقاومت درونی منبع تغذیه و اثر بارگذاری | Terminal voltage drop $V_t = \varepsilon - I r_s$ under variable load |
| `exp-06` | `AC` | آزمایش ۶: آشنایی با اسیلوسکوپ و ژنراتور تابع (امواج AC و لیساژو) | `Vpp`/`Vrms` calibration, frequency period, X-Y phase ellipses |
| `exp-07` | `Transient` | آزمایش ۷: شارژ و دشارژ خازن در مدار RC و تعیین ثابت زمانی τ | Exponential $V_C(t)$ curves, $\tau = RC$, capacitor polarity safety |
| `exp-08` | `AC` | آزمایش ۸: مدار RLC سری در جریان متناوب و پدیده تشدید (رزونانس) | Resonance $f_0$, phase angle $\Delta\varphi$, bandwidth & magnetic cores |
| `exp-09` | `Magnetism` | آزمایش ۹: میدان مغناطیسی سیم‌لوله و قانون القای الکترومغناطیسی فارادی | Axial $B(x)$ profile & Faraday induced EMF across core materials |

---

## Architecture | معماری پروژه

```text
physics2-lab-sim/
├── .github/workflows/deploy.yml   # CI test, typecheck & GitHub Pages deployment
├── index.html                     # RTL root document (fa, dark-first Phosphor Lab theme)
├── src/
│   ├── App.tsx                    # Lab bench orchestration, pin projection & transient loop
│   ├── index.css                  # Phosphor Lab design tokens (Night/Day bench themes)
│   ├── engine/                    # Pure TypeScript simulation & diagnostics engine
│   │   ├── breadboard.ts          # 830-point coordinate grid & strip equivalence solver
│   │   ├── complex.ts             # Complex arithmetic helpers for AC phasors
│   │   ├── mna.ts                 # DC, AC phasor & transient MNA solver
│   │   ├── diagnostics.ts         # Wiring safety & instrumentation fault rules
│   │   ├── resistorColorCode.ts   # 4-band resistor color decoder
│   │   └── __tests__/             # Vitest suites (engine, analytical, materials, experiments)
│   ├── experiments/               # 9 typed experiment specs, steps, reference wires & plots
│   ├── materials/                 # Metallurgical catalog & microstructure specs
│   └── components/
│       ├── instruments/           # PSU, DMM, Function Generator, Oscilloscope & Solenoid rig
│       ├── workbench/             # BreadboardSVG, ComponentGraphic, WireOverlay, WorkflowBar & Dock
│       ├── materials/             # MaterialInspector & MicrostructureDiagram
│       ├── layout/                # HeaderBar, ExperimentCatalogModal & TheoryDrawer
│       └── report/                # Interactive LabReportModal with SVG charts & print layout
└── vite.config.ts
```

---

## Local Development & Verification | اجرا و توسعه

### Prerequisites
- Node.js `20+` (CI uses Node `22`)
- npm `10+`

### Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run all 4 Vitest suites (24 unit & analytical tests)
npm test

# Type-check & create production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## Documentation

Additional architecture, curriculum research, and refinement notes are included in the repository:
- [RESEARCH_AND_SPEC.md](RESEARCH_AND_SPEC.md) — Curriculum discovery, experiment wiring specs, fault catalog, and MNA model definition
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design, RTL layout specification, and component boundaries
- [DESIGN_AND_MATERIALS_SPEC.md](DESIGN_AND_MATERIALS_SPEC.md) — Visual identity and Materials Engineering pedagogical mapping

---

## License

Released under the **ISC** License (see [package.json](package.json)).
