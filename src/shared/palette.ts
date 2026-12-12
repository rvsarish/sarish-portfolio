/**
 * Canvas colour source — the single authority for colours drawn on Canvas
 * 2D surfaces (PrincipleCompass, PointerGlow).
 *
 * Canvas cannot read CSS custom properties at module scope, so these
 * literals mirror `src/styles/tokens.css`. The token-parity test
 * (palette.test.ts) resolves each token from the real stylesheet and fails
 * on drift, which keeps this file honest without runtime cost.
 */
export const palette = {
  /** --accent */
  amber: '#f2b257',
  /** --accent-bright */
  amberBright: '#f7c67c',
  /** --text */
  cream: '#f2efe8',
  /** --trace */
  trace: '#5fc7db',
  /** --live */
  live: '#83dca7',
  /** --muted-dim */
  mutedDim: '#8d8578',
  /** --ink on the --bg surface, with canvas-safe alpha backing. */
  hubBacking: 'rgba(5, 8, 9, 0.72)',
  /** Pure white for the pointer dot; intentionally not a design token. */
  white: '#ffffff',
} as const;

/** Token names in tokens.css each palette entry mirrors (parity-tested). */
export const paletteTokens = {
  amber: '--accent',
  amberBright: '--accent-bright',
  cream: '--text',
  trace: '--trace',
  live: '--live',
  mutedDim: '--muted-dim',
} as const;
