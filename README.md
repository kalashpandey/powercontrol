# PowerControl

[First-pass report](docs/report.txt) · [Interview guide](INTERVIEW_GUIDE.md)

**Thermal power plant DCS and process control simulator** • Kalash Pandey • Independent, AI-assisted educational project

Explore how an electrical load request affects steam demand and boiler drum inventory. Trace the feedback loop, switch modes, inject equipment faults and verify the model against repeatable first-pass checks.

This is a browser simulation of selected DCS functions. It has no connection to Emerson Ovation or industrial equipment. Its equations and operating thresholds are illustrative and unsuitable for plant operation or safety decisions.

![PowerControl operator view with steam cycle, controller and live trends](docs/overview.png)

## Process flow

```mermaid
flowchart LR
    B[B-201 boiler and drum] -->|Steam| S[FT-202] --> T[T-201 steam turbine]
    T -->|Shaft power| G[GEN-201 generator]
    T -->|Exhaust| C[C-201 condenser]
    CW[CW-201 cooling system] -->|Heat sink| C
    C -->|Condensate| P[P-201 feedwater pump] --> V[FV-201 feedwater valve] --> F[FT-201] --> B
    B -. level .-> L[LT-201] -. measurement .-> R[LIC-201]
    R -. demand .-> V
    B -. temperature .-> TT[TT-201]
    B -. pressure .-> PT[PT-201]
```

The drawing groups the condensate and feedwater train into one return path. Cooling water removes heat through the condenser. It stays separate from the boiler water. The generator takes shaft power from the turbine. Its MW reading is electrical power, distinct from steam mass flow.

## Operator walkthrough

1. On **Overview**, use **Reset** for a warm initial state. Inspect the drum level, requested load and measured MW. Click an instrument to see point details.
2. Change the load request in automatic mode. Watch the difference between feedwater and steam flow to explain drum-level movement. Enter a new level target to see the control loop respond.
3. Under **Control logic**, select a block to follow the signal path from transmitter through controller to the final element. Switch to **Manual** to change the feedwater demand directly. Return to **Automatic** to resume feedback control.
4. Use **Simulation tools** for a fault during the existing run. Loading a demonstration scenario instead restarts the model and clears prior history.
5. Open **Alarms & events**, inspect the first trip and **Acknowledge all**. Remove the fault, wait for permissives, then use **Reset trip** and **Start**. A full reset erases the sequence.
6. On **First-pass tests**, choose **Run tests**, inspect the expected and actual values and use **Download report** to save a dated text record.

See the [interview guide](INTERVIEW_GUIDE.md) for worked examples, technical questions and a two-minute demonstration.

## Software architecture

```mermaid
flowchart TD
    H[React operator interface] -->|Setpoints, modes and faults| V[Virtual controller]
    V --> D[PID, permissives and trip logic]
    D --> M[Drum, steam and power model]
    M -->|Feedback| V
    M --> P[Point database and event state]
    P --> R[SVG drawings, trends and tables]
    H --> A[First-pass runner]
    A --> B[Separate model instances]
    B --> E[Expected vs actual and text report]
    T[Vitest] --> A
    T --> X[Additional regression checks]
```

- [engine.ts](src/engine.ts) implements the TypeScript virtual plant and the shared first-pass cases.
- [main.tsx](src/main.tsx) implements operator controls, simulated timing, navigation, point search and report download.
- [profile.ts](src/profile.ts) defines the display ranges, signal descriptions and control blocks.
- [Process.tsx](src/Process.tsx) and [Trends.tsx](src/Trends.tsx) render the instrument drawing and trend history as SVG.

All state is in memory. The browser executes 100 ms model scans. Speed controls change how many steps run per timer event. Display history samples every 0.5 simulated seconds over the latest 120 seconds. Browser scheduling can delay wall-clock progress.

## Control narrative and equations

The initial unit runs in automatic mode at 120 MW, 112 bar, 506 °C and 44% drum level. The targets are 150 MW and 55% inventory. Load demand sets a steam requirement. LIC-201 manipulates the feed valve so the drum can recover from changes in steam withdrawal. Temperature and pressure follow simple dynamic relationships. Only the drum loop has a user-tunable PID.

### Running model

Let **D** be requested MW, **p** pressure in bar, **T** steam temperature in °C, **h** level in percent, **u** feed valve opening in percent and **x** be 1 during excess firing or 0 otherwise. The step **dt** is 0.1 s. All targets use the state before that step. The constants are illustrative coefficients with the implied units shown by the equations.

