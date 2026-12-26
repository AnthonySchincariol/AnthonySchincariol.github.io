import type { ShowcaseId } from './homeData'

interface ProjectPreviewSvgProps {
  variant: ShowcaseId
  label: string
}

export function ProjectPreviewSvg({ variant, label }: ProjectPreviewSvgProps) {
  if (variant === 'topology') {
    return (
      <svg
        className="showcase-svg showcase-svg--topology"
        viewBox="0 0 560 340"
        fill="none"
        role="img"
        aria-label={label}
      >
        <defs>
          <pattern id="home-dot-grid-a" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="#2e2d39" />
          </pattern>
        </defs>
        <rect width="560" height="340" fill="#16161e" />
        <rect width="560" height="340" fill="url(#home-dot-grid-a)" />

        {/* Frame corner marks */}
        <g stroke="#4b4959" strokeWidth="1">
          <path d="M22 34V22h12M538 34V22h-12M22 306v12h12M538 306v12h-12" />
        </g>

        {/* Connector hairlines */}
        <g className="svg-trace" stroke="#767286" strokeWidth="1.35">
          <path d="M168 156H212" />
          <path d="M350 156H394" />
          <path d="M281 226V268H456V230" strokeDasharray="4 4" stroke="#ffa366" opacity="0.85" />
        </g>

        {/* Node 1: Locale routes */}
        <g>
          <rect
            x="40"
            y="96"
            width="128"
            height="120"
            rx="6"
            fill="#1e1e28"
            stroke="#504e5e"
            strokeWidth="1.25"
          />
          <line x1="40" y1="124" x2="168" y2="124" stroke="#373644" />
          <rect x="52" y="106" width="22" height="9" rx="2" fill="#302724" stroke="#ffa366" />
          <rect x="80" y="106" width="22" height="9" rx="2" fill="#252530" stroke="#535162" />
          <rect x="108" y="106" width="22" height="9" rx="2" fill="#252530" stroke="#535162" />
          <rect x="52" y="140" width="84" height="7" rx="2" fill="#494758" />
          <rect x="52" y="156" width="100" height="6" rx="2" fill="#333240" />
          <rect x="52" y="170" width="72" height="6" rx="2" fill="#333240" />
          <rect x="52" y="190" width="46" height="12" rx="2" fill="#2b2320" stroke="#9b6d50" />
        </g>

        {/* Node 2: Focal build layer */}
        <g className="svg-focal-node">
          <rect
            x="212"
            y="82"
            width="138"
            height="144"
            rx="7"
            fill="#221e25"
            stroke="#ffa366"
            strokeWidth="1.5"
          />
          <line x1="212" y1="112" x2="350" y2="112" stroke="#4a3c36" />
          <circle cx="228" cy="97" r="3" fill="#ffa366" />
          <circle cx="240" cy="97" r="3" fill="#6b677b" />
          <circle cx="252" cy="97" r="3" fill="#494757" />
          {/* Stylized pixel prompt inside center module */}
          <path d="M232 134l10 8-10 8" stroke="#ffa366" strokeWidth="2.3" strokeLinecap="square" />
          <line x1="248" y1="150" x2="266" y2="150" stroke="#faf5ed" strokeWidth="2.3" />
          <rect x="232" y="168" width="96" height="7" rx="2" fill="#4b495a" />
          <rect x="232" y="182" width="76" height="6" rx="2" fill="#363543" />
          <rect x="232" y="196" width="88" height="6" rx="2" fill="#363543" />
        </g>

        {/* Node 3: Edge & optional service probe */}
        <g>
          <rect
            x="394"
            y="96"
            width="126"
            height="120"
            rx="6"
            fill="#1e1e28"
            stroke="#504e5e"
            strokeWidth="1.25"
          />
          <line x1="394" y1="124" x2="520" y2="124" stroke="#373644" />
          <rect x="408" y="106" width="60" height="8" rx="2" fill="#484656" />
          <circle cx="504" cy="110" r="3.5" fill="#ffa366" />
          <rect x="408" y="140" width="98" height="16" rx="3" fill="#171720" stroke="#3c3b4a" />
          <rect x="408" y="164" width="98" height="16" rx="3" fill="#171720" stroke="#3c3b4a" />
          <rect x="408" y="188" width="68" height="14" rx="3" fill="#282328" stroke="#6d5d56" />
        </g>

        {/* Connection endpoints */}
        <circle cx="168" cy="156" r="3.2" fill="#ffa366" />
        <circle cx="212" cy="156" r="3.2" fill="#ffa366" />
        <circle cx="350" cy="156" r="3.2" fill="#ffa366" />
        <circle cx="394" cy="156" r="3.2" fill="#ffa366" />
        <circle cx="281" cy="226" r="3.2" fill="#ffa366" />
        <circle cx="456" cy="216" r="3.2" fill="#ffa366" />

        {/* Monospace schematic metadata */}
        <g fill="#9b97a6" fontFamily="ui-monospace, Menlo, monospace" fontSize="10">
          <text x="40" y="64">
            FIG. 01 // MULTI-PAGE SHELL
          </text>
          <text x="40" y="294">
            EN · FR · ES
          </text>
          <text x="410" y="294">
            TIER 01 → STATIC
          </text>
        </g>
      </svg>
    )
  }

  if (variant === 'workbench') {
    return (
      <svg
        className="showcase-svg showcase-svg--workbench"
        viewBox="0 0 540 360"
        fill="none"
        role="img"
        aria-label={label}
      >
        <rect width="540" height="360" fill="#16161e" />
        {/* Subtle horizontal ledger hairlines */}
        <g stroke="#272733" strokeWidth="1">
          <line x1="24" y1="72" x2="516" y2="72" />
          <line x1="24" y1="144" x2="516" y2="144" />
          <line x1="24" y1="216" x2="516" y2="216" />
          <line x1="24" y1="288" x2="516" y2="288" />
        </g>

        {/* Isometric stacked evaluation planes on left */}
        <g className="svg-focal-node">
          {/* Bottom plane */}
          <polygon
            points="160,210 264,250 160,290 56,250"
            fill="#1d1d27"
            stroke="#565466"
            strokeWidth="1.25"
          />
          {/* Middle plane (accented) */}
          <polygon
            points="160,152 264,192 160,232 56,192"
            fill="#2b211e"
            stroke="#ffa366"
            strokeWidth="1.5"
          />
          {/* Top plane */}
          <polygon
            points="160,94 264,134 160,174 56,134"
            fill="#22222e"
            stroke="#78748a"
            strokeWidth="1.25"
          />
          {/* Vertical projection guide */}
          <line
            x1="160"
            y1="82"
            x2="160"
            y2="302"
            stroke="#ffa366"
            strokeWidth="1.1"
            strokeDasharray="3 4"
            opacity="0.8"
          />
          <circle cx="160" cy="134" r="3.6" fill="#faf5ed" />
          <circle cx="160" cy="192" r="4.2" fill="#ffa366" />
          <circle cx="160" cy="250" r="3.6" fill="#98bb82" />
        </g>

        {/* Connecting flow lines to verification matrix */}
        <g className="svg-trace" stroke="#6f6b7f" strokeWidth="1.3">
          <path d="M264 134H324" />
          <path d="M264 192H324" stroke="#ffa366" />
          <path d="M264 250H324" />
        </g>

        {/* Right panel: Structured check matrix */}
        <g>
          <rect
            x="324"
            y="84"
            width="180"
            height="208"
            rx="7"
            fill="#1e1e28"
            stroke="#4e4c5c"
            strokeWidth="1.25"
          />
          <line x1="324" y1="116" x2="504" y2="116" stroke="#363544" />
          <rect x="342" y="96" width="76" height="8" rx="2" fill="#585569" />
          <circle cx="484" cy="100" r="3.2" fill="#ffa366" />

          {/* Check rows */}
          {[138, 184, 230].map((y, index) => (
            <g key={y}>
              <rect
                x="342"
                y={y - 10}
                width="144"
                height="34"
                rx="4"
                fill={index === 1 ? '#29211f' : '#171720'}
                stroke={index === 1 ? '#a36e4d' : '#393846'}
              />
              <rect
                x="354"
                y={y + 1}
                width="12"
                height="12"
                rx="2"
                fill="none"
                stroke={index === 1 ? '#ffa366' : '#807c92'}
                strokeWidth="1.35"
              />
              <path
                d={`M357 ${y + 7}l2.5 2.5 4.5-5`}
                stroke={index === 1 ? '#ffa366' : '#faf5ed'}
                strokeWidth="1.4"
              />
              <rect
                x="378"
                y={y + 2}
                width={index === 0 ? 74 : index === 1 ? 88 : 62}
                height="5"
                rx="2"
                fill="#625f73"
              />
              <rect
                x="378"
                y={y + 11}
                width={index === 0 ? 52 : index === 1 ? 66 : 44}
                height="4"
                rx="2"
                fill="#3f3e4d"
              />
            </g>
          ))}
        </g>

        <g fill="#9b97a6" fontFamily="ui-monospace, Menlo, monospace" fontSize="10">
          <text x="32" y="42">
            FIG. 02 // STRUCTURED EVALUATION FLOW
          </text>
          <text x="32" y="330">
            SCHEMA → TRANSFORM → ASSERT
          </text>
        </g>
      </svg>
    )
  }

  return (
    <svg
      className="showcase-svg showcase-svg--canvas"
      viewBox="0 0 920 290"
      fill="none"
      role="img"
      aria-label={label}
    >
      <defs>
        <radialGradient id="home-crt-glow" cx="56%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#ffa366" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#16161e" stopOpacity="0" />
        </radialGradient>
        <pattern id="home-pixel-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" stroke="#262632" strokeWidth="1" />
        </pattern>
      </defs>

      <rect width="920" height="290" fill="#16161e" />
      <rect x="296" y="34" width="590" height="222" fill="url(#home-pixel-grid)" />
      <rect x="296" y="34" width="590" height="222" fill="url(#home-crt-glow)" />

      {/* Left drafting inspector column */}
      <g>
        <rect
          x="34"
          y="34"
          width="236"
          height="222"
          rx="6"
          fill="#1c1c26"
          stroke="#434152"
          strokeWidth="1.25"
        />
        <line x1="34" y1="68" x2="270" y2="68" stroke="#333240" />
        <text
          x="50"
          y="55"
          fill="#9b97a6"
          fontFamily="ui-monospace, Menlo, monospace"
          fontSize="10"
        >
          FIG. 03 // PIXEL VIEWPORT
        </text>

        {/* Palette chips matching the site's actual theme */}
        <g>
          <rect x="50" y="88" width="28" height="28" rx="4" fill="#121216" stroke="#565465" />
          <rect x="86" y="88" width="28" height="28" rx="4" fill="#303036" stroke="#565465" />
          <rect x="122" y="88" width="28" height="28" rx="4" fill="#b9b6bf" />
          <rect x="158" y="88" width="28" height="28" rx="4" fill="#faf5ed" />
          <rect x="194" y="88" width="28" height="28" rx="4" fill="#ffa366" />
        </g>

        {/* Coordinate inspector rows */}
        <rect x="50" y="136" width="204" height="1" fill="#353442" />
        <rect x="50" y="152" width="128" height="7" rx="2" fill="#585569" />
        <rect x="50" y="168" width="176" height="6" rx="2" fill="#393846" />
        <rect x="50" y="182" width="148" height="6" rx="2" fill="#393846" />
        <rect x="50" y="206" width="96" height="28" rx="4" fill="#2a221f" stroke="#9e6d4f" />
        <rect x="156" y="206" width="98" height="28" rx="4" fill="#16161f" stroke="#42404f" />
      </g>

      {/* Right wide viewport frame */}
      <g className="svg-focal-node">
        <rect x="296" y="34" width="590" height="222" rx="6" stroke="#575466" strokeWidth="1.25" />

        {/* Top ruler ticks */}
        <g stroke="#504d5e" strokeWidth="1">
          {[344, 392, 440, 488, 536, 584, 632, 680, 728, 776, 824].map((x) => (
            <line key={x} x1={x} y1="34" x2={x} y2="42" />
          ))}
        </g>

        {/* Stepped pixel-art horizon / waveform */}
        <path
          className="svg-trace"
          d="M320 194H392V170H440V146H512V122H584V146H656V122H728V170H776V194H862"
          stroke="#ffa366"
          strokeWidth="2.1"
          shapeRendering="crispEdges"
        />
        <path
          d="M320 218H416V194H488V170H560V194H680V170H752V218H862"
          stroke="#6a9578"
          strokeWidth="1.6"
          opacity="0.9"
          shapeRendering="crispEdges"
        />

        {/* Crisp pixel blocks & sparkles echoing studio.svg */}
        <g shapeRendering="crispEdges">
          <rect x="512" y="102" width="12" height="12" fill="#ffa366" />
          <rect x="528" y="102" width="12" height="12" fill="#ffce98" />
          <rect x="656" y="102" width="12" height="12" fill="#faf5ed" />
          <rect x="364" y="84" width="6" height="6" fill="#ffa366" />
          <rect x="810" y="78" width="6" height="6" fill="#ffa366" />
          <rect x="786" y="102" width="4" height="4" fill="#b9b6bf" />
        </g>

        {/* Terminal corner marker */}
        <text
          x="320"
          y="74"
          fill="#faf5ed"
          fontFamily="ui-monospace, Menlo, monospace"
          fontSize="12"
        >
          &gt;_ GRID 24PX · CRISP EDGES
        </text>
      </g>
    </svg>
  )
}
