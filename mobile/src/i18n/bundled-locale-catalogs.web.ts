import type { SupportedUiLocale } from '../../../src/shared/i18n/ui-locale'
import type { LocaleCatalog } from './bundled-locale-catalogs'

export type { LocaleCatalog }

// Literal specifiers: the page build splits each raw JSON catalog into its own locale-catalog chunk.
const CATALOG_IMPORTS: Record<Exclude<SupportedUiLocale, 'en'>, () => Promise<LocaleCatalog>> = {
  zh: () => import('./locales/zh.json').then((module) => module.default)
}

export function importBundledLocaleCatalog(
  locale: Exclude<SupportedUiLocale, 'en'>
): Promise<LocaleCatalog> {
  return CATALOG_IMPORTS[locale]()
}