```text
Steam flow S   = clamp((D / 2) × p / 120, 0, 120)             kg/s
Feed flow F    = 1.2 × u with the pump available, else 0      kg/s
Drum level     = clamp(h + dt × (F − S − drain) / 50, 0, 100) %
T_target       = 500 + 0.2 × D + 130 × x                      °C
p_target       = 120 + 0.3 × (D / 2 − S) + 60 × x             bar
Power_target   = clamp(2 × S × T / (500 + 0.2 × D), 0, 220)   MW
y_next         = y + dt × (target − y) / time_constant
```

The effective drum capacity is 5,000 kg, or 50 kg per percentage point. Drain flow is zero while running. Temperature, pressure and load use time constants of 12 s, 8 s and 4 s respectively. The temperature ratio in the power expression is an empirical scaling on Celsius readings. It cannot be used as a thermodynamic efficiency.

At a steady 150 MW request with normal firing, pressure approaches 120 bar, temperature approaches 530 °C and steam withdrawal is 75 kg/s. The matching feedwater valve opening is 75 / 1.2 = 62.5%. At 190 MW the corresponding opening is about 79.17%. These values provide independent arithmetic checks.

### Drum controller

```text
error = drum target − h
PD = Kp × error − Kd × (h − h_previous) / dt
trial = PD + I + Ki × error × dt
If (trial > 100 and error > 0) or (trial < 0 and error < 0), retain I.
Otherwise update I by Ki × error × dt.
u = clamp(PD + I, 0, 100)
```

Defaults are Kp = 3, Ki = 0.12 per second and Kd = 0.5 seconds. The derivative uses measured level to avoid a target-step derivative spike. Conditional integration limits windup. Entering manual captures the current valve demand. Returning to automatic initializes the integral to the current command minus proportional action and resets measurement history. A unit start instead initializes the integral to D / 2.4, the approximate opening needed at nominal pressure.

### Trips, standby and recovery

| Condition | Warning | Latched trip | Requirement for reset and start |
|---|---|---|---|
| Steam temperature | ≥ 560 °C | ≥ 590 °C | Below 550 °C |
| Steam pressure | ≥ 145 bar | ≥ 155 bar | Below 140 bar |
| Low drum level | ≤ 25% | ≤ 15% | Above 25% |
| High drum level | ≥ 80% | ≥ 90% | Below 80% |
| Drum signal, feed pump or cooling loss | Direct fault indication | Immediate | All three healthy |
| Excess firing | Changes heat and pressure targets | On a resulting trip threshold | Remove the disturbance |

Protection overrides manual and automatic demands. A stop or trip cuts steam admission and firing. The warm standby targets are 400 °C, 85 bar and zero MW. Load decays with a 1 s time constant, reaching displayed zero below 0.01 MW. With valid level quality, a healthy standby pump adds 40 kg/s below 30% level, while a separate drain removes 40 kg/s above 75%. These recovery flows are teaching assumptions. All reset conditions must hold simultaneously. Reset clears the latch and leaves the unit stopped until a separate start.

**Troubleshooting** • Compare the initial trip message with the active alarms. The latch retains the first cause and the event list stores up to 300 changes. High-temperature and high-pressure scenarios force initial values of 602 °C and 160 bar. The low-drum scenario begins at 12%. Loss of cooling removes the cooling permissive. Load step sets 190 MW. To observe a developing upset, toggle excess firing during a run and follow the warning and trip sequence.

## Point database

The searchable point view shows live values, ranges, units, descriptions and status. With an invalid LT-201, the point is BAD and the model inventory remains visible on the trend for diagnosis. The chart normalizes each series to a percentage of its display span. Read the numeric tags for engineering values.

| Tag | Description | Range or states |
|---|---|---|
| LT-201 | Drum level | 0–100% |
| LIC-201.SP | Drum target | 30–75% |
| LIC-201.OUT | Selected output | 0–100% |
| LIC-201.MODE | Controller mode | AUTO / MAN |
| FV-201 | Feed valve opening | 0–100% |
| FT-201 | Feedwater | 0–120 kg/s |
| FT-202 | Steam | 0–120 kg/s |
| FT-203 | Standby drain | 0–40 kg/s |
| TT-201 | Steam temperature | 20–670 °C |
| PT-201 | Steam pressure | 0–180 bar |
| GEN-201 | Electrical output | 0–220 MW |
| GEN-201.SP | Load request | 40–200 MW |
| B-201 | Boiler firing | RUN / STOP |
| T-201 | Steam admission | RUN / STOP |
| C-201 | Condenser cooling | ON / OFF |
| CW-201 | Cooling circuit | RUN / STOP |
| P-201 | Feedwater pump | RUN / STOP |
| UNIT.TRIP | Latched trip | SET / CLEAR |

