import { C } from '../theme'

const ink = { stroke: C.ink, strokeWidth: 2, strokeLinejoin: 'round' }

/** Tiny isometric illustrations for the lesson cards. */
export const THUMBS = {
  engine: (
    <svg viewBox="0 0 64 64">
      <path d="M14 46 32 56 50 46 32 36Z" fill={C.sandDark} {...ink} />
      <path d="M22 18v22l10 6 10-6V18" fill={C.steel} {...ink} />
      <ellipse cx="32" cy="18" rx="10" ry="5.5" fill={C.steelDark} {...ink} />
      <path d="M24 28v6l8 4.6 8-4.6v-6" fill={C.red} {...ink} />
      <ellipse cx="32" cy="28" rx="8" ry="4.4" fill="#F07A66" {...ink} />
      <path d="M32 9v7" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M36 6l-3 4 3 .5-3 4" fill="none" stroke={C.mustard} strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  clutch: (
    <svg viewBox="0 0 64 64">
      <path d="M10 46 30 56 54 44 34 34Z" fill={C.sandDark} {...ink} />
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={22 + i * 5} cy={30 - i * 2.5} rx="7" ry="14" fill={i % 2 ? C.steel : C.tan} {...ink} />
      ))}
      <ellipse cx="46" cy="20" rx="6" ry="12" fill={C.blue} {...ink} />
      <ellipse cx="46" cy="20" rx="2" ry="4" fill={C.paper} {...ink} />
    </svg>
  ),
  brakes: (
    <svg viewBox="0 0 64 64">
      <path d="M8 48 30 58 56 46 34 36Z" fill={C.asphalt} {...ink} />
      <ellipse cx="30" cy="30" rx="13" ry="22" fill={C.rubber} {...ink} />
      <ellipse cx="33" cy="30" rx="8.5" ry="15" fill={C.steel} {...ink} />
      <ellipse cx="34" cy="30" rx="3.5" ry="6" fill={C.mustard} {...ink} />
      <path d="M37 14l7-3 3 8-7 3Z" fill={C.red} {...ink} />
      <path d="M46 12c6-4 10 0 12 6" fill="none" stroke={C.blue} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  ),
}


const ink2 = { stroke: C.ink, strokeWidth: 2, strokeLinejoin: 'round' }
Object.assign(THUMBS, {
  fuel: (
    <svg viewBox="0 0 64 64">
      <path d="M8 46 32 58 56 46 32 34Z" fill={C.sandDark} {...ink2} />
      <path d="M16 18h22a6 6 0 0 1 6 6v6H16Z" fill={C.red} {...ink2} />
      <path d="M30 30v8" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
      <path d="M30 40 22 52h16Z" fill={C.mustard} opacity=".8" {...ink2} />
      <circle cx="48" cy="14" r="4" fill={C.mustard} {...ink2} />
    </svg>
  ),
  ignition: (
    <svg viewBox="0 0 64 64">
      <path d="M8 46 32 58 56 46 32 34Z" fill={C.sandDark} {...ink2} />
      <rect x="12" y="26" width="18" height="16" rx="3" fill={C.charcoal} {...ink2} />
      <path d="M16 26v-3M26 26v-3" stroke={C.ink} strokeWidth="3" />
      <rect x="36" y="12" width="12" height="20" rx="4" fill={C.purple} {...ink2} />
      <path d="M42 32v8l-4 4 6 1-4 6" fill="none" stroke={C.mustard} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  ),
  cooling: (
    <svg viewBox="0 0 64 64">
      <path d="M8 46 32 58 56 46 32 34Z" fill={C.sandDark} {...ink2} />
      <rect x="10" y="14" width="22" height="30" rx="3" fill={C.steelDark} {...ink2} />
      {[20, 26, 32, 38].map((y) => <path key={y} d={`M13 ${y}h16`} stroke={C.steel} strokeWidth="2" />)}
      <rect x="38" y="20" width="16" height="22" rx="4" fill={C.sky} {...ink2} />
      <path d="M46 36V26" stroke={C.red} strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),
  gearbox: (
    <svg viewBox="0 0 64 64">
      <path d="M8 48 32 58 56 48 32 38Z" fill={C.sandDark} {...ink2} />
      <circle cx="24" cy="26" r="13" fill={C.mustard} strokeDasharray="3 2" {...ink2} />
      <circle cx="24" cy="26" r="4" fill={C.paper} {...ink2} />
      <circle cx="44" cy="22" r="8" fill={C.teal} {...ink2} />
      <circle cx="44" cy="22" r="3" fill={C.paper} {...ink2} />
    </svg>
  ),
  chain: (
    <svg viewBox="0 0 64 64">
      <path d="M8 48 32 58 56 48 32 38Z" fill={C.sandDark} {...ink2} />
      <path d="M14 18 44 12a12 12 0 0 1 0 24L14 30a6 6 0 0 1 0-12Z" fill="none" stroke={C.steelDark} strokeWidth="4" strokeDasharray="3 2" />
      <circle cx="14" cy="24" r="5" fill={C.charcoal} {...ink2} />
      <circle cx="44" cy="24" r="10" fill={C.mustard} {...ink2} />
    </svg>
  ),
  suspension: (
    <svg viewBox="0 0 64 64">
      <path d="M8 48 32 58 56 48 32 38Z" fill={C.asphalt} {...ink2} />
      <rect x="18" y="8" width="28" height="10" rx="3" fill={C.blue} {...ink2} />
      <path d="M32 18l-6 3 12 3-12 3 12 3-12 3 6 3" fill="none" stroke={C.red} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="32" cy="42" r="8" fill={C.rubber} {...ink2} />
    </svg>
  ),
  steering: (
    <svg viewBox="0 0 64 64">
      <path d="M8 48 32 58 56 48 32 38Z" fill={C.sandDark} {...ink2} />
      <g transform="rotate(-18 32 46)">
        <rect x="27" y="22" width="10" height="24" rx="5" fill={C.rubber} {...ink2} />
        <rect x="24" y="16" width="16" height="12" rx="4" fill={C.red} {...ink2} />
        <circle cx="32" cy="12" r="5" fill={C.white} {...ink2} />
      </g>
      <path d="M44 20c6 2 8 8 6 14" fill="none" stroke={C.purple} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  ),
})
