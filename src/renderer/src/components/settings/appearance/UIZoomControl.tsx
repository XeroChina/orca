import { useEffect, useState, useCallback } from 'react'
import { Button } from '../../ui/button'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { applyUIZoom } from '@/app-shell/chrome/ui-zoom'
import { subscribeTerminalZoom } from '@/app-shell/chrome/zoom-dispatch'
import {
  clampUIZoomLevel,
  stepUIZoomLevel,
  UI_ZOOM_PERCENT_MAX,
  UI_ZOOM_PERCENT_MIN,
  zoomLevelToPercent
} from '../../../../../shared/app-lifecycle/windows/ui-zoom-level'
import { useTranslate } from '@/i18n/use-translate'

export function UIZoomControl(): React.JSX.Element {
  const t = useTranslate()
  const [zoomLevel, setZoomLevel] = useState(() => clampUIZoomLevel(window.api.ui.getZoomLevel()))

  useEffect(() => {
    return subscribeTerminalZoom(() => {
      setZoomLevel(clampUIZoomLevel(window.api.ui.getZoomLevel()))
    })
  }, [])

  const applyZoom = useCallback((level: number) => {
    const clamped = clampUIZoomLevel(level)
    applyUIZoom(clamped)
    setZoomLevel(clamped)
    window.api.ui.set({ uiZoomLevel: clamped })
  }, [])

  const percent = zoomLevelToPercent(zoomLevel)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => applyZoom(stepUIZoomLevel(zoomLevel, 'out'))}
        disabled={percent <= UI_ZOOM_PERCENT_MIN}
        aria-label={t('settings.appearance.uiZoom.zoomOut', 'Zoom out')}
      >
        <Minus className="size-3" />
      </Button>
      <span className="w-14 text-center text-sm tabular-nums text-foreground">{percent}%</span>
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => applyZoom(stepUIZoomLevel(zoomLevel, 'in'))}
        disabled={percent >= UI_ZOOM_PERCENT_MAX}
        aria-label={t('settings.appearance.uiZoom.zoomIn', 'Zoom in')}
      >
        <Plus className="size-3" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => applyZoom(0)}
        disabled={percent === 100}
        className="ml-1 gap-1.5"
      >
        <RotateCcw className="size-3" />
        {t('auto.components.settings.UIZoomControl.c2c64b24d0', 'Reset')}
      </Button>
    </div>
  )
}
