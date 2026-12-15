import type { Plant } from "./engine";
import { Zap } from "lucide-react";
export const config = {
  name: "PowerControl",
  icon: Zap,
  plant: "Thermal power",
  title: "Steam cycle",
  id: "UNIT 02",
  loop: "LIC-201",
  actuator: "Feedwater valve",
  motor: "Generating unit",
  tag: "02",
  sp: "Drum level setpoint",
  min: 30,
  max: 75,
  gains: [10, 1, 5],
  step: [0.1, 0.01, 0.1],
  faults: {
    sensorFault: "Drum sensor failure",
    pumpFault: "Feed pump failure",
    coolingFault: "Cooling failure",
    disturbance: "Excess firing",
  },
  demos: {
    step: "Load step to 190 MW",
    heat: "High temperature",
    pressure: "High pressure",
    low: "Low-low drum trip",
    cooling: "Loss of cooling",
  },
  series: [
    { name: "Drum", color: "#0975db", unit: "%", max: 100 },
    { name: "Level SP", color: "#8670cc", unit: "%", max: 100 },
    { name: "Feed valve", color: "#c46c0e", unit: "%", max: 100 },
    { name: "Load", color: "#078367", unit: " MW", max: 220 },
    { name: "Steam", color: "#c63b45", unit: " °C", max: 670 },
    { name: "Pressure", color: "#364e70", unit: " bar", max: 180 },
  ],
  sample: (p: Plant) => [
    p.time,
    p.level,
    p.sp,
    p.output,
    p.load,
    p.temp,
    p.pressure,
  ],
  metrics: (p: Plant) => [
    ["Generator load", p.load.toFixed(1), "MW", "GEN-201"],
    ["Steam temp.", p.temp.toFixed(1), "°C", "TT-201"],
    ["Steam pressure", p.pressure.toFixed(1), "bar", "PT-201"],
    ["Drum level", p.sensorFault ? "BAD" : p.level.toFixed(1), "%", "LT-201"],
  ],
  blocks: (p: Plant) => [
    [
      "LT-201",
      "Measure",
      p.sensorFault ? "BAD" : p.level.toFixed(1) + "%",
      "The transmitter estimates drum inventory. A bad signal removes the unit run permissive.",
    ],
    [
      "Σ",
      "Compare",
      p.sensorFault ? "—" : (p.sp - p.level).toFixed(2) + " pp",
      "Drum level target − measured level gives the error in percentage points. A positive error calls for more feedwater.",
    ],
    [
      "LIC-201",
      "PID",
      p.auto ? "AUTO" : "MAN",
      "The feedwater controller responds to level error, accumulates bias and opposes rapid changes in measured level. Manual mode selects the operator demand.",
    ],
    [
      "UNIT 02",
      "Protection",
      p.trip ? "TRIP" : p.running ? "RUN" : "STOP",
      "A high steam temperature, high pressure, very low water level or equipment fault can latch a trip. Removing the cause and acknowledging an alarm are separate from resetting and starting.",
    ],
    [
      "FV-201",
      "Feed",
      p.feed.toFixed(1) + " kg/s",
      "The feedwater valve regulates the mass entering the drum. A failed pump prevents flow.",
    ],
    [
      "B-201",
      "Net flow",
      (p.feed - p.steam - p.drain).toFixed(1) + " kg/s",
      "Drum inventory follows the net feedwater less steam flow and any standby drain. Changes in generator demand disturb the water balance.",
    ],
  ],
  notes:
    "Unit trips at 590 °C, 155 bar or drum level at ≤15% or ≥90%. Warnings begin at 560 °C, 145 bar or 25%.",
  recovery:
    "Clear faults. Allow cooldown and drum recovery, then reset the trip and start the unit.",
  trendNote:
    "100% scale = 220 MW, 670 °C or 180 bar. Drum trace shows model inventory even on sensor failure.",
  tagMap: {} as Record<string, string>,
};
