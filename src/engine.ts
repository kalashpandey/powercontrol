// Educational warm-start unit. Each call advances one deterministic 100 ms scan.
const dt = 0.1;
const clamp = (n: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, n));
type Fault = "sensorFault" | "pumpFault" | "coolingFault" | "disturbance";
const names = {
  sensorFault: "LT-201 signal failure",
  pumpFault: "P-201 feed pump failure",
  coolingFault: "Cooling loss",
  disturbance: "Excess firing",
};
type Alarm = { id: string; message: string; critical: boolean; ack: boolean };
export class Plant {
  level = 44;
  sp = 55;
  kp = 3;
  ki = 0.12;
  kd = 0.5;
  manual = 95.5;
  output = 95.5;
  auto = true;
  running = true;
  trip = "";
  time = 0;
  temp = 506;
  pressure = 112;
  load = 120;
  loadSP = 150;
  sensorFault = false;
  pumpFault = false;
  coolingFault = false;
  disturbance = false;
  alarms: Alarm[] = [];
  events = [{ time: 0, message: "Unit online · warm start in auto" }];
  private previous = this.level;
  private integral = 62.5;
  private previousSP = this.sp;
  private previousLoad = this.loadSP;

  get cooling() {
    return !this.coolingFault;
  }
  get pump() {
    return (
      !this.pumpFault && !this.sensorFault && (this.running || this.level < 30)
    );
  }
  get feed() {
    return this.pump ? this.output * 1.2 : 0;
  }
  get steam() {
    return this.running
      ? clamp(((this.loadSP / 2) * this.pressure) / 120, 0, 120)
      : 0;
  }
  get drain() {
    return !this.running && !this.sensorFault && this.level > 75 ? 40 : 0;
  }
  private get cause() {
    if (this.sensorFault) return names.sensorFault;
    if (this.pumpFault) return names.pumpFault;
    if (this.coolingFault) return names.coolingFault;
    if (this.temp >= 590) return "High steam temperature";
    if (this.pressure >= 155) return "High steam pressure";
    if (this.level <= 15) return "Low-low drum level";
    if (this.level >= 90) return "High-high drum level";
    return "";
  }
  get blocked() {
    return (
      this.cause ||
      (this.running
        ? ""
        : this.disturbance
          ? names.disturbance
          : this.temp >= 550
            ? "Wait for temperature < 550 °C"
            : this.pressure >= 140
              ? "Wait for pressure < 140 bar"
              : this.level <= 25 || this.level >= 80
                ? "Wait for drum recovery"
                : "")
    );
  }
  private log(message: string) {
    this.events.unshift({ time: this.time, message });
    this.events.length = Math.min(300, this.events.length);
  }
  private evaluate() {
    if (this.cause && !this.trip) {
      this.trip = this.cause;
      this.log("Trip latched · " + this.trip);
    }
    if (this.trip) this.running = false;
    // Simulated standby makeup overrides manual commands on a low drum.
    if (!this.running) this.output = this.pump ? 100 / 3 : 0;
    const active: Alarm[] = [];
    const check = (
      id: string,
      message: string,
      on: boolean,
      critical = true,
    ) => {
      if (!on) return;
      const old = this.alarms.find((a) => a.id === id);
      if (!old) this.log("Alarm · " + message);
      active.push(old ?? { id, message, critical, ack: false });
    };
    check("LT-201.BAD", names.sensorFault, this.sensorFault);
    check("P-201.FLT", names.pumpFault, this.pumpFault);
    check("CW-201.FLT", names.coolingFault, this.coolingFault);
    check("TAHH-201", "Steam temperature ≥ 590 °C", this.temp >= 590);
    check("PAHH-201", "Steam pressure ≥ 155 bar", this.pressure >= 155);
    check(
      "LALL-201",
      "Low-low drum level ≤ 15%",
      !this.sensorFault && this.level <= 15,
    );
    check(
      "LAHH-201",
      "High-high drum level ≥ 90%",
      !this.sensorFault && this.level >= 90,
    );
    check("TAH-201", "Steam temperature ≥ 560 °C", this.temp >= 560, false);
    check("PAH-201", "Steam pressure ≥ 145 bar", this.pressure >= 145, false);
    check(
      "LAL-201",
      "Low drum level ≤ 25%",
      !this.sensorFault && this.level <= 25,
      false,
    );
    check(
      "LAH-201",
      "High drum level ≥ 80%",
      !this.sensorFault && this.level >= 80,
      false,
    );
    for (const a of this.alarms)
      if (!active.some((b) => b.id === a.id))
        this.log("Cleared · " + a.message);
    this.alarms = active;
  }
  tick() {
    this.sp = clamp(this.sp, 30, 75);
    this.loadSP = clamp(this.loadSP, 40, 200);
    this.manual = clamp(this.manual);
    if (this.previousSP !== this.sp || this.previousLoad !== this.loadSP)
      this.log("Targets · " + this.sp + "% drum · " + this.loadSP + " MW");
    this.previousSP = this.sp;
    this.previousLoad = this.loadSP;
    this.evaluate();
    const error = this.sp - this.level;
    const pd = this.kp * error - (this.kd * (this.level - this.previous)) / dt;
    this.previous = this.level;
    if (this.running && this.auto) {
      const candidate = pd + this.integral + this.ki * error * dt;
      if (!((candidate > 100 && error > 0) || (candidate < 0 && error < 0)))
        this.integral += this.ki * error * dt;
      this.output = clamp(pd + this.integral);
    } else if (this.running) {
      this.output = this.manual;
      this.integral = this.output - pd;
    }
    const steam = this.steam;
    const extra = this.running && this.disturbance;
    // Reduced-order heat and pressure response; standby represents a warm isolated boiler.
    const temperatureTarget = this.running
      ? 500 + this.loadSP * 0.2 + (extra ? 130 : 0)
      : 400;
    const pressureTarget = this.running
      ? 120 + 0.3 * (this.loadSP / 2 - steam) + (extra ? 60 : 0)
      : 85;
    const powerTarget = this.running
      ? clamp((2 * steam * this.temp) / (500 + 0.2 * this.loadSP), 0, 220)
      : 0;
    // 5,000 kg effective drum inventory, 50 kg per percentage point.
    this.level = clamp(
      this.level + (dt * (this.feed - steam - this.drain)) / 50,
    );
    this.temp += (dt * (temperatureTarget - this.temp)) / 12;
    this.pressure += (dt * (pressureTarget - this.pressure)) / 8;
    this.load += (dt * (powerTarget - this.load)) / (this.running ? 4 : 1);
    if (!this.running && this.load < 0.01) this.load = 0;
    this.time = Math.round((this.time + dt) * 10) / 10;
    this.evaluate();
  }
  reset() {
    Object.assign(this, new Plant());
  }
  start() {
    this.evaluate();
    if (this.running) return;
    if (this.blocked || this.trip) {
      this.log("Start denied · " + (this.blocked || "reset trip first"));
      return;
    }
    this.running = true;
    this.previous = this.level;
    this.integral = this.loadSP / 2.4;
    this.output = this.auto
      ? clamp(this.integral + this.kp * (this.sp - this.level))
      : clamp(this.manual);
    this.log("Unit started");
  }
  stop() {
    this.running = false;
    this.evaluate();
    this.log("Unit stopped");
  }
  resetTrip() {
    this.evaluate();
    if (this.blocked) {
      this.log("Reset denied · " + this.blocked);
      return;
    }
    if (!this.trip) return;
    this.trip = "";
    this.log("Trip reset · start required");
  }
  setAuto(auto: boolean) {
    if (this.auto === auto) return;
    this.auto = auto;
    if (!auto) this.manual = this.output;
    else {
      this.previous = this.level;
      this.integral = this.output - this.kp * (this.sp - this.level);
    }
    this.log("LIC-201 · " + (auto ? "automatic" : "manual"));
  }
  acknowledge() {
    for (const alarm of this.alarms) {
      if (!alarm.ack) this.log("Acknowledged · " + alarm.id);
      alarm.ack = true;
    }
  }
  fault(key: Fault) {
    this[key] = !this[key];
    this.log(names[key] + (this[key] ? " injected" : " removed"));
    this.evaluate();
  }
  scenario(key: string) {
    if (key === "step") this.loadSP = 190;
    if (key === "heat") this.temp = 602;
    if (key === "pressure") this.pressure = 160;
    if (key === "low") this.level = this.previous = 12;
    if (key === "cooling") this.coolingFault = true;
    this.log("Scenario · " + key);
    this.evaluate();
  }
  get points() {
    const row = (
      tag: string,
      description: string,
      value: string | number,
      unit: string,
      range: string,
      status = "GOOD",
    ) => ({
      tag,
      description,
      value: typeof value === "number" ? Number(value.toFixed(2)) : value,
      unit,
      range,
      status,
    });
    const state = this.running ? "RUN" : "STOP";
    const status = this.trip ? "TRIP" : "GOOD";
    return [
      row(
        "LT-201",
        "Drum level",
        this.sensorFault ? "—" : this.level,
        "%",
        "0–100",
        this.sensorFault
          ? "BAD"
          : this.level <= 15 || this.level >= 90
            ? "CRITICAL"
            : this.level <= 25 || this.level >= 80
              ? "WARN"
              : "GOOD",
      ),
      row("LIC-201.SP", "Drum target", this.sp, "%", "30–75"),
      row("LIC-201.OUT", "Selected output", this.output, "%", "0–100"),
      row(
        "LIC-201.MODE",
        "Controller mode",
        this.auto ? "AUTO" : "MAN",
        "—",
        "AUTO / MAN",
      ),
      row("FV-201", "Feed valve", this.output, "%", "0–100"),
      row("FT-201", "Feedwater flow", this.feed, "kg/s", "0–120"),
      row("FT-202", "Steam flow", this.steam, "kg/s", "0–120"),
      row("FT-203", "Standby drain", this.drain, "kg/s", "0–40"),
      row(
        "TT-201",
        "Steam temperature",
        this.temp,
        "°C",
        "20–670",
        this.temp >= 590 ? "CRITICAL" : this.temp >= 560 ? "WARN" : "GOOD",
      ),
      row(
        "PT-201",
        "Steam pressure",
        this.pressure,
        "bar",
        "0–180",
        this.pressure >= 155
          ? "CRITICAL"
          : this.pressure >= 145
            ? "WARN"
            : "GOOD",
      ),
      row("GEN-201", "Electrical load", this.load, "MW", "0–220", status),
      row("GEN-201.SP", "Load target", this.loadSP, "MW", "40–200"),
      row("B-201", "Boiler firing", state, "—", "RUN / STOP", status),
      row("T-201", "Turbine admission", state, "—", "RUN / STOP", status),
      row(
        "C-201",
        "Condenser cooling",
        this.cooling ? "ON" : "OFF",
        "—",
        "ON / OFF",
        this.cooling ? "GOOD" : "BAD",
      ),
      row(
        "CW-201",
        "Cooling circuit",
        this.cooling ? "RUN" : "STOP",
        "—",
        "RUN / STOP",
        this.cooling ? "GOOD" : "BAD",
      ),
      row(
        "P-201",
        "Feedwater pump",
        this.pump ? "RUN" : "STOP",
        "—",
        "RUN / STOP",
        this.pumpFault ? "BAD" : "GOOD",
      ),
      row(
        "UNIT.TRIP",
        "Unit trip latch",
        this.trip ? "SET" : "CLEAR",
        "—",
        "SET / CLEAR",
        status,
      ),
    ];
  }
}

