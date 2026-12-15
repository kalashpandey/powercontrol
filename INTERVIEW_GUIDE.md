# PowerControl interview guide

**Kalash Pandey • Independent, AI-assisted educational simulator**

Use the live model to explain one control loop, one equipment fault and one measured test result. Distinguish the simulation from field experience. This application has no industrial hardware connection or vendor control software.

## 30-second project explanation

> PowerControl is a browser-based simulation of a steam power unit. It lets me change a load request, inspect the controller response and trace changes in steam pressure, temperature, drum level and generator output. I can inject a fault and show how a trip overrides the normal controller. This independent, AI-assisted project also includes an instrument database and repeatable first-pass tests with a downloadable report.

## Trace the plant

| Component | Simple explanation | Engineering distinction |
|---|---|---|
| Boiler and drum | Heat converts feedwater into steam. The drum stores water and separates steam. | Drum level represents inventory. Pressure represents a different process condition. |
| Steam turbine | Steam expands, delivering shaft power to the generator. | Turbine exhaust still carries energy and needs a heat sink. |
| Generator | Converts mechanical power to electrical output. | The display reports active power in MW. Grid synchronization and reactive power require additional models. |
| Condenser | Rejects heat from turbine exhaust and converts it back into water. | The cooling water and steam condensate normally remain separate streams. |
| Cooling circuit | Carries rejected heat away from the condenser. | A cooling fault can limit operation even with a healthy feedwater pump. |
| Feedwater pump | Raises water pressure so it can return to the boiler. | The diagram combines several stages of a real condensate and feedwater train. |
| Instruments | Transmit process values and quality information. | A failed measurement is different from a process value of zero. |
| Virtual controller | Calculates demand and applies mode selection, permissives and trips. | The simulated protections share the same software as the process model. |
| Point database | Gives each signal a tag, engineering range, unit, value and status. | Trace one tag between the instrument drawing, controller and operator display. |
| Alarm and event display | Separates active conditions from a time-ordered log of changes. | An acknowledgement, a return to normal and a trip reset are different events. |
| Test runner | Replays defined conditions against a separate model. | Downloaded observations apply to those test inputs, independent of live operator settings. |

## The four automation terms

- **PLC — programmable logic controller.** A controller that reads signals and executes cyclic logic. Sequencing, permissives, interlocks and PID control are common applications. Here the run and trip logic illustrate the programming pattern.
- **DCS — distributed control system.** Integrated engineering and operation of multiple controllers, distributed I/O, operator stations and plant services. The shared tag definitions and loop displays illustrate selected DCS concepts using one browser process.
- **SCADA — supervisory control and data acquisition.** A supervisory layer for collecting values, presenting alarms, archiving trends and issuing commands. This simulator keeps only a short in-memory history.
- **HMI — human-machine interface.** The operator-facing controls and displays. An HMI can be part of a PLC, DCS or SCADA installation. Here the HMI is a React application with SVG equipment and trends.

## Explain the algorithm on a whiteboard

**Mass balance** • Each 0.1 s scan changes the level by `(feed − steam − drain) × 0.1 / 50` percentage points. The drum is represented by a 5,000 kg inventory. Feed is 1.2 kg/s per percentage point of valve opening when the pump runs. Steam demand is half the requested MW multiplied by pressure divided by 120 bar, limited to 120 kg/s. At nominal pressure and 150 MW demand the drum needs 75 kg/s. A 62.5% valve opening supplies that amount.

**Thermal and electrical dynamics** • At 150 MW demand with normal firing, temperature and pressure tend toward 530 °C and 120 bar. The power target is scaled from steam flow and temperature. Each step moves a fraction `0.1 / time constant` of the distance to a target. The time constants are 12 s for temperature, 8 s for pressure and 4 s for running generator load. These simple lags model timing without solving steam tables or an electrical network.

