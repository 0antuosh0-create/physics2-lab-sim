# UI/UX Research, Live Audit & Refinement Plan — Phosphor Lab

**Project:** `physics2-lab-sim` (شبیه‌ساز تعاملی آزمایشگاه فیزیک ۲)  
**Phase:** Research & Critical Evaluation prior to Implementation

---

## 1. Benchmark Insights from Scientific & Instrumentation Software

We analyzed interaction patterns and visual systems across leading scientific tools and virtual labs:

1. **Tektronix (TekScope / 4–6 Series MSO) & Keysight (Infiniium):**
   - *Waveform-First Hierarchy:* Channel toggles (`CH1`, `CH2`) and measurement readouts behave as direct, color-coded badges anchored immediately around the graticule rather than scattered generic buttons.
   - *Interactive Measurement Cursors:* Engineers read exact $(t, V)$ values by scrubbing directly across the waveform display rather than estimating grid divisions by eye.
2. **Saleae Logic 2, Wokwi & CircuitLab:**
   - *Direct Breadboard Continuity & Hover Clarity:* Hovering a socket or jumper immediately reveals electrical continuity and origin/destination metadata without requiring users to trace tangled lines manually.
   - *Obstruction-Free Routing Channels:* Wires should transit along dedicated gutters/channels rather than passing over interactive buttons (`Charge/Discharge`, `Clear`, `Undo`) that the student must click mid-experiment.
3. **PhET Interactive Simulations, Desmos & GeoGebra:**
   - *Real-Time Linking ("Golden Triangle"):* Adjusting a physical parameter (voltage slider, potentiometer, switch position, core alloy, or ambient temperature) should reflect immediately across hardware displays, component state, live circuit diagrams, and analytical charts.
   - *Error Tolerance & Ergonomic Targets:* Frequent fine-manipulation targets (wire color spools, `+/-` voltage steppers) need comfortable hit targets (`≥ 24–28 px`) with clear active selection rings and keyboard escape paths.
4. **Scientific Dark Theme & Telemetry Typography Standards:**
   - *Elevation via Luminance (No Halation):* Avoid pure `#000000` / `#FFFFFF`; enforce desaturated navy/slate surfaces with progressive luminance (`canvas < bench < chrome < elevated chassis`), `tabular-nums` on all numeric telemetry, and redundant icon+text+color fault cues for WCAG accessibility.

---

## 2. Live Browser & Interaction Audit Findings (Phosphor Lab)

Running Playwright across `1280×800` (compact laptop), `1440×900` (standard desktop), `390×844` (mobile), Night & Day themes, and all 9 experiments exposed **5 high-impact UX issues**:

1. **Critical Bug — Active Step Guidance Squished/Overlapped in `BreadboardWorkflowBar`:**
   - Because `BreadboardWorkflowBar` places the mission guide (`گام ۱/۷`, progress bar, instruction, pin badge, `مراحل`) on the **same flex-wrap row** as all wire color spools and action buttons (`واگرد`, `پاک کردن`, `مدار آماده آزمایش`), the instruction container gets compressed to ~15px (`...l`) at `1440×900` and physically overlaps its neighbors at `1280×800` RTL!
   - **Root Cause:** Single shared flex row without separating primary pedagogical instruction from tool controls.
2. **Critical Layout Issue — 3-Instrument Experiments (`Exp 5, 6, 7`) Push `WorkbenchDock` Off-Screen & Occlude Switches with Wires:**
   - Stacking `Instrument Shelf -> Workflow Bar -> SPDT Switch Bar -> 900px Breadboard` vertically causes two problems:
     a) `WorkbenchDock` is pushed below the `900px` fold on `Exp 5, 6, 7` (students lose immediate access to `MaterialInspector`, steps, and live charts).
     b) Jumper wires running from top instruments down to the breadboard cross **directly on top of** the `کلید: شارژ (Charge)` button, `t / Vc` timer readout, `واگرد`, and `پاک کردن`.
   - **Fix:** In 3-instrument mode, render Row 2 as a compact `lg:grid-cols-12` split (`lg:col-span-8` Breadboard directly under the instruments so leads drop unobstructed into the board, paired beside `lg:col-span-4` Mission Guide, Wire Controls & SPDT/Potentiometer Panel!). This simultaneously eliminates wire-over-button occlusion AND saves ~95px vertically so `WorkbenchDock` appears cleanly above the fold!
