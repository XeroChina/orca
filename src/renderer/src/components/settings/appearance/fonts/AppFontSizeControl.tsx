import type React from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { Button } from '../../../ui/button'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import { useTranslate } from '@/i18n/use-translate'

const DEFAULT_APP_FONT_SIZE = 16
const MIN_APP_FONT_SIZE = 12
const MAX_APP_FONT_SIZE = 24

type AppFontSizeControlProps = {
  value?: number
  updateSettings: (updates: Partial<GlobalSettings>) => void
}

export function AppFontSizeControl({
  value,
  updateSettings
}: AppFontSizeControlProps): React.JSX.Element {
  const t = useTranslate()
  const currentSize =
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(MIN_APP_FONT_SIZE, Math.min(MAX_APP_FONT_SIZE, Math.round(value)))
      : DEFAULT_APP_FONT_SIZE

  const applySize = (size: number): void => {
    const clamped = Math.max(MIN_APP_FONT_SIZE, Math.min(MAX_APP_FONT_SIZE, Math.round(size)))
    updateSettings({ appFontSize: clamped })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => applySize(currentSize - 1)}
        disabled={currentSize <= MIN_APP_FONT_SIZE}
        aria-label={t('settings.appearance.appFontSize.decrease', 'Decrease font size')}
      >
        <Minus className="size-3" />
      </Button>
      <span className="w-14 text-center text-sm tabular-nums text-foreground">{currentSize}px</span>
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => applySize(currentSize + 1)}
        disabled={currentSize >= MAX_APP_FONT_SIZE}
        aria-label={t('settings.appearance.appFontSize.increase', 'Increase font size')}
      >
        <Plus className="size-3" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => applySize(DEFAULT_APP_FONT_SIZE)}
        disabled={currentSize === DEFAULT_APP_FONT_SIZE}
        className="ml-1 gap-1.5"
      >
        <RotateCcw className="size-3" />
        {t('auto.components.settings.UIZoomControl.c2c64b24d0', 'Reset')}
      </Button>
    </div>
  )
}
