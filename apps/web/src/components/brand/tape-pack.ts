type TapePackSize = Readonly<{ empty: number; full: number }>

export function tapePackRadius(share: number, { empty, full }: TapePackSize): number {
  const wound = Math.min(1, Math.max(0, share))
  const area = empty ** 2 + wound * (full ** 2 - empty ** 2)
  return Math.round(Math.sqrt(area) * 10) / 10
}
