/**
 * Which shapes of the body figure make up each Hevy muscle group.
 *
 * The figure's outlines come from the open-source `body-muscles` package
 * (Apache-2.0, © Ivan Vulović), which splits the body into ~90 regions. Hevy uses
 * 17 body groups, so each group is a set of those regions, matched by id prefix.
 * Regions that aren't a trainable group (head, hands, knees…) are drawn as figure.
 */
import { BACK_MUSCLES, FRONT_MUSCLES } from 'body-muscles'

export const HEVY_REGIONS: Record<string, readonly string[]> = {
  abdominals: ['abs-', 'obliques-', 'serratus-anterior-'],
  abductors: ['gluteus-medius-'],
  // The package's hip-flexor shapes sit in the groin, where the adductors attach:
  // Hevy has no hip flexor group, and they read as inner thigh on the figure.
  adductors: ['adductors-', 'hip-flexor-'],
  biceps: ['biceps-'],
  calves: ['calves-'],
  chest: ['chest-'],
  forearms: ['forearm-'],
  glutes: ['gluteus-maximus-'],
  hamstrings: ['hamstrings-'],
  lats: ['lats-'],
  lower_back: ['lower-back-'],
  neck: ['neck-', 'nape'],
  quadriceps: ['quads-'],
  shoulders: ['shoulder-', 'deltoid-rear-'],
  traps: ['traps-upper-'],
  triceps: ['triceps-'],
  upper_back: ['traps-mid-', 'traps-lower-'],
}

export type View = 'front' | 'back'

export interface Region {
  id: string
  path: string
  group: string | null // null: part of the figure, not a muscle group
}

function groupFor(regionId: string): string | null {
  for (const [group, prefixes] of Object.entries(HEVY_REGIONS)) {
    if (prefixes.some((prefix) => regionId.startsWith(prefix))) return group
  }
  return null
}

interface Shape {
  id: string
  path: string
}

/**
 * The package draws each shin as one shape in two parts. The inner part is the calf
 * as seen from the front, so it's split off as its own `calves-` shape; the outer part
 * (the shin muscle, which Hevy doesn't track) stays part of the figure.
 */
export function splitShin(shape: Shape): Shape[] {
  if (!shape.id.startsWith('tibialis-anterior-')) return [shape]
  const parts = shape.path.split(/(?<=z)\s+(?=m)/)
  const start = /^m\s*(-?[\d.]+),(-?[\d.]+)/
  const first = parts[0]?.match(start)
  const second = parts[1]?.match(start)
  if (parts.length !== 2 || !first || !second) return [shape]
  // The outer part's start is relative to the inner part's; make it absolute (a path's
  // opening "m" is read as absolute), keeping the rest of its relative moves as they are.
  const x = Number(first[1]) + Number(second[1])
  const y = Number(first[2]) + Number(second[2])
  const outer = `m ${x},${y}${parts[1]!.slice(second[0].length)}`
  const side = shape.id.slice('tibialis-anterior-'.length)
  return [
    { id: `calves-front-${side}`, path: parts[0]! },
    { id: shape.id, path: outer },
  ]
}

function toRegions(muscles: readonly Shape[]): Region[] {
  return muscles.flatMap(splitShin).map((m) => ({ id: m.id, path: m.path, group: groupFor(m.id) }))
}

export const REGIONS: Record<View, Region[]> = {
  front: toRegions(FRONT_MUSCLES),
  back: toRegions(BACK_MUSCLES),
}

// The package draws both views on one canvas, side by side.
export const VIEW_BOXES: Record<View, string> = {
  front: '0 0 35 93',
  back: '37 0 35 93',
}
