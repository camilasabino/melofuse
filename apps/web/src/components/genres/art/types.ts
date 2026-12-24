export type Transform = Readonly<{
  deg?: number
  about?: readonly number[]
  move?: readonly number[]
  scale?: number
}>

// "d." marks a detail. Roles paint in order: fill (ink, off register), pale (paper), line, solid.
export type Stroke = readonly [role: string, path: string, moves?: readonly Transform[]]

export type Drawing = readonly Stroke[]
