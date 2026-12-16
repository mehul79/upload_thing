export const MAX_MINUTES = 30 * 24 * 60

/** Returns the expiry in unix ms, null for "never", or undefined when the input is invalid. */
export function parseExpiry(minutes: string | undefined, now: number) {
  if (minutes === 'never') return null
  if (!minutes || !/^\d{1,5}$/.test(minutes)) return undefined
  const value = Number(minutes)
  return value >= 1 && value <= MAX_MINUTES ? now + value * 60_000 : undefined
}