3. **Micro Hit-Target Ergonomics (`18×18px` buttons flagged in Playwright DOM Audit):**
   - Wire swatch buttons (`18×18px`) and PSU `−`/`+` step buttons (`18×18px`) are too small for effortless clicking/touching. Enlarge hit-targets to `26–28px` (`p-1` outer hit box around the `16px` swatch; `w-6 h-6` steppers).
4. **Oscilloscope Cursor Readout (TekScope / Saleae Pattern):**
   - Students reading RC exponential curves (`Exp 7`), RLC resonance peaks (`Exp 8`), and Faraday derivative square waves (`Exp 9`) benefit hugely from hovering directly on the DSO phosphor screen to see a **live vertical hairline cursor + $(t, V_1, V_2)$ digital readout badge**!
5. **Catalog Modal / Discoverability & Wire Hover Identification:**
   - Ensure Breadboard components show clearer interactive hover affordance (`cursor-pointer` + hover highlight halo even before clicking) and hovering a jumper wire highlights both wire endpoints (`from` / `to` pin rings) with a clear endpoint readout pill in the breadboard status footer instead of only a native browser tooltip.

---

## 3. Prioritized Refinement Plan

1. **Redesign [BreadboardWorkflowBar.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/workbench/BreadboardWorkflowBar.tsx) & [App.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/App.tsx):**
   - Split 2-instrument mode `BreadboardWorkflowBar` into a clean, un-cramped 2-tier layout (clear full-line Mission Guide above + compact Wire Palette & Action bar below, never truncating instructions to `..l` or overlapping at `1280×800`).
   - Re-architect 3-instrument mode (`Exp 5, 6, 7`) Row 2 into `lg:col-span-8` Direct Breadboard + `lg:col-span-4` Integrated Control Column (Mission Guide + Wire Palette + SPDT/Load Controls) so jumper wires NEVER cover buttons and `WorkbenchDock` fits cleanly above the fold at `1440×900`!
2. **Add Live Cursor Scrubbing & Precision Telemetry to [OscilloscopePanel.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/instruments/OscilloscopePanel.tsx):**
   - Hovering over the phosphor CRT graticule (in `Y-T` mode) draws a precision dashed crosshair + sample markers and displays instantaneous `t`, `CH1`, and `CH2` values right in the telemetry bar.
3. **Add Interactive Wire & Component Discovery ([WireOverlay.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/workbench/WireOverlay.tsx), [BreadboardSVG.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/workbench/BreadboardSVG.tsx), [ComponentGraphic.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/workbench/ComponentGraphic.tsx)):**
   - Hovering a placed wire highlights its endpoint coordinates and displays a quick endpoint hint in the breadboard status footer; hovering a component gives a subtle focus ring indicating click-to-inspect in Metallurgy.
4. **Upgrade Ergonomic Hit Targets ([BreadboardWorkflowBar.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/workbench/BreadboardWorkflowBar.tsx), [PowerSupplyPanel.tsx](file:///C:/Users/ALL%20DIGITAL/physics2-lab-sim/src/components/instruments/PowerSupplyPanel.tsx)) & Compact Laptop Fit (`1280×800`).**
5. **Re-verify** all 9 experiments, interactions (DSO cursor, DMM dial, Catalog filter, Theory drawer, Lab Report modal, Fault warning state), Light & Dark themes, `1280×800` / `1440×900` / `390×844` viewports, `npm test`, and `npm run build`.
