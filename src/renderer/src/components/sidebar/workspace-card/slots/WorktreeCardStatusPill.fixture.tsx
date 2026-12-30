import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { setRendererUiLanguage } from '@/i18n/i18n'
import { useIntlLocale } from '@/i18n/use-translate'
import type { SupportedUiLocale } from '../../../../../../shared/i18n/ui-locale'
import { WorktreeCardStatusPill } from './WorktreeCardSlot'
import { BotRowLineText } from '../../../bots/sidebar/rows/BotRowActivityLine'

function CompactPillSamples(): React.JSX.Element {
  const locale = useIntlLocale()
  return (
    <div className="flex flex-col items-start gap-2">
      {[1, 2, 21].map((count) => (
        <div key={count} className="flex flex-col items-start gap-1 text-xs">
          <WorktreeCardStatusPill signal={{ kind: 'needs', count }} />
          <BotRowLineText key={locale} line={{ kind: 'needYouElsewhere', count }} now={0} />
        </div>
      ))}
    </div>
  )
}

function compactPills(locale: SupportedUiLocale, width = 252) {
  return defineFixture({
    width,
    render: () => <CompactPillSamples />,
    interact: async () => setRendererUiLanguage(locale)
  })
}

export const chinese = compactPills('zh')
export const chineseNormal = compactPills('zh', 352)
