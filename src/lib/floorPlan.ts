export const FLOOR_PLAN_MAX_WIDTH = 1920
export const FLOOR_PLAN_MAX_HEIGHT = 1080
export const FLOOR_PLAN_COPYRIGHT_NOTICE =
  '© Events District. Confidential floor plan for the named recipient’s quote only. Do not copy, reproduce, distribute, or share externally without prior written permission.'

const FLOOR_PLAN_ASPECT_RATIO = 16 / 9
const FLOOR_PLAN_ASPECT_RATIO_TOLERANCE = 0.005

export function isValidFloorPlanAspectRatio(width: number, height: number): boolean {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0 &&
    Math.abs(width / height - FLOOR_PLAN_ASPECT_RATIO) <= FLOOR_PLAN_ASPECT_RATIO_TOLERANCE
  )
}
