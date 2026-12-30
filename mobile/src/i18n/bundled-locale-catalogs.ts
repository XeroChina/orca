import type { SupportedUiLocale } from '../../../src/shared/i18n/ui-locale'
import { decodeDeviceStoreValue } from '../device-store/device-store-value-codec'

export type LocaleCatalog = Readonly<Record<string, unknown>>

// Literal specifiers: Metro evaluates only the chosen module, and the page build splits each into its own chunk.
const CATALOG_IMPORTS: Record<Exclude<SupportedUiLocale, 'en'>, () => Promise<string>> = {
  zh: () => import('./locales-compressed/zh.generated').then((module) => module.default)
}

function isLocaleCatalog(value: unknown): value is LocaleCatalog {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function importBundledLocaleCatalog(
  locale: Exclude<SupportedUiLocale, 'en'>
): Promise<LocaleCatalog> {
  const parsed = decodeDeviceStoreValue(await CATALOG_IMPORTS[locale]())
  if (!isLocaleCatalog(parsed)) {
    throw new Error(`Invalid bundled locale catalog for ${locale}`)
  }
  return parsed
}
