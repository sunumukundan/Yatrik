/**
 * Chart configuration.
 *
 * The colours, marks and chrome follow one set of rules so that every chart in the
 * dashboard reads as the same system:
 *
 *  - Three categorical slots, in a fixed order. Blue is always freight, orange is
 *    always expenses, aqua is always profit. Colour follows the meaning, never the
 *    position in a sorted list — so filtering a chart never repaints it.
 *  - Bars are capped at 24px with a rounded data-end, and a 2px gap in the surface
 *    colour separates touching bars.
 *  - Gridlines are solid hairlines one step off the surface, never dashed.
 *  - Text wears ink tokens, never the series colour. Identity comes from the
 *    coloured mark beside the text.
 */

/** The three categorical slots, in their fixed order. */
export const SERIES = {
  freight: 'var(--chart-1)',
  expenses: 'var(--chart-2)',
  profit: 'var(--chart-3)',
} as const

/** The ink tokens a chart's text may use. */
export const INK = {
  primary: 'var(--chart-ink)',
  secondary: 'var(--chart-ink-secondary)',
  muted: 'var(--chart-ink-muted)',
} as const

export const CHART = {
  surface: 'var(--chart-surface)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
} as const

/**
 * Recharts axis props.
 *
 * `tick` carries the ink token rather than a series colour, and the grid is a
 * solid hairline — a dashed grid reads as "threshold" when it is only a grid.
 */
export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: INK.muted, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: CHART.axis },
} as const

export const gridProps = {
  stroke: CHART.grid,
  strokeDasharray: '0',
  vertical: false,
} as const

/** The gap between touching bars, in the surface colour. */
export const BAR_GAP = 2

/** Bars never fill their whole slot — the leftover is deliberate air. */
export const MAX_BAR_SIZE = 24

/** The radius of a bar's data-end. The baseline end stays square. */
export const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0]

/** A generic tooltip that matches the rest of the UI. */
export const tooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid var(--chart-grid)',
  borderRadius: '8px',
  boxShadow: '0 4px 12px rgba(11, 11, 11, 0.10)',
  fontSize: '13px',
  color: INK.primary,
} as const