export function testCases() {
  const rows: {
    name: string;
    expected: string;
    actual: string;
    pass: boolean;
  }[] = [];
  const record = (
    name: string,
    expected: string,
    actual: string,
    pass: boolean,
  ) => rows.push({ name, expected, actual, pass });
  const p = new Plant();
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 10; i++) p.tick();
  };
  const alarm = (id: string) => p.alarms.some((a) => a.id === id);
  const summary = () => p.level.toFixed(2) + "% · " + p.load.toFixed(2) + " MW";
  p.ki = 0;
  const mass = (p.feed - p.steam) * dt;
  p.tick();
  const delta = (p.level - 44) * 50;
  record(
    "Drum balance",
    mass.toFixed(3) + " kg",
    delta.toFixed(3) + " kg",
    Math.abs(mass - delta) < 1e-8,
  );
  p.reset();
  run(150);
  record(
    "Normal auto · 150 s",
    "55 ± 1% · 150 ± 1 MW",
    summary(),
    p.running &&
      !p.alarms.length &&
      Math.abs(p.level - 55) < 1 &&
      Math.abs(p.load - 150) < 1,
  );
  p.scenario("step");
  run(150);
  record(
    "Load step · 150 s",
    "55 ± 1% · 190 ± 1 MW",
    summary(),
    Math.abs(p.load - 190) < 1 && Math.abs(p.level - 55) < 1,
  );
  p.reset();
  p.sp = 65;
  run(150);
  record(
    "Drum step · 150 s",
    "65 ± 1%",
    p.level.toFixed(2) + "%",
    Math.abs(p.level - 65) < 1,
  );
  p.reset();
  p.kp = 10;
  p.sp = 75;
  p.tick();
  const top = p.output;
  p.sp = 30;
  p.tick();
  record(
    "Valve limits",
    "100% then 0%",
    top + "% then " + p.output + "%",
    top === 100 && p.output === 0,
  );
  p.reset();
  p.setAuto(false);
  p.manual = 50;
  p.tick();
  record("Manual feed", "60 kg/s", p.feed + " kg/s", !p.auto && p.feed === 60);
  p.setAuto(true);
  p.tick();
  record(
    "Auto transfer",
    "50 ± 0.5%",
    p.output.toFixed(2) + "%",
    p.auto && Math.abs(p.output - 50) < 0.5,
  );
  p.fault("sensorFault");
  p.resetTrip();
  p.start();
  record(
    "Signal failure",
    "BAD · start blocked",
    p.points[0].status + " · " + p.trip,
    p.points[0].status === "BAD" && !!p.trip && !p.running,
  );
  p.acknowledge();
  record(
    "Acknowledgement",
    "ACK · trip retained",
    (p.alarms[0]?.ack ? "ACK" : "Active") + " · " + p.trip,
    !!p.alarms[0]?.ack && !!p.trip,
  );
  p.reset();
  p.fault("pumpFault");
  record(
    "Feed failure",
    "Trip · no feed",
    p.trip + " · " + p.feed + " kg/s",
    !!p.trip && !p.running && p.feed === 0,
  );
  for (const [key, id] of [
    ["heat", "TAHH-201"],
    ["pressure", "PAHH-201"],
    ["low", "LALL-201"],
    ["cooling", "CW-201.FLT"],
  ]) {
    p.reset();
    p.scenario(key);
    record(
      "Protection · " + key,
      id + " · trip",
      p.alarms.map((a) => a.id).join(", ") +
        " · " +
        (p.running ? "run" : "stop"),
      alarm(id) && !p.running && !!p.trip && p.steam === 0,
    );
  }
  p.reset();
  record(
    "Reset",
    "44% · 120 MW · run",
    summary() + " · " + (p.running ? "run" : "stop"),
    p.running &&
      !p.trip &&
      p.cooling &&
      p.level === 44 &&
      p.load === 120 &&
      !p.alarms.length &&
      p.time === 0,
  );
  return rows;
}
