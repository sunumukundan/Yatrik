/**
 * Money.
 *
 * Every amount in the API is **paise in a BIGINT** — 1 rupee = 100 paise. The README
 * is emphatic that this is never a floating-point number, so nothing here does
 * arithmetic on the raw value; the only operation is a division for display, done
 * once at the last moment.
 *
 * Display follows the Indian convention: 12,50,000 rather than 1,250,000, because
 * the operator reads it as twelve and a half lakhs.
 */

/** Paise to a rupee string with two decimals: 5000000 -> "50,000.00". */
export function paiseToRupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '0.00'
  const negative = paise < 0
  const abs = Math.abs(paise)
  const rupees = Math.floor(abs / 100)
  const remainder = abs % 100
  const grouped = groupIndian(rupees)
  const sign = negative ? '-' : ''
  return `${sign}${grouped}.${String(remainder).padStart(2, '0')}`
}

/**
 * Formats paise as a currency string with the rupee sign.
 * ₹50,000.00
 */
export function formatMoney(paise: number | null | undefined, opts?: { sign?: boolean }): string {
  const body = paiseToRupees(paise)
  if (paise === null || paise === undefined) return '—'
  const sign = opts?.sign && paise > 0 ? '+' : ''
  return `${sign}₹${body}`
}

/**
 * Compact display for dashboard tiles: ₹50.0K, ₹1.2L, ₹3.4Cr.
 * The unit letter is the Indian one — L for lakh, Cr for crore.
 */
export function formatCompact(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '—'
  const negative = paise < 0
  const rupees = Math.abs(paise) / 100
  const sign = negative ? '-' : ''

  if (rupees >= 1_00_00_000) return `${sign}₹${trim(rupees / 1_00_00_000)}Cr`
  if (rupees >= 1_00_000) return `${sign}₹${trim(rupees / 1_00_000)}L`
  if (rupees >= 1_000) return `${sign}₹${trim(rupees / 1_000)}K`
  return `${sign}₹${rupees.toFixed(0)}`
}

/** Drops a trailing ".0" so 1.0L reads as "1L". */
function trim(n: number): string {
  const fixed = n.toFixed(n < 10 ? 2 : 1)
  return fixed.replace(/\.?0+$/, '')
}

/**
 * Groups digits the Indian way: the last three, then pairs.
 * 1250000 -> "12,50,000"
 */
export function groupIndian(n: number): string {
  const s = Math.floor(Math.abs(n)).toString()
  if (s.length <= 3) return s

  const last3 = s.slice(-3)
  const rest = s.slice(0, -3)
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return `${grouped},${last3}`
}

/**
 * Parses what the user typed in a money field into paise.
 *
 * The input is in rupees ("50,000" or "50000.50"), because that is what an operator
 * types. Returns null when the field is empty or unparseable, so the caller can
 * decide whether that is an error or a deliberate zero.
 *
 * The conversion happens through string manipulation, not float maths, so 0.1 + 0.2
 * problems cannot appear: "1234.56" -> 123456 paise exactly.
 */
export function rupeesToPaise(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null
  const cleaned = String(input).replace(/[₹,\s]/g, '').trim()
  if (!cleaned) return null
  if (!/^-?\d*\.?\d*$/.test(cleaned)) return null

  const negative = cleaned.startsWith('-')
  const unsigned = negative ? cleaned.slice(1) : cleaned
  const [whole, frac = ''] = unsigned.split('.')
  if (!whole && !frac) return null

  const paise = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2))
  if (!Number.isFinite(paise)) return null
  return negative ? -paise : paise
}

/**
 * Renders paise into an editable rupees string, for pre-filling a form.
 * 5000000 -> "50000"
 */
export function paiseToInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return ''
  const rupees = paise / 100
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2)
}

/**
 * A number of kilometres, with one decimal when the value has one.
 * Distances arrive as BigDecimal and can be 150.5.
 */
export function formatKm(km: number | null | undefined): string {
  if (km === null || km === undefined) return '—'
  return `${km} km`
}

/** Tonnage, which is a BigDecimal with a scale of 2 in the API. */
export function formatTons(t: number | null | undefined): string {
  if (t === null || t === undefined) return '—'
  return `${t} t`
}
