export function SloganShowcase() {
  return (
    <section className="slogan-section" aria-labelledby="slogan-heading">
      <p className="eyebrow slogan-eyebrow">01 / Perspective</p>
      <h2 id="slogan-heading" className="slogan-grid">
        <span className="slogan-row slogan-row-1">
          <span className="slogan-word">APPLICATION IS</span>{" "}
          <span className="slogan-strip slogan-strip-dossier" aria-hidden="true">
            <svg
              viewBox="0 0 640 120"
              preserveAspectRatio="xMidYMid slice"
              focusable="false"
            >
              <defs>
                <linearGradient id="slogan-dossier-bg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#efe8dc" />
                  <stop offset="52%" stopColor="#e5dccd" />
                  <stop offset="100%" stopColor="#cbc2b4" />
                </linearGradient>
                <linearGradient id="slogan-dossier-shadow" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="rgba(68,52,36,0.22)" />
                  <stop offset="100%" stopColor="rgba(68,52,36,0.0)" />
                </linearGradient>
                <linearGradient id="slogan-dossier-top" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fffdf7" />
                  <stop offset="100%" stopColor="#eae1d0" />
                </linearGradient>
              </defs>
              <rect width="640" height="120" fill="url(#slogan-dossier-bg)" />
              <ellipse cx="332" cy="112" rx="190" ry="12" fill="rgba(52,38,24,0.24)" />
              {/* Lower manila folders */}
              <path d="M168 106 L468 100 L486 84 L182 88 Z" fill="#c79e61" />
              <path d="M158 98 L478 90 L466 76 L176 82 Z" fill="#d9b77a" />
              <path d="M170 92 L456 84 L468 72 L182 78 Z" fill="#b48a4f" />
              {/* Mid stacked specification sheets */}
              <path d="M180 86 L462 78 L452 62 L192 70 Z" fill="#f2ede2" />
              <path d="M174 79 L468 72 L456 58 L186 64 Z" fill="#e6dece" />
              <path d="M188 72 L448 66 L438 50 L200 56 Z" fill="#fffcf5" />
              <path d="M182 65 L458 58 L446 44 L196 50 Z" fill="#ebe3d5" />
              {/* Warm yellow index tabs peeking from stack */}
              <polygon points="212,62 246,61 242,48 210,50" fill="#f5d26b" />
              <polygon points="396,58 432,57 426,44 392,46" fill="#f0c44e" />
              {/* Top crisp blueprint dossier sheet */}
              <path d="M192 58 L442 52 L426 24 L208 28 Z" fill="url(#slogan-dossier-top)" stroke="#cbbca4" strokeWidth="1" />
              <path d="M204 49 L430 43 L418 16 L216 20 Z" fill="#fffef9" stroke="#d9ccb6" strokeWidth="0.9" />
              <path d="M214 34 L348 31 M218 41 L392 37" stroke="#9aa3b2" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
              <path d="M358 29 L404 28 L409 36 L362 37 Z" fill="none" stroke="#2c5096" strokeWidth="1.1" opacity="0.7" />
              <circle cx="372" cy="32.5" r="2" fill="#d9534f" opacity="0.75" />
              {/* Upper light sheet edge highlights */}
              <path d="M168 95 L474 87 M178 82 L462 74 M186 68 L452 61" stroke="#ffffff" strokeWidth="0.9" opacity="0.65" />
              <rect x="468" y="0" width="172" height="120" fill="url(#slogan-dossier-shadow)" />
            </svg>
          </span>
        </span><span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-2">
          <span className="slogan-strip-wrap" aria-hidden="true">
            <span className="slogan-strip slogan-strip-field">
              <svg
                viewBox="0 0 720 120"
                preserveAspectRatio="xMidYMid slice"
                focusable="false"
              >
                <defs>
                  <linearGradient id="slogan-field-bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#cf9c12" />
                    <stop offset="28%" stopColor="#e5b822" />
                    <stop offset="62%" stopColor="#f0ca3b" />
                    <stop offset="100%" stopColor="#9c6c07" />
                  </linearGradient>
                  <radialGradient id="slogan-field-sun" cx="0.52" cy="0.16" r="0.58">
                    <stop offset="0%" stopColor="#fff2a8" stopOpacity="0.88" />
                    <stop offset="55%" stopColor="#f4cb38" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#cf9c12" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="slogan-field-red" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e52d27" />
                    <stop offset="55%" stopColor="#c41918" />
                    <stop offset="100%" stopColor="#7a0c0e" />
                  </linearGradient>
                </defs>
                <rect width="720" height="120" fill="url(#slogan-field-bg)" />
                <rect width="720" height="120" fill="url(#slogan-field-sun)" />
                {/* Distant rolling golden meadow ridges */}
                <path d="M0 28 Q140 16 290 26 T580 20 T720 26 L720 120 L0 120 Z" fill="#c79510" opacity="0.58" />
                <path d="M0 44 Q190 30 390 42 T720 34 L720 120 L0 120 Z" fill="#b8840a" opacity="0.52" />
                <path d="M0 64 Q160 50 350 62 T720 52 L720 120 L0 120 Z" fill="#d9aa1d" opacity="0.62" />
                <path d="M0 84 Q230 70 460 84 T720 74 L720 120 L0 120 Z" fill="#aa7608" opacity="0.56" />
                {/* Crimson focal silhouette nestled inside the golden field */}
                <g transform="translate(362, 16)">
                  <path d="M4 98 C2 58 24 22 66 20 C110 18 134 52 132 98 Z" fill="url(#slogan-field-red)" stroke="#68090a" strokeWidth="1.5" />
                  <path d="M26 52 C32 32 52 26 70 26 C88 26 104 34 110 52 Z" fill="#172338" />
                  <path d="M30 49 C36 35 50 30 66 30 L66 49 Z" fill="#89b8e6" opacity="0.62" />
                  <path d="M72 30 C86 30 98 36 104 49 L72 49 Z" fill="#f7d97e" opacity="0.48" />
                  <path d="M18 58 Q68 48 118 58" fill="none" stroke="#ff7c70" strokeWidth="2.2" opacity="0.65" />
                  <line x1="68" y1="20" x2="68" y2="4" stroke="#f7f1d4" strokeWidth="2" />
                  <circle cx="68" cy="4" r="3" fill="#fff5b8" />
                </g>
                {/* Painterly wind-swept grain stalks */}
                <g stroke="#fff1a6" strokeWidth="1.4" strokeLinecap="round" opacity="0.55">
                  <path d="M18 118 L34 62 M44 120 L62 56 M76 118 L92 68 M108 120 L124 58 M142 118 L156 70" />
                  <path d="M174 120 L190 54 M206 118 L224 64 M242 120 L258 58 M274 118 L292 66 M306 120 L322 60 M338 118 L352 74" />
                  <path d="M506 120 L520 62 M538 118 L554 56 M570 120 L588 68 M604 118 L620 56 M638 120 L656 64 M672 118 L690 58 M702 120 L714 70" />
                </g>
                <g stroke="#8f5f06" strokeWidth="1.3" strokeLinecap="round" opacity="0.48">
                  <path d="M8 120 L22 76 M58 120 L74 72 M122 120 L138 78 M192 120 L208 72 M260 120 L274 74 M324 120 L338 80" />
                  <path d="M518 120 L530 78 M562 120 L578 72 M626 120 L642 74 M682 120 L696 76" />
                </g>
                {/* Foreground sunlit grass lip along the bottom edge */}
                <path d="M0 98 Q180 86 360 100 T720 92 L720 120 L0 120 Z" fill="#8f6006" opacity="0.62" />
                <g fill="#fff099" opacity="0.82">
                  <circle cx="28" cy="64" r="2.2" /><circle cx="52" cy="54" r="1.9" /><circle cx="84" cy="70" r="2.4" />
                  <circle cx="116" cy="58" r="2.0" /><circle cx="148" cy="68" r="2.6" /><circle cx="182" cy="52" r="2.1" />
                  <circle cx="216" cy="66" r="2.5" /><circle cx="248" cy="56" r="1.8" /><circle cx="282" cy="68" r="2.3" />
                  <circle cx="316" cy="60" r="2.2" /><circle cx="348" cy="78" r="2.7" /><circle cx="362" cy="96" r="2.4" />
                  <circle cx="496" cy="94" r="2.5" /><circle cx="524" cy="62" r="2.2" /><circle cx="556" cy="54" r="2.0" />
                  <circle cx="586" cy="70" r="2.6" /><circle cx="618" cy="56" r="2.1" /><circle cx="648" cy="66" r="2.4" />
                  <circle cx="680" cy="58" r="2.0" /><circle cx="708" cy="72" r="2.3" />
                </g>
                <g fill="#ffd94a" opacity="0.85">
                  <circle cx="38" cy="88" r="2.6" /><circle cx="96" cy="94" r="3.0" /><circle cx="158" cy="92" r="2.2" />
                  <circle cx="228" cy="96" r="2.8" /><circle cx="298" cy="90" r="2.4" /><circle cx="342" cy="102" r="2.2" />
                  <circle cx="512" cy="100" r="2.8" /><circle cx="574" cy="92" r="2.4" /><circle cx="636" cy="96" r="3.0" />
                  <circle cx="694" cy="90" r="2.4" />
                </g>
                <g fill="#f5c523" opacity="0.72">
                  <circle cx="18" cy="102" r="1.9" /><circle cx="70" cy="106" r="2.1" /><circle cx="132" cy="104" r="2.4" />
                  <circle cx="196" cy="108" r="2.0" /><circle cx="268" cy="104" r="2.3" /><circle cx="322" cy="110" r="1.8" />
                  <circle cx="542" cy="108" r="2.2" /><circle cx="604" cy="104" r="2.6" /><circle cx="668" cy="106" r="2.1" />
                </g>
              </svg>
            </span>
            <span className="slogan-strip-dot" />
          </span>{" "}
          <span className="slogan-word">A DECISION</span>
        </span><span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-3">
          <span className="slogan-word">ABOUT A BUSINESS</span>{" "}
          <span className="slogan-cutout" aria-hidden="true">
            <svg viewBox="0 0 220 124" focusable="false">
              <defs>
                <linearGradient id="slogan-cutout-cloud" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff7e2" />
                  <stop offset="56%" stopColor="#e8eef7" />
                  <stop offset="100%" stopColor="#5e83bd" />
                </linearGradient>
                <linearGradient id="slogan-cutout-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fff3c4" />
                  <stop offset="100%" stopColor="#d49e38" />
                </linearGradient>
              </defs>
              {/* Delicate astrolabe compass arc rising behind sunlit cumulus crest */}
              <circle cx="110" cy="72" r="42" fill="none" stroke="url(#slogan-cutout-ring)" strokeWidth="2.2" strokeDasharray="6 4" opacity="0.92" />
              <circle cx="110" cy="72" r="32" fill="none" stroke="#fff3c4" strokeWidth="1.2" opacity="0.72" />
              <polygon points="110,14 116,42 110,35 104,42" fill="#fff1c9" />
              <line x1="110" y1="14" x2="110" y2="58" stroke="#fff3c4" strokeWidth="1.3" opacity="0.85" />
              <line x1="60" y1="72" x2="160" y2="72" stroke="#d9e8ff" strokeWidth="1" opacity="0.45" />
              {/* Sculpted anime-contoured cumulus turret flush with baseline */}
              <path
                d="M20 124 C18 96 36 76 62 76 C66 56 86 44 108 44 C132 44 150 58 154 74 C178 72 198 90 198 124 Z"
                fill="url(#slogan-cutout-cloud)"
                stroke="#294c88"
                strokeWidth="1.8"
              />
              <path
                d="M52 124 C54 104 70 90 92 88 C100 76 118 72 134 78 C150 82 164 96 168 124 Z"
                fill="#446ca8"
                opacity="0.62"
              />
              <path
                d="M74 54 C90 45 118 45 134 56 C118 52 94 54 74 64 Z"
                fill="#fffaf0"
                opacity="0.96"
              />
              <path
                d="M36 86 C48 76 64 78 72 86 C58 84 46 88 36 94 Z"
                fill="#fff4d6"
                opacity="0.9"
              />
              <circle cx="110" cy="68" r="4.5" fill="#f7d84b" stroke="#0c2658" strokeWidth="1.5" />
            </svg>
          </span>
        </span><span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-4">
          <span className="slogan-strip slogan-strip-craft" aria-hidden="true">
            <svg
              viewBox="0 0 780 120"
              preserveAspectRatio="xMidYMid slice"
              focusable="false"
            >
              <defs>
                <linearGradient id="slogan-craft-bg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0f4c81" />
                  <stop offset="50%" stopColor="#2679bd" />
                  <stop offset="100%" stopColor="#58a6df" />
                </linearGradient>
                <linearGradient id="slogan-craft-metal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1e2c3a" />
                  <stop offset="48%" stopColor="#70899f" />
                  <stop offset="100%" stopColor="#233240" />
                </linearGradient>
                <linearGradient id="slogan-craft-stream" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fffdf5" />
                  <stop offset="60%" stopColor="#ffe8a3" />
                  <stop offset="100%" stopColor="#f5c058" />
                </linearGradient>
              </defs>
              <rect width="780" height="120" fill="url(#slogan-craft-bg)" />
              {/* Soft ocean horizon bokeh waves */}
              <path d="M0 32 Q195 22 390 36 T780 28 L780 120 L0 120 Z" fill="#1e6cae" opacity="0.58" />
              <path d="M0 64 Q240 50 480 68 T780 56 L780 120 L0 120 Z" fill="#4f9cd6" opacity="0.48" />
              <path d="M0 92 Q260 84 520 96 T780 88 L780 120 L0 120 Z" fill="#89c9f0" opacity="0.34" />
              <circle cx="104" cy="46" r="24" fill="#c7e6fb" opacity="0.16" />
              <circle cx="672" cy="42" r="32" fill="#d9f0ff" opacity="0.18" />
              {/* Precision brushed steel vessel and gooseneck spout */}
              <path d="M126 120 C122 68 142 20 184 0 L282 0 C268 40 278 86 286 120 Z" fill="url(#slogan-craft-metal)" />
              <path d="M272 52 C320 40 368 18 418 22 C432 23 444 26 454 32 L448 44 C432 37 416 35 398 37 C354 41 312 62 276 74 Z" fill="url(#slogan-craft-metal)" />
              <path d="M188 18 C206 18 220 34 226 120" fill="none" stroke="#b9d4ea" strokeWidth="2.5" opacity="0.45" />
              {/* Illuminated golden-white pour stream */}
              <path d="M448 40 C456 62 454 88 450 112" fill="none" stroke="url(#slogan-craft-stream)" strokeWidth="4.6" strokeLinecap="round" />
              <path d="M448 40 C456 62 454 88 450 112" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.92" />
              {/* Faceted prism receiver rim catching warm light */}
              <path d="M388 86 L516 86 L496 120 L408 120 Z" fill="#17385c" opacity="0.58" stroke="#dcecff" strokeWidth="1.8" />
              <path d="M394 92 Q452 108 510 92" fill="none" stroke="#ffe49e" strokeWidth="2.2" opacity="0.92" />
              <ellipse cx="452" cy="88" rx="64" ry="8" fill="rgba(255,244,209,0.28)" stroke="#f8faff" strokeWidth="1.2" opacity="0.82" />
            </svg>
          </span>{" "}
          <span className="slogan-word">PROBLEM</span>
        </span>
      </h2>
    </section>
  );
}
