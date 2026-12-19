export const maxTimerMinutes = 120

export function parseTimerMinutes(input: string): number | undefined {
  const value = input.trim()
  if (!/^\d+$/.test(value)) return undefined

  const minutes = Number(value)
  return minutes >= 1 && minutes <= maxTimerMinutes ? minutes : undefined
}
