/** Chromium's zoom-level base: one level step multiplies rendered size by this. */
export const UI_ZOOM_BASE = 1.2

export const UI_ZOOM_STEP = 0.5
export const UI_ZOOM_PERCENT_MIN = 90
export const UI_ZOOM_PERCENT_MAX = 120
export const UI_ZOOM_PERCENT_STEP = 5
export const UI_ZOOM_MIN = Math.log(UI_ZOOM_PERCENT_MIN / 100) / Math.log(UI_ZOOM_BASE)
export const UI_ZOOM_MAX = Math.log(UI_ZOOM_PERCENT_MAX / 100) / Math.log(UI_ZOOM_BASE)

export type UIZoomDirection = 'in' | 'out' | 'reset'

export function setUIZoomLevelIfChanged(
  target: { getZoomLevel(): number; setZoomLevel(level: number): void },
  level: number
): void {
  // Chromium can round-trip a level through its zoom factor with a small error.
  if (Math.abs(target.getZoomLevel() - level) > 1e-6) {
    target.setZoomLevel(level)
  }
}

export function clampUIZoomLevel(level: number): number {
  if (!Number.isFinite(level)) {
    return 0
  }
  return Math.max(UI_ZOOM_MIN, Math.min(UI_ZOOM_MAX, level))
}

export function zoomLevelFromPercent(percent: number): number {
  if (!Number.isFinite(percent)) {
    return 0
  }
  const clampedPercent = Math.max(UI_ZOOM_PERCENT_MIN, Math.min(UI_ZOOM_PERCENT_MAX, Math.round(percent)))
  if (clampedPercent === 100) {
    return 0
  }
  return Math.log(clampedPercent / 100) / Math.log(UI_ZOOM_BASE)
}

export function stepUIZoomLevel(current: number, direction: UIZoomDirection): number {
  if (direction === 'reset') {
    return 0
  }
  const currentPercent = zoomLevelToPercent(clampUIZoomLevel(current))
  const snappedPercent = Math.round(currentPercent / UI_ZOOM_PERCENT_STEP) * UI_ZOOM_PERCENT_STEP
  const nextPercent =
    direction === 'in'
      ? snappedPercent + UI_ZOOM_PERCENT_STEP
      : snappedPercent - UI_ZOOM_PERCENT_STEP
  return zoomLevelFromPercent(nextPercent)
}

/** CSS pixels × zoom factor = window DIP; convert for traffic lights, OS cursor positions and guest viewports. */
export function uiZoomFactorFromLevel(level: number): number {
  return UI_ZOOM_BASE ** level
}

export function zoomLevelToPercent(level: number): number {
  return Math.round(100 * uiZoomFactorFromLevel(level))
}