## First-pass verification

[Execution log](docs/results.txt) · [Downloaded report](docs/report.txt) · [Vitest suite](src/engine.test.ts) · [Shared test cases](src/engine.ts)

**Executed results** • Vitest 3.2.7 passed 20 of 20 cases. These include the 15 first-pass checks available in the browser and five additional regression cases. Values below are observations at defined sample times. They do not establish a settling time or field performance.

| Test group | Expected | Observed |
|---|---|---|
| Initial mass balance with Ki disabled | Gain 4.460 kg in 0.1 s | 4.460 kg |
| Automatic run for 150 s | 55% and 150 MW, each within one unit | 54.94%, 150.00 MW |
| Load step to 190 MW, another 150 s | Retain 55% level and reach 190 MW, each within one unit | 55.01%, 190.00 MW |
| Reset then target 65% for 150 s | Within one level percentage point | 64.89% |
| Valve limits, manual feed, automatic transfer | 100% then 0%, 60 kg/s at 50%, automatic command within 0.5 percentage point of 50% | 100% then 0%, 60 kg/s, 50.13% |
| LT-201 failure and acknowledgement | BAD quality, start blocked, latch retained | Signal fault remained latched after acknowledgement |
| Feed pump loss | Trip and zero feed | P-201 failure and 0 kg/s |
| Temperature, pressure, low drum and cooling | Corresponding alarm, trip and zero steam admission | TAHH-201, PAHH-201, LALL-201 and CW-201.FLT each stopped the unit in separate cases |
| Reset | Restore warm state, clear faults and time | Running at 44.00% and 120.00 MW |

Additional cases cover warnings before an excess-firing trip, restart inhibition, conditional standby makeup, overfill recovery and operator stop. In a separate trace with excess firing applied at simulation time zero, temperature warning began at 5.2 s, pressure warning at 5.6 s and the pressure trip at 8.9 s. Applying the switch later changes the starting state and may change these times.

![PowerControl verification panel with expected and actual results](docs/tests.png)

For a reproducible review, retain the revision, command output and exported test report together. Exercise the associated screen and alarm behavior after any control change. For a failure, record the initial conditions, input sequence, relevant tags and expected behavior, then rerun the affected case and regression suite after correction.

## Build and deploy

Use Node.js 22.12+ or 24 with npm. From the repository root run

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the local URL printed by Vite. Use `npm run dev` for development. The production build checks TypeScript and emits static files in `dist/`. For a Vercel deployment, import this repository, use the Vite preset, select the project root and set build command `npm run build` and output directory `dist`. Alternatively serve the contents of `dist/` at the root of a static HTTPS host. No database, authentication, backend or environment variables are required. After deployment, verify the process display, command response, alarm path and report download.

## Engineering relevance and limits

The Emerson Graduate Engineer Trainee responsibilities include understanding power processes, implementing graphics from drawings, configuring control logic from functional diagrams, maintaining points, testing on a virtual controller and following quality procedures. This project ties these activities to a simplified steam cycle with visible assumptions and repeatable checks.

The model excludes rigorous steam properties, detailed heat balances, shrink and swell, combustion sequences, grid and excitation dynamics, redundant field I/O and independent protection hardware. Its diagrams are simplified teaching aids. A future study could compare transients to measured data, implement three-element drum control with independently modeled flow instruments and conduct isolated hardware-in-the-loop testing against a reviewed cause-and-effect specification.


## Browser verification

The optional script in `docs/browser_check.py` exercises operator commands, a sensor trip, acknowledgement, recovery, the point inspector, test export and viewport checks. It writes fresh screenshots and a report into `docs/`. Use a spare copy of the project if you want to preserve the recorded evidence. Start the preview and run the following in a second terminal with Python 3 installed.

```sh
python -m pip install playwright
python -m playwright install chromium
python docs/browser_check.py http://localhost:4173/
```

The portfolio download also contains `offline.html`. Open it in a modern browser to run a snapshot of the compiled dashboard without installing dependencies. The TypeScript files are the editable sources. Rebuild after changes.
