export const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi);
export const onArc = (angle, r = 68) => ({
  x: Math.sin((angle * Math.PI) / 180) * r,
  y: -Math.cos((angle * Math.PI) / 180) * r,
});
