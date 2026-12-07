/** Cream paper with a faint isometric grid and circuit-like line traces in the corners. */
export function Background() {
  const w = 40 * Math.sqrt(3)
  return (
    <div className="fixed inset-0 -z-0 pointer-events-none" aria-hidden>
      <svg className="absolute inset-0 w-full h-full">
        <defs>
          <pattern id="iso" width={w} height={40} patternUnits="userSpaceOnUse">
            <path d={`M0 0L${w} 40M0 40L${w} 0M0 0V40`} stroke="#2B2522" strokeOpacity="0.055" strokeWidth="1" fill="none" />
          </pattern>
          <radialGradient id="vig" cx="45%" cy="45%" r="75%">
            <stop offset="60%" stopColor="#F6F0E3" stopOpacity="0" />
            <stop offset="100%" stopColor="#E6D9BD" stopOpacity="0.8" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#iso)" />
        <rect width="100%" height="100%" fill="url(#vig)" />
      </svg>
      <Traces className="absolute left-0 top-0" />
      <Traces className="absolute right-0 top-0 -scale-x-100" />
      <Traces className="absolute left-0 bottom-0 -scale-y-100" />
      <Traces className="absolute right-0 bottom-0 -scale-100" />
    </div>
  )
}

function Traces({ className }) {
  const stroke = { stroke: '#2B2522', strokeOpacity: 0.22, strokeWidth: 1.5, fill: 'none' }
  return (
    <svg width="260" height="200" viewBox="0 0 260 200" className={className}>
      <path d="M0 52 H70 L100 82 H170" {...stroke} />
      <path d="M0 64 H62 L92 94 H130 L150 114" {...stroke} />
      <path d="M38 0 V22 L58 42 H118 L138 22 H210" {...stroke} />
      <path d="M0 130 H24 L44 150 V200" {...stroke} />
      <path d="M90 0 V12 L104 26 H150" {...stroke} strokeDasharray="4 5" />
      {[
        [170, 82],
        [150, 114],
        [210, 22],
        [44, 200],
        [150, 26],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4} fill="#F6F0E3" stroke="#2B2522" strokeOpacity={0.35} strokeWidth={1.5} />
      ))}
      <rect x="116" y="76" width="10" height="10" rx="2" transform="rotate(45 121 81)" fill="#F28C28" fillOpacity="0.5" />
    </svg>
  )
}
