import { useEffect, useState, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Network,
  Database,
  Bell,
  ClipboardCheck,
  Play,
  Pause,
  RotateCcw,
  Activity,
  SlidersHorizontal,
  TriangleAlert,
  ChartSpline,
  FlaskConical,
  Download,
  Search,
  ShieldCheck,
  ArrowRight,
  CornerDownLeft,
  X,
  Square,
  Maximize2,
  Minimize2,
  Clock3,
} from "lucide-react";
import { Plant, testCases } from "./engine";
import { config as c } from "./profile";
import Process from "./Process";
import Trends from "./Trends";
import "./style.css";
const nav = [
  "Overview",
  "Control logic",
  "Point database",
  "Alarms & events",
  "First-pass tests",
];
const icons = [LayoutDashboard, Network, Database, Bell, ClipboardCheck];
const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function Panel({
  title,
  icon,
  extra,
  children,
  cls = "",
}: {
  title: string;
  icon: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  cls?: string;
}) {
  return (
    <section className={cls}>
      <header>
        {icon}
        <h2>{title}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}
function Numeric({
  n,
  min,
  max,
  step,
  set,
  label,
}: {
  n: number;
  min: number;
  max: number;
  step: number;
  set: (n: number) => void;
  label: string;
}) {
  const [draft, edit] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft ?? Number(n.toFixed(3))}
      onFocus={(e) => e.target.select()}
      onChange={(e) => edit(e.target.value)}
      onBlur={() => {
        if (draft?.trim()) set(Math.max(min, Math.min(max, Number(draft))));
        edit(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
function Slider({
  value,
  label,
  set,
  min = 0,
  max = 100,
  unit = "%",
}: {
  value: number;
  label: string;
  set: (x: number) => void;
  min?: number;
  max?: number;
  unit?: string;
}) {
  return (
    <div className="slider">
      <div className="line">
        <b>{label}</b>
        <span>
          <Numeric
            label={label}
            n={value}
            min={min}
            max={max}
            step={1}
            set={set}
          />{" "}
          {unit}
        </span>
      </div>
      <input
        type="range"
        aria-label={label + " slider"}
        value={value}
        min={min}
        max={max}
        style={{
          background:
            "linear-gradient(to right,var(--blue) " +
            (100 * (value - min)) / (max - min) +
            "%,#dfe6ef 0)",
        }}
        onChange={(e) => set(+e.target.value)}
      />
    </div>
  );
}
function Tests() {
  const [result, save] = useState<{
    date: string;
    rows: ReturnType<typeof testCases>;
  }>();
  function download() {
    if (!result) return;
    const body = [
      c.name + "  |  Engineering test report  •  v1.0",
      result.date,
      "Independent educational simulation • 100 ms virtual scans • factory settings",
      "Scope: isolated software checks only. No plant, hardware or commissioning validation.",
      result.rows.filter((r) => r.pass).length +
        " / " +
        result.rows.length +
        " passed",
      "",
      ...result.rows.map((r, i) =>
        [
          i + 1 + ". " + r.name + "   " + (r.pass ? "PASS" : "FAIL"),
          "Expected: " + r.expected,
          "Actual:   " + r.actual,
          "",
        ].join("\n"),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([body], { type: "text/plain;charset=utf-8" }),
    );
    a.download = c.name + "-test-report.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <Panel
      title="First-pass functional tests"
      icon={<ClipboardCheck />}
      extra={
        <button
          className="primary"
          onClick={() =>
            save({ date: new Date().toISOString(), rows: testCases() })
          }
        >
          <Play /> Run tests
        </button>
      }
    >
      <div className="pad line wrap">
        <div>
          <b>
            {result
              ? result.rows.filter((r) => r.pass).length +
                " / " +
                result.rows.length +
                " passed"
              : "Ready to test"}
          </b>
          <p>
            Each run uses isolated virtual controllers with default settings.
            Your live process is unaffected.
          </p>
          {result && <small>{result.date}</small>}
        </div>
        <button disabled={!result} onClick={download}>
          <Download /> Download report
        </button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Test case</th>
              <th>Expected</th>
              <th>Actual</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {result?.rows.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td>{r.expected}</td>
                <td>{r.actual}</td>
                <td>
                  <span className={"badge " + (r.pass ? "good" : "bad")}>
                    {r.pass ? "PASS" : "FAIL"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
function App() {
  const [p] = useState(() => new Plant()),
    [, draw] = useState(0),
    [tab, select] = useState(0),
    [speed, rate] = useState(1),
    [paused, pause] = useState(false),
    [wide, expand] = useState(false),
    [query, search] = useState(""),
    [tag, inspect] = useState(""),
    [block, pick] = useState(2);
  const history = useRef([c.sample(p)]);
  const update = () => draw((n) => n + 1);
  const run = (demo = "") => {
    p.reset();
    if (demo) p.scenario(demo);
    history.current = [c.sample(p)];
    pause(false);
    inspect("");
    update();
  };
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      for (let i = 0; i < speed; i++) {
        p.tick();
        if (Math.round(p.time * 10) % 5 === 0) {
          history.current.push(c.sample(p));
          if (history.current.length > 241) history.current.shift();
        }
      }
      update();
    }, 100);
    return () => clearInterval(timer);
  }, [speed, paused, p]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        inspect("");
        expand(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const goto = (n: number) => {
    select(n);
    expand(false);
    inspect("");
    window.scrollTo(0, 0);
  };
  const blocks = c.blocks(p),
    point = p.points.find((row) => row.tag === (c.tagMap[tag] || tag)),
    n = p.alarms.length;
  const ack = (
    <button
      disabled={!p.alarms.some((a) => !a.ack)}
      onClick={() => {
        p.acknowledge();
        update();
      }}
    >
      Acknowledge all
    </button>
  );
  const controller = (
    <Panel
      title="Loop control"
      icon={<SlidersHorizontal />}
      extra={<code>{c.loop}</code>}
    >
      <div className="controls">
        <div className="seg">
          {["Automatic", "Manual"].map((m, i) => (
            <button
              key={m}
              aria-pressed={p.auto === !i}
              onClick={() => {
                p.setAuto(!i);
                update();
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <Slider
          label="Load demand"
          min={40}
          max={200}
          value={p.loadSP}
          set={(x) => {
            p.loadSP = x;
            update();
          }}
          unit="MW"
        />
        <Slider
          label={c.sp}
          value={p.sp}
          min={c.min}
          max={c.max}
          set={(x) => {
            p.sp = x;
            update();
          }}
        />
        {p.auto ? (
          <div className="gains">
            {(["kp", "ki", "kd"] as const).map((key, i) => (
              <label key={key}>
                {["Kp", "Ki", "Kd"][i]}
                <Numeric
                  label={key}
                  n={p[key]}
                  min={0}
                  max={c.gains[i]}
                  step={c.step[i]}
                  set={(x) => {
                    p[key] = x;
                    update();
                  }}
                />
              </label>
            ))}
          </div>
        ) : (
          <Slider
            label={c.actuator}
            value={p.manual}
            set={(x) => {
              p.manual = x;
              update();
            }}
          />
        )}
        <div className="rule" />
        <div className="line">
          <b>
            {c.motor} <small>{c.tag}</small>
          </b>
          <span
            className={"badge " + (p.trip ? "bad" : p.running ? "good" : "")}
          >
            {p.trip ? "Tripped" : p.running ? "Running" : "Stopped"}
          </span>
        </div>
        <div className="pair">
          <button
            className="start"
            disabled={p.running || !!p.trip || !!p.blocked}
            onClick={() => {
              p.start();
              update();
            }}
          >
            <Play /> Start
          </button>
          <button
            className="stop"
            disabled={!p.running}
            onClick={() => {
              p.stop();
              update();
            }}
          >
            <Square /> Stop
          </button>
        </div>
        {p.trip ? (
          <div className="help">
            <p>{c.recovery}</p>
            {p.blocked && <p>Inhibit · {p.blocked}</p>}
            <button
              disabled={!!p.blocked}
              onClick={() => {
                p.resetTrip();
                update();
              }}
            >
              Reset trip
            </button>
          </div>
        ) : p.blocked ? (
          <div className="help">Start blocked · {p.blocked}</div>
        ) : (
          <div className="permit">
            <ShieldCheck /> Unit permissives satisfied
          </div>
        )}
      </div>
    </Panel>
  );
  const faults = (
    <Panel title="Simulation tools" icon={<FlaskConical />}>
      <div className="tools">
        <select
          aria-label="Run scenario"
          value=""
          onChange={(e) => run(e.target.value)}
        >
          <option value="" disabled>
            Load demo scenario…
          </option>
          {Object.entries(c.demos).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        <small>Scenarios restart the simulation.</small>
        {Object.entries(c.faults).map(([k, name]) => {
          const key = k as keyof typeof c.faults;
          return (
            <button
              key={k}
              role="switch"
              aria-checked={p[key]}
              onClick={() => {
                p.fault(key);
                update();
              }}
            >
              {name}
              <i />
            </button>
          );
        })}
      </div>
    </Panel>
  );
  return (
    <>
      <div className="top">
        <div className="frame line">
          <div className="brand">
            <span>
              <c.icon size={24} />
            </span>
            {c.name}
            <em>{c.plant}</em>
          </div>
          <div className="transport">
            <strong>
              <i className={paused ? "halt" : ""} />
              {paused ? "Paused" : "Simulating"}
            </strong>
            <time>{clock(p.time)}</time>
            <select
              aria-label="Simulation speed"
              value={speed}
              onChange={(e) => rate(+e.target.value)}
            >
              {[1, 2, 5, 10].map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
            </select>
            <button
              title={paused ? "Resume" : "Pause"}
              aria-label={paused ? "Resume" : "Pause"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button
              onClick={() => {
                run();
                rate(1);
                search("");
                pick(2);
              }}
            >
              <RotateCcw /> Reset
            </button>
          </div>
        </div>
      </div>
      <nav>
        <div className="frame">
          {nav.map((name, i) => {
            const Icon = icons[i];
            return (
              <button
                key={name}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => goto(i)}
              >
                <Icon />
                {name}
                {i === 3 && n > 0 ? <span className="count">{n}</span> : null}
              </button>
            );
          })}
        </div>
      </nav>
      <main className="frame">
        {tab !== 3 && (p.trip || n > 0) && (
          <div
            className={
              "notice " +
              (p.trip || p.alarms.some((a) => a.critical) ? "bad" : "warn")
            }
          >
            <TriangleAlert />
            <b>{p.trip ? "Trip latched · " + p.trip : p.alarms[0].message}</b>
            <button onClick={() => goto(3)}>
              View events <ArrowRight />
            </button>
          </div>
        )}
        {tab === 0 && (
          <div className={"layout " + (wide ? "wide" : "")}>
            <Panel
              cls="process"
              icon={<Activity />}
              title={c.title}
              extra={
                <>
                  <code>{c.id}</code>
                  <button
                    className="ghost"
                    title={wide ? "Restore view" : "Expand diagram"}
                    onClick={() => expand(!wide)}
                  >
                    {wide ? <Minimize2 /> : <Maximize2 />}
                  </button>
                </>
              }
            >
              <div className="diagram">
                <Process p={p} inspect={inspect} />
              </div>
              <div className="metrics">
                {c.metrics(p).map(([name, value, unit, id]) => (
                  <button key={name} onClick={() => inspect(id)}>
                    <span>{name}</span>
                    <b>
                      {value} <small>{unit}</small>
                    </b>
                  </button>
                ))}
              </div>
            </Panel>
            {controller}
            <Panel
              title="Process trends"
              icon={<ChartSpline />}
              extra={<small>Last 120 s</small>}
            >
              <div className="plot">
                <Trends rows={history.current.slice()} series={c.series} />
                <small>{c.trendNote}</small>
              </div>
            </Panel>
            {faults}
          </div>
        )}
        {tab === 1 && (
          <div className="layout">
            <div>
              <Panel
                title="Functional block diagram"
                icon={<Network />}
                extra={<code>{c.loop}</code>}
              >
                <div className="pad">
                  <p>
                    Select a block to inspect its role in the feedback loop.
                  </p>
                  <div className="blocks">
                    {blocks.map(([id, label, value], i) => (
                      <div key={id}>
                        <button
                          aria-pressed={block === i}
                          onClick={() => pick(i)}
                        >
                          <code>{id}</code>
                          <b>{label}</b>
                          <span>{value}</span>
                        </button>
                        {i < blocks.length - 1 && <ArrowRight />}
                      </div>
                    ))}
                  </div>
                  <div className="return">
                    <CornerDownLeft /> Feedback to transmitter · 100 ms scan
                  </div>
                  <article>
                    <h3>
                      {blocks[block][0]} · {blocks[block][1]}
                    </h3>
                    {blocks[block][3]}
                  </article>
                  <p>{c.notes}</p>
                </div>
              </Panel>
              <Panel title="Process & instrumentation" icon={<Activity />}>
                <div className="diagram">
                  <Process p={p} inspect={inspect} />
                </div>
              </Panel>
            </div>
            <div>
              {controller}
              {faults}
            </div>
          </div>
        )}
        {tab === 2 && (
          <Panel
            title="Point database"
            icon={<Database />}
            extra={<code>{p.points.length} points</code>}
          >
            <div className="pad filter">
              <Search />
              <input
                type="search"
                placeholder="Find a tag or description"
                aria-label="Filter points"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Tag",
                      "Description",
                      "Value",
                      "Unit",
                      "Range",
                      "Status",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.points
                    .filter((r) =>
                      (r.tag + " " + r.description)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((r) => (
                      <tr key={r.tag}>
                        <td>
                          <button
                            className="link"
                            onClick={() => inspect(r.tag)}
                          >
                            {r.tag}
                          </button>
                        </td>
                        <td>{r.description}</td>
                        <td>
                          <b>{r.value}</b>
                        </td>
                        <td>{r.unit}</td>
                        <td>{r.range}</td>
                        <td>
                          <span
                            className={
                              "badge " +
                              (r.status === "GOOD"
                                ? "good"
                                : r.status === "WARN"
                                  ? "warn"
                                  : "bad")
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
        {tab === 3 && (
          <div className="layout">
            <div>
              <Panel title={"Active alarms · " + n} icon={<Bell />} extra={ack}>
                {!n && <div className="pad">No active alarms</div>}
                {p.alarms.map((a) => (
                  <div className="line pad wrap" key={a.id}>
                    <span className={"badge " + (a.critical ? "bad" : "warn")}>
                      {a.id}
                    </span>
                    <b>{a.message}</b>
                    {a.ack ? "Acknowledged" : "Unacknowledged"}
                  </div>
                ))}
              </Panel>
              <Panel title="Event history" icon={<Clock3 />}>
                {p.events.map((e, i) => (
                  <div key={i} className="event">
                    <time>{clock(e.time)}</time>
                    {e.message}
                  </div>
                ))}
              </Panel>
            </div>
            <div>
              {faults}
              {controller}
            </div>
          </div>
        )}
        <div hidden={tab !== 4}>
          <Tests />
        </div>
        <footer>
          Independent educational simulation by Kalash Pandey · AI-assisted · No
          connection to Emerson Ovation or plant hardware · Unsuitable for
          safety or operational use
        </footer>
      </main>
      {tag && (
        <div className="overlay" onClick={() => inspect("")}>
          <section
            role="dialog"
            aria-label="Instrument details"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <h2>{tag}</h2>
              <button autoFocus aria-label="Close" onClick={() => inspect("")}>
                <X />
              </button>
            </header>
            <div className="pad">
              {point && (
                <>
                  <h3>{point.description}</h3>
                  <h2>
                    {point.value} {point.unit}
                  </h2>
                  <p>
                    {point.tag} · Range {point.range} · {point.status}
                  </p>
                </>
              )}
              <button
                onClick={() => {
                  search(point?.tag || "");
                  goto(2);
                }}
              >
                Open point database <ArrowRight />
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
