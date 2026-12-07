export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mod = (a, n) => ((a % n) + n) % n
export const ease = (dt, rate) => 1 - Math.exp(-dt * rate)
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
export const fmt = (n) => Math.round(n).toLocaleString('en-US')
