// Trang trí Tết Đinh Mùi 2027: cành đào, đèn lồng, chú dê và cánh hoa rơi. Chỉ để ngắm, không nhận thao tác.

// Vị trí cố định để hoa không nhảy chỗ mỗi lần trang vẽ lại; độ trễ âm để vừa mở đã có hoa rơi
const PETALS = Array.from({ length: 75 }, (_, i) => ({
  left: (i * 37 + 5) % 101,
  size: 12 + ((i * 7) % 10),
  duration: 12 + ((i * 5) % 8),
  delay: -((i * 13) % 19),
  drift: ((i % 2 ? 1 : -1) * (40 + ((i * 11) % 70))),
}))

const CSS = `
  @keyframes tet-fall {
    from { transform: translate3d(0, -5vh, 0) rotate(0deg); }
    to { transform: translate3d(var(--drift), 108vh, 0) rotate(420deg); }
  }
  @keyframes tet-sway {
    0%, 100% { transform: rotate(-4deg); }
    50% { transform: rotate(4deg); }
  }
  .login-submit { background: linear-gradient(180deg, #c22f37, #9c1f2a); border: 1px solid #e7b64a; color: #fff6d6; }
  .login-submit:hover { background: linear-gradient(180deg, #ad2730, #871a24); }
  .login-submit:focus-visible { --tw-ring-color: #c8942c; }
  .tet-petal { position: absolute; top: 0; animation: tet-fall linear infinite; }
  .tet-lantern { transform-origin: top center; animation: tet-sway 4s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .tet-petal { display: none; }
    .tet-lantern { animation: none; }
  }
`

function Blossom({ x, y, r = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-9" rx="7" ry="9" fill="#ff9ec0" transform={`rotate(${angle})`} />
      ))}
      <circle r="4" fill="#ffd45c" />
    </g>
  )
}

function Branch({ className }) {
  return (
    <svg viewBox="0 0 320 240" className={className}>
      <g fill="none" stroke="#5a2a1c" strokeLinecap="round">
        <path d="M-5 12 C60 30 90 60 130 75 S220 90 300 70" strokeWidth="9" />
        <path d="M95 60 C105 100 130 130 170 150" strokeWidth="6" />
        <path d="M165 84 C185 60 205 40 245 28" strokeWidth="5" />
        <path d="M40 24 C50 60 45 100 60 135" strokeWidth="5" />
      </g>
      <Blossom x={62} y={136} r={1.1} />
      <Blossom x={50} y={90} r={0.8} />
      <Blossom x={95} y={55} r={1.3} />
      <Blossom x={130} y={118} />
      <Blossom x={172} y={152} r={1.2} />
      <Blossom x={150} y={82} r={0.9} />
      <Blossom x={208} y={45} />
      <Blossom x={247} y={28} r={1.15} />
      <Blossom x={235} y={86} r={0.85} />
      <Blossom x={298} y={70} r={1.1} />
    </svg>
  )
}

// Chú dê Đinh Mùi: lông kem, má hồng, cổ đeo khăn đỏ và lục lạc vàng
function Goat({ className }) {
  return (
    <svg viewBox="0 0 120 130" className={className}>
      {/* sừng có vân */}
      <path d="M45 34 C34 26 20 10 30 5 C42 2 52 18 54 30 Z" fill="#e8b65a" stroke="#a9732c" strokeWidth="1.5" />
      <path d="M75 34 C86 26 100 10 90 5 C78 2 68 18 66 30 Z" fill="#e8b65a" stroke="#a9732c" strokeWidth="1.5" />
      <path d="M33 11 L42 9 M37 19 L47 16 M43 26 L51 23 M87 11 L78 9 M83 19 L73 16 M77 26 L69 23" stroke="#a9732c" strokeWidth="1.5" />
      {/* tai */}
      <ellipse cx="22" cy="55" rx="19" ry="9" fill="#fff3df" stroke="#b98a5e" strokeWidth="1.5" transform="rotate(18 22 55)" />
      <ellipse cx="98" cy="55" rx="19" ry="9" fill="#fff3df" stroke="#b98a5e" strokeWidth="1.5" transform="rotate(-18 98 55)" />
      <ellipse cx="21" cy="55" rx="11" ry="4.5" fill="#ffb9c6" transform="rotate(18 21 55)" />
      <ellipse cx="99" cy="55" rx="11" ry="4.5" fill="#ffb9c6" transform="rotate(-18 99 55)" />
      {/* thân */}
      <path d="M34 128 C32 100 44 86 60 86 C76 86 88 100 86 128 Z" fill="#fff8ec" stroke="#b98a5e" strokeWidth="1.5" />
      {/* đầu và chỏm lông */}
      <ellipse cx="60" cy="59" rx="34" ry="35" fill="#fff8ec" stroke="#b98a5e" strokeWidth="1.5" />
      <path d="M46 29 C47 20 56 21 58 26 C60 18 72 20 71 28 C78 28 78 37 71 38 C63 34 55 34 48 38 C41 36 40 29 46 29 Z" fill="#fff" stroke="#b98a5e" strokeWidth="1.5" />
      {/* mắt, má, mõm */}
      <ellipse cx="46" cy="58" rx="4.5" ry="5.5" fill="#3b2418" />
      <ellipse cx="74" cy="58" rx="4.5" ry="5.5" fill="#3b2418" />
      <circle cx="47.6" cy="55.8" r="1.6" fill="#fff" />
      <circle cx="75.6" cy="55.8" r="1.6" fill="#fff" />
      <ellipse cx="35" cy="69" rx="6.5" ry="4" fill="#ffa8b8" opacity="0.75" />
      <ellipse cx="85" cy="69" rx="6.5" ry="4" fill="#ffa8b8" opacity="0.75" />
      <ellipse cx="60" cy="76" rx="16" ry="12" fill="#ffe4cb" />
      <path d="M55 71 h0.1 M65 71 h0.1" stroke="#8a5a3b" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M52 78 Q56 83 60 78 Q64 83 68 78" fill="none" stroke="#8a5a3b" strokeWidth="1.8" strokeLinecap="round" />
      {/* khăn đỏ, lục lạc */}
      <path d="M36 91 C50 100 70 100 84 91 L82 101 C68 109 52 109 38 101 Z" fill="#d6333a" stroke="#f6c453" strokeWidth="1.5" />
      <circle cx="60" cy="110" r="7" fill="#ffd45c" stroke="#a9732c" strokeWidth="1.5" />
      <path d="M54 110 h12 M60 112 v5" stroke="#a9732c" strokeWidth="1.5" />
    </svg>
  )
}