**PID calculation** • Subtract measured level from its target. Multiply that error by 3 and subtract 0.5 times the rate of change of measured level. Add the integral bias, updated by 0.12 times error times the 0.1 s scan. Skip an integral increment that would drive the proposed output farther outside 0–100%. On return to automatic, preload the bias to reproduce the manual opening at zero derivative. In the automated transfer case, the first automatic opening after 50% manual was 50.13%.

**Alarm sequence** • Starting from the warm initial state and injecting excess firing at time zero produced a temperature warning at 5.2 s, a pressure warning at 5.6 s and a pressure trip at 8.9 s in the model. The latch preserves the trip cause through cooldown. Clear the disturbance and all equipment faults. Reset requires temperature below 550 °C, pressure below 140 bar and drum level strictly between 25% and 80%. Start is a separate command.

**Virtual testing** • The panel exercises isolated state and scripted inputs. With integral gain disabled, the first scan has a 95.5% opening, 114.6 kg/s feed and 70 kg/s steam at 112 bar. The predicted change is (114.6 − 70) × 0.1 = 4.46 kg. The test checks this against the observed change in drum level converted to mass. The [execution record](docs/results.txt) covers 15 shared checks and five extra regression cases. See the [control narrative and model equations](README.md#control-narrative-and-equations) for the full relationships.

## Two-minute demonstration

| Elapsed | Show and explain |
|---|---|
| 0–15 s | Press **Reset**. Trace the steam path to the turbine, follow the shaft to the generator, then trace exhaust and condensate back to the boiler. |
| 15–35 s | Change **Load demand** to 180 MW and press Enter. Compare measured load, steam conditions and the drum trend. The percentage scale normalizes several engineering units. |
| 35–55 s | Select **Control logic**. Inspect LT-201, LIC-201 and FV-201. Change **Drum level setpoint** to 60%. The loop adjusts feedwater to change inventory. |
| 55–70 s | Choose **Manual** and enter 75% for the feedwater valve. Point to the commanded feed rate. Switch back to **Automatic**. |
| 70–90 s | Open **Alarms & events** and inject **Drum sensor failure**. Acknowledge the alarm. Check LT-201 quality in **Point database** and explain why the trend still shows modeled inventory. |
| 90–105 s | Return to **Alarms & events**, remove the fault, check the inhibit message, then select **Reset trip** and **Start** when permitted. Distinguish the trip reset from a full simulation reset. |
| 105–120 s | In **First-pass tests**, select **Run tests** and compare one expected and observed response. Use **Download report**. Explain that this evidence applies to the software model only. |

## Twenty project-specific interview questions

1. **What process is represented?** A simplified steam power cycle. Heat raises steam, the turbine produces shaft work, the generator delivers electrical power, and the condenser and pump complete the water return path.
2. **What is the principal closed loop?** LIC-201 compares drum level from LT-201 with the requested level and changes FV-201 to regulate feedwater. The electrical load request independently affects steam demand.
3. **Why are there two targets?** Load demand specifies the desired production in MW. Drum level specifies water inventory as a percentage. Raising one does not automatically mean the operator should raise the other.
4. **Why does feedwater have to match steam flow at a steady drum level?** In the running model those are the only flows crossing the inventory boundary. A persistent difference accumulates mass or depletes it. A real balance would also include blowdown and other losses.
5. **What direction should the valve move when level falls?** For a fixed setpoint, falling level increases positive error. With the pump healthy, increasing the feedwater opening tends to restore drum inventory.
6. **What does each PID term contribute?** Proportional action responds immediately to error. Integral action accumulates an offset to balance steam demand. Derivative action opposes rapid movement in the measurement.
7. **Why use the derivative of measured level?** A setpoint step can create a large artificial slope in the error. Using measured rate prevents that derivative kick. Actual sensor noise would still motivate derivative filtering.
8. **What is integral windup?** At a valve limit the controller may accumulate more demand than the actuator can deliver. The accumulated demand can delay recovery when the error reverses. Conditional integration limits this behavior.
9. **Why test a manual-to-automatic transfer?** A mismatch between internal controller state and the manually selected demand can cause an unintended step. Compare the last manual command to the first automatic output, then check subsequent convergence.
10. **How would you diagnose falling drum level?** Verify LT-201 quality first. Compare FT-201 with FT-202, check the command and pump status, inspect the selected mode and review the first fault in event history.
11. **Can manual mode defeat the trip logic?** Manual selects a feed demand. The independent run-permission checks still apply to the generating unit. Test this by injecting a fault while in manual and checking the trip latch.
12. **Why is a high steam temperature alarm different from a trip?** The model warns at 560 °C and trips at 590 °C. A warning draws attention to the condition. A trip actively stops unit operation and prevents an immediate restart.
13. **What is a permissive?** A condition required for a command to be accepted. For example, the drum transmitter must be healthy for unit startup. Loss of a required condition during a run can also initiate a trip.
14. **Why can the alarm disappear while the unit remains stopped?** The alarm tracks a present condition. A latch preserves the shutdown after the condition clears. Acknowledge, rectify, reset and restart are distinct actions.
15. **Why does the drum trend continue during transmitter failure?** The simulator can display its internal inventory for teaching. The actual LT-201 point is marked bad. A field operator would need valid independent evidence to infer actual inventory.
16. **Why model cooling failure?** The condenser depends on heat rejection. The simulator treats cooling availability as a permissive. A detailed condenser model would need pressure, cooling-water flow and heat-transfer data.
17. **How should the trend chart be read?** Each series is normalized. At the top of the scale the load is 220 MW, temperature 670 °C and pressure 180 bar. A load trace halfway up means 110 MW. Verify exact readings in the point list.
18. **What is the difference between the two engineering diagrams?** The process drawing locates instruments and equipment along the fluid and energy paths. The functional diagram follows feedback, comparison, calculation, interlocks and actuation.
19. **Why run separate virtual controllers for tests?** Controlled initial conditions make the same fault repeatable. The test runner can advance model time and compare results without changing the operator's current simulation.
20. **How does this relate to project engineering?** A reviewer can trace a control requirement from the narrative to the tagged graphic, virtual controller and observed test result. This is practice in documentation and first-pass testing, separate from actual vendor configuration or plant commissioning.

## Five difficult technical cross-questions

1. **If additional feedwater enters, can indicated drum level initially fall?** Yes. Cooler feedwater can collapse steam bubbles and reduce the apparent volume of the two-phase mixture. A pressure reduction can cause bubbles to expand and the level to swell as mass leaves. The simplified model omits shrink and swell, so its level response cannot establish a real drum's transient behavior.
2. **How would a three-element drum controller differ from a level-only loop?** A common arrangement uses measured steam flow as feedforward, drum-level feedback to trim the feedwater demand and measured feedwater flow in a fast inner loop. Consistent mass-flow compensation, reliable low-flow instrumentation and managed mode transitions matter. A mathematical relationship in a simulator does not establish that all three measurement loops exist.
3. **Can you infer thermal efficiency from pressure, temperature and MW?** No. A heat-rate calculation needs a defined boundary and heat input over the same time interval as electrical output. A steam-cycle balance additionally needs mass flows and state properties at relevant points. This model does not supply enough validated thermodynamic information.
4. **Can two trend lines crossing imply equal process values?** Only after checking their units and scales. Pressure and power are dimensionally different. Read the numeric tags and compare timing and direction of change. For a quantitative response test compare a measured variable and its own target in the same units.
5. **What safety evidence would be required beyond a successful trip simulation?** A documented hazard study and design basis, independence where required, validated sensor and final-element behavior, reviewed cause-and-effect logic and a verification record across the lifecycle. A software test can confirm one implementation branch while sharing a modeling error with its expected result.
