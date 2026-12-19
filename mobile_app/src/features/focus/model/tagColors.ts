export const tagPalette = [
  { name: 'Mint', hex: '#91EDA7' },
  { name: 'Gold', hex: '#F1D994' },
  { name: 'Blue', hex: '#81BDF3' },
  { name: 'Lavender', hex: '#D6B3F3' },
  { name: 'Coral', hex: '#F5A996' },
  { name: 'Teal', hex: '#80D5CB' },
] as const

export type TagColor = (typeof tagPalette)[number]['hex']
export type TagColorSetting = { tag: string; color: TagColor }

export function defaultTagColor(index: number): TagColor {
  return tagPalette[index % tagPalette.length].hex
}

export function getTagColor(
  tag: string | undefined,
  tags: readonly string[],
  settings: readonly TagColorSetting[],
): string {
  if (tag === undefined) return '#84948A'

  const saved = settings.find((item) => item.tag === tag)
  if (saved) return saved.color
  const index = tags.indexOf(tag)
  return index < 0 ? '#84948A' : defaultTagColor(index)
}
