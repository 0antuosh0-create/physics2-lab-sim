<div align="center">

# Physics II Interactive Laboratory Simulator
### Electricity, Magnetism & Materials Engineering Virtual Workbench

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0f766e?style=for-the-badge&logo=githubpages&logoColor=white)](https://0antuosh0-create.github.io/physics2-lab-sim/)
[![React 19](https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Tests-24%20Passing-16a34a?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: ISC](https://img.shields.io/badge/License-ISC-475569?style=for-the-badge)](package.json)

**[Launch Live Simulator](https://0antuosh0-create.github.io/physics2-lab-sim/)** · **English** · **[نسخه فارسی (Persian README)](README.fa.md)**

</div>

---

## Overview

**Physics II Interactive Laboratory Simulator** (`physics2-lab-sim`) is a zero-backend virtual engineering laboratory designed around undergraduate Physics II (Electricity & Magnetism) curricula. Instead of hardcoded lookup outputs, it couples an interactive **830-point solderless breadboard** and physical bench instruments directly to a deterministic **Modified Nodal Analysis (MNA)** solver, real-time wiring fault diagnostics, and **Materials Science & Metallurgy** inspection.

Students wire instruments onto the breadboard point by point, trigger and diagnose realistic lab mistakes (parallel ammeter shorts, blown multimeter fuses, floating oscilloscope ground clips, reversed electrolytic capacitors), log live telemetry into plots, and explore how alloy composition, temperature, dielectrics, and magnetic cores govern circuit behavior.

---

## System Architecture

```mermaid
flowchart LR
    UI["Bench UI (Breadboard + Instruments)"] -->|"Wires & Component States"| Graph["830-Point Strip Topology"]
    Graph --> MNA["MNA Solver (DC / AC Phasor / RC Transient)"]
    Graph --> Diag["Safety & Fault Diagnostics"]
    MNA --> Inst["Live Readings (PSU / DMM / DSO / Hall Probe)"]
    MNA --> Mat["Material Inspector (Matthiessen, Joule Heating, Core Loss)"]
    Inst --> Report["Live Curves & Printable Lab Report"]
```

---

## Key Features

### 1. Authentic Breadboard & Bench Instruments
| Instrument / System | Model / Spec | Implemented Capabilities |
| :--- | :--- | :--- |
| **Solderless Breadboard** | 830 tie-points (`a–e`, `f–j`, top/bottom power rails) | Strip continuity highlighting on hover, DC node potential readout, color-coded Bezier jumper wires, animated current flow, click-to-remove wiring |
| **DC Power Supply** | `PSU-2010` (`0–20 V`, `1.0 A`) | Power toggle, fine steppers & slider, `CC` current-limit indicator, selectable internal source resistance $r_s$ (`exp-05`), `PSU+` / `PSU-` jacks |
| **Digital Multimeter** | `DMM-6500` True-RMS | 6-mode rotary dial (`OFF`, `V DC`, `V AC`, `Ω`, `mA`, `10A`), 4 physical jacks (`V/Ω`, `COM`, `mA`, `10A`), automatic fuse blow & reset on overload |
| **Function Generator** | `FG-120` (`100 Hz – 12 kHz`) | `1.0–16.0 Vpp` amplitude, Sine / Square / Triangle waveform switching, output toggle, `FG OUT` / `FG GND` terminals |
| **Dual-Channel Oscilloscope** | `DSO-2CH` Phosphor Display | `Y-T` and `X-Y` (Lissajous) modes, `Auto-Set`, independent `CH1`/`CH2` toggles, `V/div` & `Time/div`, interactive cursor probe, $\Delta\varphi$ & `Vpp` readout |
| **Solenoid Rig** | Movable Hall Probe | Continuous axial position control (`cm`) with live magnetic flux density readout (`mT`) |

### 2. Dual Learning Modes & Automated Fault Detection
- **Guided Step-by-Step Mode:** Highlights exact source/destination sockets and instrument jacks sequentially, blocks off-step misconnections with corrective feedback, and tracks checklist completion inside the Theory Drawer.
- **Free Lab & Diagnostics Mode:** Enables open experimentation while continuously checking for short circuits, parallel ammeter faults, floating oscilloscope references, energized ohmmeter usage, wrong DMM jack/dial combinations, and reversed electrolytic capacitor polarity.

### 3. Physics-Accurate MNA Circuit Engine
- **Linear & Nonlinear DC Analysis:** Nodal conductance matrix solver (`src/engine/mna.ts`) with iterative convergence for temperature-dependent tungsten filament resistance (coupling Joule heating with Stefan–Boltzmann radiation and linear conduction).
- **Complex AC Phasor Analysis:** Frequency-domain solver (`src/engine/complex.ts`) computing RMS magnitudes, phase shifts, RLC series resonance curves, and transformer mutual coupling across core materials.
- **Time-Domain RC Transient Stepper:** Real-time capacitor voltage integration ($V_C(t)$) synced with interactive SPDT charge/discharge switching.

### 4. Materials Engineering & Metallurgy Integration
Every circuit component connects dynamically to its physical material system in [`src/materials/materialsData.ts`](src/materials/materialsData.ts):

| Material Class | Implemented Alloys / Systems | Physical & Circuit Coupling |
| :--- | :--- | :--- |
| **Conductors & Heating Alloys** | Annealed ETP Copper (`Cu 99.95%`), Aluminium (`Al`), Nichrome 80 (`Ni₈₀Cr₂₀`) | Live 1 m jumper wire resistance & voltage-drop comparison at operating current |
| **Precision & Nonlinear Resistors** | Carbon Film (`C + Al₂O₃`), Manganin (`Cu₈₆Mn₁₂Ni₂`), Drawn Tungsten (`W` BCC) | Matthiessen's rule ($\rho = \rho_R + \rho_L(T)$), Wheatstone bridge thermal drift ($\alpha \approx 0$ vs. $+0.0039\ \text{K}^{-1}$), dynamic $\rho(T)/\rho_0$ filament scaling |
| **Dielectrics** | Polypropylene / $\text{TiO}_2$ Film, Anodized Aluminum Oxide (`Al / Al₂O₃`) | Non-polar AC/RLC suitability vs. unidirectional electrochemical oxide barrier safety |
| **Magnetic Cores** | Air Core ($\mu_r = 1.0$), Laminated Silicon Steel (`Fe–3.2%Si`, $\mu_{r,\text{eff}} \approx 4.2$), Mn–Zn Ferrite ($\mu_{r,\text{eff}} \approx 6.5$) | Inductance scaling, RLC resonance frequency ($f_0$), quality factor ($Q$), eddy/hysteresis core losses, and Faraday EMF |

### 5. Live Data Logging, Plotting & Print-Ready Reports
- Capture instrument measurements directly into structured per-experiment data tables (`WorkbenchDock`).
- Plot experimental data points alongside analytical theory curves in real time and export formatted reports (`LabReportModal`) via browser print-to-PDF.

---

## Experiment Curriculum

| ID | Domain | Experiment Title (Persian UI) | Core Topics Covered |
| :--- | :--- | :--- | :--- |
| `exp-01` | `DC` | آزمایش ۱: آشنایی با مولتی‌متر، منبع تغذیه و کد رنگی مقاومت‌ها | DMM jacks & ranges, 4-band resistor color code, series/parallel networks |
| `exp-02` | `DC` | آزمایش ۲: تحقیق قانون اهم و بررسی المان غیرخطی (لامپ رشته‌ای) | Ohmic $V\text{–}I$ linearity vs. nonlinear tungsten filament heating |
| `exp-03` | `DC` | آزمایش ۳: بررسی قوانین کیرشهف (KCL و KVL) در مدار چندحلقه | Multi-loop node potentials and KCL/KVL branch verification |
| `exp-04` | `DC` | آزمایش ۴: پل وتستون و اندازه‌گیری دقیق مقاومت مجهول | Null-balance bridge measurement & Manganin vs. Copper thermal drift |
| `exp-05` | `DC` | آزمایش ۵: تعیین مقاومت درونی منبع تغذیه و اثر بارگذاری | Terminal voltage drop ($V_t = \varepsilon - I r_s$) and maximum power transfer |
| `exp-06` | `AC` | آزمایش ۶: آشنایی با اسیلوسکوپ و ژنراتور تابع (امواج AC و لیساژو) | `Vpp`/`Vrms` calibration, period, and X-Y Lissajous phase ellipses |
| `exp-07` | `Transient` | آزمایش ۷: شارژ و دشارژ خازن در مدار RC و تعیین ثابت زمانی τ | Exponential $V_C(t)$ charge/discharge, $\tau = RC$, polarity safety |
| `exp-08` | `AC` | آزمایش ۸: مدار RLC سری در جریان متناوب و پدیده تشدید (رزونانس) | Resonance frequency $f_0$, phase $\Delta\varphi$, bandwidth & magnetic cores |
| `exp-09` | `Magnetism` | آزمایش ۹: میدان مغناطیسی سیم‌لوله و قانون القای الکترومغناطیسی فارادی | Axial $B(x)$ solenoid profile & Faraday EMF across core materials |

---

## Repository Structure

```text
physics2-lab-sim/
├── .github/workflows/deploy.yml   # Automated test, typecheck & GitHub Pages deployment
├── index.html                     # RTL root document (lang="fa", Night/Day Phosphor Lab shell)
├── src/
│   ├── App.tsx                    # Workbench state, pin projection & transient simulation loop
│   ├── index.css                  # Phosphor Lab theme tokens (Dark & Light modes) & print styles
│   ├── engine/
│   │   ├── breadboard.ts          # 830-point geometry & strip connectivity resolver
│   │   ├── complex.ts             # Complex phasor arithmetic for AC circuit analysis
│   │   ├── mna.ts                 # DC, AC phasor & RC transient MNA circuit engine
│   │   ├── diagnostics.ts         # Wiring safety & instrumentation fault detector
│   │   ├── resistorColorCode.ts   # 4-band resistor color decoder
│   │   └── __tests__/             # 4 Vitest suites (24 engine, analytical, material & exp tests)
│   ├── experiments/               # 9 typed experiment definitions, steps, wires & theory curves
│   ├── materials/                 # Metallurgy & microstructure catalog (materialsData.ts)
│   └── components/
│       ├── instruments/           # PSU, DMM, Function Generator, Oscilloscope & Solenoid rig
│       ├── workbench/             # BreadboardSVG, ComponentGraphic, WireOverlay, WorkflowBar & Dock
│       ├── materials/             # MaterialInspector & MicrostructureDiagram
│       ├── layout/                # HeaderBar, ExperimentCatalogModal & TheoryDrawer
│       └── report/                # LabReportModal with SVG charts & print-to-PDF layout
└── vite.config.ts                 # Vite 8 + React + Tailwind v4 configuration
```

---

## Local Development & Verification

### Prerequisites
- **Node.js** `20+` (CI runs on Node `22`)
- **npm** `10+`

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Run all 4 Vitest test suites (24 tests)
npm test

# 4. Type-check and build production assets
npm run build

# 5. Preview the production bundle locally
npm run preview
```

---

## Design & Technical Documentation

- [`RESEARCH_AND_SPEC.md`](RESEARCH_AND_SPEC.md) — Curriculum discovery, physical wiring specifications, failure modes, and MNA model design
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — Frontend system architecture, RTL typography system, and state boundaries
- [`DESIGN_AND_MATERIALS_SPEC.md`](DESIGN_AND_MATERIALS_SPEC.md) — Visual design system and Materials Engineering pedagogical integration

---

## License

Licensed under the **ISC** License. See [`package.json`](package.json) for details.
