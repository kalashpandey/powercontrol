import { useEffect, useRef, useState } from "react";

type Trace = { name: string; color: string; unit: string; max: number };
const seconds = 120;
const format = (n: number, unit: string) =>
  Number.isFinite(n) ? n.toFixed(1) + (unit === "%" ? "%" : " " + unit) : "—";

export default function Trends({
  rows,
  series,
}: {
  rows: number[][];
  series: Trace[];
}) {
  const container = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(760);
  const [hidden, hide] = useState<number[]>([]);
  const [age, focusAge] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver((entries) =>
      resize(Math.max(180, entries[0].contentRect.width)),
    );
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);
  const newest = rows.at(-1);
  const now = newest?.[0] ?? 0;
  const visible = rows.filter((row) => row[0] >= now - seconds - 1e-6);
  const left = 38,
    right = width - 17,
    top = 11,
    bottom = 171;
  const x = (time: number) => right + ((time - now) * (right - left)) / seconds;
  const y = (value: number, i: number) =>
    bottom - Math.min(1, Math.max(0, value / series[i].max)) * (bottom - top);
  const dashed = (i: number) => /set\s*point|\bSP\b/i.test(series[i].name);
  const ticks =
    width < 420 ? [120, 90, 60, 30, 0] : [120, 105, 90, 75, 60, 45, 30, 15, 0];
  const cursor =
    age == null
      ? null
      : visible.reduce<number[] | null>(
          (best, row) =>
            !best ||
            Math.abs(row[0] - now + age) < Math.abs(best[0] - now + age)
              ? row
              : best,
          null,
        );
  const cx = cursor && x(cursor[0]);
  return (
    <div
      ref={container}
      style={{
        position: "relative",
        minWidth: 0,
        color: "#263d54",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "4px 18px",
          marginBottom: 8,
        }}
      >
        {series.map(({ name, color, unit }, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={!hidden.includes(i)}
            title={"Toggle " + name}
            onClick={() =>
              hide((prev) =>
                prev.includes(i) ? prev.filter((k) => k !== i) : [...prev, i],
              )
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              border: 0,
              padding: "4px 0",
              height: "auto",
              minHeight: 0,
              background: "none",
              boxShadow: "none",
              color: "inherit",
              font: "inherit",
              fontSize: 12,
              cursor: "pointer",
              opacity: hidden.includes(i) ? 0.55 : 1,
              textDecoration: hidden.includes(i) ? "line-through" : "none",
            }}
          >
            <span
              style={{
                width: 19,
                borderTop: "3px " + (dashed(i) ? "dashed " : "solid ") + color,
              }}
            />
            {name} <strong>{format(newest?.[i + 1] ?? NaN, unit)}</strong>
          </button>
        ))}
      </div>
      <svg
        width="100%"
        height="201"
        viewBox={"0 0 " + width + " 201"}
        role="img"
        aria-label="Last 120 simulation seconds, percent of each instrument scale"
        style={{
          display: "block",
          width: "100%",
          height: 201,
          touchAction: "pan-y",
          cursor: "crosshair",
          fontSize: 11,
        }}
        onPointerLeave={() => focusAge(null)}
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const px = ((event.clientX - bounds.left) * width) / bounds.width;
          focusAge(
            px < left - 5 || px > right + 5
              ? null
              : Math.max(
                  0,
                  Math.min(seconds, ((right - px) * seconds) / (right - left)),
                ),
          );
        }}
      >
        {[0, 25, 50, 75, 100].map((v) => (
          <g
            key={v}
            transform={
              "translate(0 " + (bottom - ((bottom - top) * v) / 100) + ")"
            }
          >
            <line x1={left} x2={right} stroke="#dae4ed" />
            <text x={left - 8} y={4} fill="#546b83" textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t} transform={"translate(" + x(now - t) + " 0)"}>
            <line y1={top} y2={bottom} stroke="#e3eaf1" strokeDasharray="3 3" />
            <text y={192} textAnchor="middle" fill="#546b83">
              {t ? "−" + t + "s" : "Now"}
            </text>
          </g>
        ))}
        {series.map(({ color, name }, i) => {
          if (hidden.includes(i)) return null;
          let drawing = false;
          const d = visible
            .map((row) => {
              if (!Number.isFinite(row[i + 1])) {
                drawing = false;
                return "";
              }
              const point =
                (drawing ? "L" : "M") +
                x(row[0]).toFixed(2) +
                " " +
                y(row[i + 1], i).toFixed(2);
              drawing = true;
              return point;
            })
            .join("");
          return (
            <g key={name}>
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={2.15}
                strokeLinejoin="round"
                strokeDasharray={dashed(i) ? "7 5" : undefined}
              />
              {newest && Number.isFinite(newest[i + 1]) && (
                <circle
                  cx={right}
                  cy={y(newest[i + 1], i)}
                  r={3.4}
                  fill={color}
                  stroke="white"
                />
              )}
            </g>
          );
        })}
        {cursor && cx !== null && (
          <>
            <line
              x1={cx}
              x2={cx}
              y1={top}
              y2={bottom}
              stroke="#45617c"
              strokeDasharray="3 3"
            />
            {series.map(
              ({ name, color }, i) =>
                !hidden.includes(i) &&
                Number.isFinite(cursor[i + 1]) && (
                  <circle
                    key={name}
                    cx={cx}
                    cy={y(cursor[i + 1], i)}
                    r={4}
                    fill={color}
                    stroke="white"
                    strokeWidth="1.5"
                  />
                ),
            )}
          </>
        )}
      </svg>
      {cursor && cx !== null && (
        <div
          style={{
            position: "absolute",
            bottom: 35,
            pointerEvents: "none",
            ...(cx > width / 2 ? { right: width - cx + 9 } : { left: cx + 9 }),
            color: "white",
            background: "#10263cef",
            padding: "9px 12px",
            borderRadius: 6,
            fontSize: 12,
            lineHeight: 1.65,
            maxWidth: "85%",
          }}
        >
          <strong>{(now - cursor[0]).toFixed(1)} s ago</strong>
          {series.map(
            ({ name, unit }, i) =>
              !hidden.includes(i) && (
                <div
                  key={name}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <span>{name}</span>
                  <b>{format(cursor[i + 1], unit)}</b>
                </div>
              ),
          )}
        </div>
      )}
    </div>
  );
}
