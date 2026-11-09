import { describe, expect, it } from 'vitest'
import { isValidFloorPlanAspectRatio } from './floorPlan'

describe('isValidFloorPlanAspectRatio', () => {
  it.each([
    [1920, 1080],
    [1280, 720],
    [1918, 1080],
  ])('accepts 16:9 dimensions %i × %i', (width, height) => {
    expect(isValidFloorPlanAspectRatio(width, height)).toBe(true)
  })

  it.each([
    [1920, 1200],
    [1080, 1920],
    [0, 1080],
    [1920, 0],
  ])('rejects non-16:9 or invalid dimensions %i × %i', (width, height) => {
    expect(isValidFloorPlanAspectRatio(width, height)).toBe(false)
  })
})