// Mây cát tường viền vàng ở hai đầu banner
function Cloud({ className }) {
  return (
    <svg viewBox="0 0 90 40" className={className} fill="none" stroke="#c8942c" strokeWidth="2" strokeLinecap="round">
      <path d="M2 32 H30 C44 32 50 20 42 13 C34 6 22 13 26 21 C29 27 38 25 36 19" />
      <path d="M40 12 C44 0 66 0 68 14 C78 10 88 20 80 28 C76 32 68 32 62 32 H30" />
      <path d="M68 14 C60 14 56 22 62 25 C67 27 71 22 68 19" />
    </svg>
  )
}

function Lantern({ className }) {
  return (
    <svg viewBox="0 0 60 150" className={`tet-lantern ${className}`}>
      <line x1="30" y1="0" x2="30" y2="34" stroke="#f6c453" strokeWidth="2" />
      <rect x="18" y="32" width="24" height="7" rx="2" fill="#f6c453" />
      <ellipse cx="30" cy="66" rx="28" ry="28" fill="#e0241f" stroke="#f6c453" strokeWidth="2" />
      <ellipse cx="30" cy="66" rx="13" ry="28" fill="none" stroke="#f6c453" strokeWidth="1.5" />
      <rect x="18" y="93" width="24" height="7" rx="2" fill="#f6c453" />
      {[23, 30, 37].map((x) => (
        <line key={x} x1={x} y1="100" x2={x} y2="134" stroke="#f6c453" strokeWidth="2" />
      ))}
    </svg>
  )
}

export function TetGreeting() {
  return (
    <div className="mx-auto mt-12 mb-4 text-center sm:mt-0">
      <div className="relative overflow-hidden rounded-md border-2 border-[#c8942c] bg-gradient-to-b from-[#fffaf0] to-[#fdeabb] px-4 py-3 shadow-[0_10px_30px_rgba(70,10,20,0.3)] ring-2 ring-[#ffe39a]">
        <div className="pointer-events-none absolute inset-1.5 rounded-[3px] border border-[#c8942c]/70" aria-hidden="true" />
        <Cloud className="absolute top-2 left-2 w-16 opacity-50 sm:w-20" />
        <Cloud className="absolute right-2 bottom-2 w-16 -scale-x-100 opacity-50 sm:w-20" />
        <div className="relative flex flex-col items-center justify-center gap-1 sm:flex-row sm:gap-5">
          <Goat className="h-14 w-14 shrink-0 sm:h-[72px] sm:w-[72px]" />
          <div>
            <p className="font-serif text-[25px] leading-tight font-extrabold text-[#a82830] uppercase sm:text-[34px]">
              Chúc mừng năm mới <span className="whitespace-nowrap">2027</span>
            </p>
            <p className="mt-1 text-sm font-medium text-[#8a5a16]">Xuân Đinh Mùi · An khang thịnh vượng, vạn sự như ý</p>
          </div>
          <Goat className="hidden h-[72px] w-[72px] shrink-0 -scale-x-100 sm:block" />
        </div>
      </div>
    </div>
  )
}

export default function TetDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <style>{CSS}</style>
      <Branch className="absolute top-0 left-0 w-28 opacity-85 sm:w-56 lg:w-72" />
      <Branch className="absolute top-0 right-0 w-28 -scale-x-100 opacity-85 sm:w-56 lg:w-72" />
      <Lantern className="absolute top-0 left-[13%] hidden w-14 lg:block" />
      <Lantern className="absolute top-0 right-[13%] hidden w-14 lg:block" />
      <Branch className="absolute top-[42%] -left-10 hidden w-44 -rotate-12 opacity-70 lg:block" />
      <Branch className="absolute top-[52%] -right-10 hidden w-44 -scale-x-100 rotate-12 opacity-70 lg:block" />
      <Goat className="absolute bottom-3 left-8 hidden w-36 lg:block" />
      <Goat className="absolute right-8 bottom-3 hidden w-36 -scale-x-100 lg:block" />
      {PETALS.map((petal, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className="tet-petal"
          style={{
            left: `${petal.left}%`,
            width: petal.size,
            height: petal.size,
            animationDuration: `${petal.duration}s`,
            animationDelay: `${petal.delay}s`,
            '--drift': `${petal.drift}px`,
          }}
        >
          <path d="M10 1 C17 4 19 12 10 19 C1 12 3 4 10 1 Z" fill={i % 3 ? '#ffb3cd' : '#ff8fb5'} opacity="0.85" />
        </svg>
      ))}
    </div>
  )
}
