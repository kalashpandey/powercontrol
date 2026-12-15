import type { Plant } from "./engine";
import type { ReactNode } from "react";

export default function Process({
  p,
  inspect,
}: {
  p: Plant;
  inspect: (tag: string) => void;
}) {
  const ink = "#1d364e",
    line = "#586f84",
    blue = "#0767ad",
    green = "#088259",
    red = "#bf3339",
    gold = "#b45608";
  const steel = "url(#pc-metal)",
    dark = "url(#pc-dark)";
  const tag = (name: string, children: ReactNode) => (
    <g
      className="pc-symbol"
      tabIndex={0}
      role="button"
      aria-label={"Inspect " + name}
      onClick={() => inspect(name)}
      onKeyDown={(e) => {
        if ([" ", "Enter"].includes(e.key)) {
          e.preventDefault();
          inspect(name);
        }
      }}
    >
      <title>{"Inspect " + name}</title>
      {children}
    </g>
  );
  const pipe = (d: string, active: boolean, color: string) => (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke={line} strokeWidth="11" />
      <path d={d} stroke={active ? color : "#b7c4cf"} strokeWidth="8" />
      <path
        d={d}
        stroke="white"
        opacity=".38"
        strokeWidth="2"
        transform="translate(0 -2)"
      />
      {active && (
        <path
          className="pc-flow"
          d={d}
          stroke="white"
          opacity=".83"
          strokeWidth="2"
          strokeDasharray="8 20"
        />
      )}
    </g>
  );
  const readout = (
    x: number,
    y: number,
    label: string,
    value: string,
    color = blue,
  ) => (
    <g transform={"translate(" + x + " " + y + ")"}>
      <rect
        x="-54"
        y="-20"
        width="108"
        height="51"
        rx="6"
        fill="white"
        stroke="#b4c7d8"
      />
      <text fontSize="13">{label}</text>
      <text y="22" fontWeight="700" fontSize="16" fill={color}>
        {value}
      </text>
    </g>
  );
  const label = (
    x: number,
    y: number,
    text: string,
    active: boolean,
    failed = false,
  ) => (
    <g transform={"translate(" + x + " " + y + ")"}>
      <circle
        cx="-6"
        cy="-5"
        r="5"
        fill={failed ? red : active ? green : "#8297a9"}
      />
      <text x="5" textAnchor="start">
        {text}
      </text>
    </g>
  );
  const steam = p.steam > 0;
  const levelColor =
    p.sensorFault || p.level <= 15 ? red : p.level <= 25 ? gold : blue;
  const warn = (n: number, hi: number, hh: number) =>
    n >= hh ? red : n >= hi ? gold : blue;
  return (
    <svg
      viewBox="0 0 850 335"
      width="100%"
      fontWeight="600"
      fontSize="14"
      textAnchor="middle"
      fill={ink}
      aria-label="Steam cycle with boiler, turbine, generator and feedwater return"
    >
      <defs>
        <style>{`
        .pc-symbol{cursor:pointer}
        .pc-symbol:hover,.pc-symbol:focus-visible{filter:drop-shadow(0 2px 3px #1376c56b)}
        @keyframes pc-flow{to{stroke-dashoffset:-28}}
        @media(prefers-reduced-motion:no-preference){.pc-flow{animation:pc-flow 1s linear infinite}}
      `}</style>
        <linearGradient id="pc-metal" x2="0" y2="1">
          <stop stopColor="#a2b4c3" />
          <stop offset=".28" stopColor="#f5fbff" />
          <stop offset=".7" stopColor="#cbd8e3" />
          <stop offset="1" stopColor="#899eaf" />
        </linearGradient>
        <linearGradient id="pc-dark">
          <stop stopColor="#768da0" />
          <stop offset=".33" stopColor="#dbe6ed" />
          <stop offset="1" stopColor="#7b95a9" />
        </linearGradient>
        <clipPath id="pc-drum">
          <rect x="50" y="88" width="112" height="40" rx="19" />
        </clipPath>
      </defs>
      {pipe("M158 108H366", steam, "#ffad46")}
      {pipe("M418 132V220", steam, "#ffc677")}
      {pipe("M418 261V274H106V226", p.feed > 0, "#40a9f1")}
      {pipe("M702 249H480", p.cooling, "#3db0f5")}
      {pipe("M480 221H709", p.cooling, "#54bdc7")}
      <path d="M289 98L302 108L289 118Z" fill={steam ? gold : line} />
      <path d="M408 180L418 193L428 180Z" fill={steam ? gold : line} />
      <path d="M355 264L342 274L355 284Z" fill={p.feed > 0 ? blue : line} />
      <path
        d="M603 213L615 221L603 229Z M615 241L603 249L615 257Z"
        fill={p.cooling ? blue : line}
      />
      {p.drain > 0 &&
        tag(
          "FT-203",
          <>
            {pipe("M60 211H26V252", true, "#40a9f1")}
            <path d="M16 248L26 261L36 248Z" fill={blue} />
            <text x="43" y="281" fill={blue} fontSize="12">
              Drain
            </text>
          </>,
        )}
      {tag(
        "B-201",
        <>
          <rect
            x="57"
            y="107"
            width="98"
            height="129"
            rx="6"
            fill={dark}
            stroke={line}
            strokeWidth="2"
          />
          <rect
            x="66"
            y="124"
            width="80"
            height="100"
            rx="4"
            fill={p.running ? "#3f3e41" : "#445365"}
            stroke={ink}
          />
          <path
            d="M77 122V205M135 122V205M77 157H135M77 146H135"
            fill="none"
            stroke={p.running ? "#eda35a" : "#bac8d0"}
            strokeWidth="4"
          />
          <path d="M72 219H140M72 214H140" stroke="#b5c6d2" strokeWidth="3" />
          {p.running && (
            <>
              <path
                d="M106 211C82 211 84 190 90 181Q91 189 97 189Q93 175 107 161Q106 172 118 181Q123 186 121 195Q126 193 126 188C130 201 123 211 106 211Z"
                fill="#ff8521"
              />
              <path
                d="M106 211Q89 208 106 185Q107 190 113 195Q122 208 106 211Z"
                fill="#ffe575"
              />
            </>
          )}
          {label(51, 309, "B-201  Boiler", p.running, !!p.trip)}
        </>,
      )}
      {tag(
        "LT-201",
        <>
          <rect
            x="44"
            y="82"
            width="124"
            height="52"
            rx="25"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          <g clipPath="url(#pc-drum)">
            <rect x="50" y="88" width="112" height="40" fill="#e8f4fa" />
            <rect
              x="50"
              y={128 - 0.4 * p.level}
              width="112"
              height="40"
              fill="#59bbef"
            />
          </g>
          <text
            x="106"
            y="111"
            fontSize="15"
            fontWeight="700"
            fill={levelColor === blue ? ink : levelColor}
          >
            {p.sensorFault ? "BAD" : p.level.toFixed(1) + " %"}
          </text>
          <path
            d="M168 121H187V149H207"
            fill="none"
            stroke={line}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
          <text x="241" y="153" fill={levelColor}>
            LT-201
          </text>
          <text x="241" y="172" fill={line} fontWeight="500" fontSize="13">
            Drum level
          </text>
        </>,
      )}
      {tag(
        "TT-201",
        <>
          <path
            d="M70 62V84"
            stroke={line}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
          {readout(
            70,
            34,
            "TT-201",
            p.temp.toFixed(1) + " °C",
            warn(p.temp, 560, 590),
          )}
        </>,
      )}
      {tag(
        "PT-201",
        <>
          <path
            d="M190 62V108"
            stroke={line}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
          <circle cx="190" cy="108" r="4" fill="white" stroke={line} />
          {readout(
            190,
            34,
            "PT-201",
            p.pressure.toFixed(1) + " bar",
            warn(p.pressure, 145, 155),
          )}
        </>,
      )}
      {tag(
        "FT-202",
        <>
          <path
            d="M280 62V79H251V108"
            fill="none"
            stroke={line}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
          <circle
            cx="251"
            cy="108"
            r="8"
            fill="white"
            stroke={line}
            strokeWidth="1.5"
          />
          <path d="M248 103L256 108L248 113Z" fill={gold} />
          {readout(310, 34, "FT-202", p.steam.toFixed(1) + " kg/s", gold)}
        </>,
      )}
      {tag(
        "T-201",
        <>
          <rect
            x="434"
            y="100"
            width="135"
            height="16"
            fill={steel}
            stroke={line}
            strokeWidth="1.5"
          />
          <rect
            x="483"
            y="95"
            width="19"
            height="26"
            rx="3"
            fill={dark}
            stroke={line}
          />
          <path
            d="M332 85L449 59V157L332 131Z"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={338 + i * 20}
              y={84 - i * 4.5}
              width="7"
              height={48 + i * 9}
              fill={dark}
              stroke={line}
            />
          ))}
          <path d="M328 108H450" stroke={line} opacity=".7" strokeWidth="2" />
          {label(390, 34, "T-201  Turbine", p.running, !!p.trip)}
        </>,
      )}
      {tag(
        "GEN-201",
        <>
          <rect
            x="540"
            y="72"
            width="132"
            height="72"
            rx="15"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          <rect
            x="532"
            y="80"
            width="12"
            height="56"
            rx="4"
            fill={dark}
            stroke={line}
          />
          <rect
            x="663"
            y="80"
            width="12"
            height="56"
            rx="4"
            fill={dark}
            stroke={line}
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={"M554 " + (88 + i * 10) + "h96"}
              stroke={line}
              strokeWidth="2"
              opacity=".66"
            />
          ))}
          <circle
            cx="603"
            cy="108"
            r="25"
            fill="white"
            stroke={line}
            strokeWidth="2"
          />
          <path
            d="M588 108Q595 89 603 108T618 108"
            fill="none"
            stroke={p.running ? green : line}
            strokeWidth="3"
          />
          <path
            d="M675 108H720"
            stroke={line}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {readout(769, 100, "GEN-201", p.load.toFixed(1) + " MW")}
          {label(561, 34, "Generator", p.running, !!p.trip)}
        </>,
      )}
      {tag(
        "C-201",
        <>
          <rect
            x="356"
            y="205"
            width="124"
            height="59"
            rx="24"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          <path
            d="M480 221H386Q372 221 372 235T386 249H480"
            stroke={p.cooling ? "#178bba" : line}
            strokeWidth="5"
            fill="none"
          />
          <text x="418" y="240" fontSize="13">
            C-201
          </text>
          {label(380, 309, "Condenser", p.cooling, p.coolingFault)}
        </>,
      )}
      {tag(
        "CW-201",
        <>
          <path
            d="M705 184H779Q763 219 800 263H684Q721 219 705 184Z"
            fill={dark}
            stroke={line}
            strokeWidth="2"
          />
          <ellipse
            cx="742"
            cy="184"
            rx="37"
            ry="6"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          <ellipse cx="742" cy="184" rx="29" ry="3" fill={line} />
          <path d="M692 251H792M702 235H782" stroke={line} fill="none" />
          <rect
            x="683"
            y="263"
            width="118"
            height="9"
            rx="2"
            stroke={line}
            fill={p.cooling ? "#55b9ec" : "#a5b2ba"}
          />
          <text x="742" y="224" fontSize="13">
            CW-201
          </text>
          {label(689, 309, "Cooling tower", p.cooling, p.coolingFault)}
        </>,
      )}
      {tag(
        "P-201",
        <>
          <circle
            cx="285"
            cy="274"
            r="24"
            fill={steel}
            stroke={line}
            strokeWidth="2"
          />
          <circle
            cx="285"
            cy="274"
            r="18"
            fill={p.pump ? green : p.pumpFault ? red : line}
          />
          <path d="M292 263L274 274L292 285Z" fill="white" />
          <text x="285" y="318">
            P-201
          </text>
        </>,
      )}
      {tag(
        "FV-201",
        <>
          <path d="M193 274V248" stroke={ink} strokeWidth="3" />
          <path
            d="M176 250a17 14 0 0 1 34 0Z M176 262L210 286V262L176 286Z"
            fill={p.output > 0 ? green : "#9fb3c4"}
            stroke={ink}
            strokeWidth="1.5"
          />
          <text x="193" y="309" fontSize="13">
            FV-201
          </text>
          <text x="193" y="326" fill={blue}>
            {p.output.toFixed(1)} %
          </text>
        </>,
      )}
      {tag(
        "FT-201",
        <>
          <path
            d="M285 234V251"
            stroke={line}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
          {readout(285, 211, "FT-201", p.feed.toFixed(1) + " kg/s")}
        </>,
      )}
    </svg>
  );
}
