import type { SupportedUiLocale } from '../../../src/shared/i18n/ui-locale'
import { getMobileUiLocale } from './mobile-i18n'

// Explicit script/region: Hermes passes tags to the platform formatter, which reads bare `zh` and `pt` differently by OS.
const INTL_LOCALE: Record<SupportedUiLocale, string> = {
  en: 'en',
  zh: 'zh-Hans'
}

export function intlLocaleFor(locale: SupportedUiLocale): string {
  return INTL_LOCALE[locale]
}

// Format dates and numbers in the UI language, not the platform default (`undefined`).
export function getUiIntlLocale(): string {
  return INTL_LOCALE[getMobileUiLocale()]
}
