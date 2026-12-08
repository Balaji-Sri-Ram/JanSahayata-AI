import React from 'react';

/**
 * Exact Ashoka Lion Capital Sequential Loader
 * Uses the authoritative 220x266 reference emblem (/ashoka-emblem-ref.png)
 * sliced into 4 anatomical SVG clipPaths so each visible component animates individually:
 * 1. Cylindrical abacus base (Chakra, Horse, Bull & moldings)
 * 2. Left-facing lion swinging onto the left abacus rim
 * 3. Right-facing lion swinging onto the right abacus rim
 * 4. Front center lion descending and locking onto the front rim
 */
export default function AshokaEmblemLoader({ fadingOut = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading JanSahayata Portal"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-100 px-4 transition-opacity duration-300 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-[124px] sm:w-[148px] aspect-[220/266] flex items-center justify-center select-none">
        <svg
          viewBox="0 0 220 266"
          className="w-full h-full overflow-visible ashoka-emblem-stage"
          aria-hidden="true"
        >
          <defs>
            {/* 1. Cylindrical Abacus Base (y = 193..266) */}
            <clipPath id="ashoka-clip-cylinder">
              <rect x="0" y="193" width="220" height="73" />
            </clipPath>

            {/* 2. Left-Facing Lion (x = 0..76 along natural mane/leg seam, y = 0..194) */}
            <clipPath id="ashoka-clip-lion-left">
              <polygon points="0,0 77,0 76,55 75,95 74,135 76,170 76,194 0,194" />
            </clipPath>

            {/* 3. Right-Facing Lion (x = 144..220 along natural mane/leg seam, y = 0..194) */}
            <clipPath id="ashoka-clip-lion-right">
              <polygon points="143,0 220,0 220,194 144,194 144,170 145,135 145,95 144,55" />
            </clipPath>

            {/* 4. Center Front-Facing Lion (x = 74..146, y = 0..194) */}
            <clipPath id="ashoka-clip-lion-front">
              <polygon points="75,0 145,0 144,55 145,95 145,135 144,170 144,194 76,194 76,170 74,135 75,95 76,55" />
            </clipPath>
          </defs>

          {/* Stage 1: Cylindrical Base */}
          <g className="ashoka-cylinder" clipPath="url(#ashoka-clip-cylinder)">
            <image
              href="/ashoka-emblem-ref.png"
              x="0"
              y="0"
              width="220"
              height="266"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>

          {/* Stage 2: Left-Facing Lion */}
          <g className="ashoka-lion-left" clipPath="url(#ashoka-clip-lion-left)">
            <image
              href="/ashoka-emblem-ref.png"
              x="0"
              y="0"
              width="220"
              height="266"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>

          {/* Stage 3: Right-Facing Lion */}
          <g className="ashoka-lion-right" clipPath="url(#ashoka-clip-lion-right)">
            <image
              href="/ashoka-emblem-ref.png"
              x="0"
              y="0"
              width="220"
              height="266"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>

          {/* Stage 4: Center Front-Facing Lion */}
          <g className="ashoka-lion-front" clipPath="url(#ashoka-clip-lion-front)">
            <image
              href="/ashoka-emblem-ref.png"
              x="0"
              y="0"
              width="220"
              height="266"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        </svg>
      </div>

      {/* Interactive Staggered Wordmark */}
      <div className="mt-4 flex flex-col items-center select-none">
        <div
          className="flex items-center tracking-[0.06em] text-2xl sm:text-3xl font-extrabold text-[#112059]"
          aria-hidden="true"
        >
          {'JanSahayata'.split('').map((char, idx) => (
            <span
              key={idx}
              style={{ animationDelay: `${0.02 + idx * 0.08}s` }}
              className="ashoka-brand-letter cursor-default transition-all duration-150 hover:-translate-y-0.5 hover:text-[#e86100]"
            >
              {char}
            </span>
          ))}
        </div>
        <div className="ashoka-brand-rule mt-2 h-[2.5px] w-40 sm:w-48 rounded-full bg-[#182b73]/85" />
      </div>
    </div>
  );
}
