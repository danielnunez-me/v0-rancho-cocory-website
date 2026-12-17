import {
  DEFAULT_LOCALE,
  getTranslationLocaleCodes,
  isDefaultLocale,
} from "./config"
import {
  DEFAULT_TRANSLATION_LOCALES,
  isValidLocaleCode,
  type LocaleEntry,
} from "./locale-strings"
import { parseAcceptLanguage, primaryLanguageTag } from "./parse-accept-language"

export interface ResolveLocaleInput {
  langParam?: string | null
  /** Manual override from cookie / localStorage */
  preference?: string | null
  acceptLanguage?: string | null
  enabledLocales?: LocaleEntry[]
}

function normalizePreferred(
  value: string | null | undefined,
  allCodes: string[],
): string | null {
  if (!value) return null
  const normalized = primaryLanguageTag(value.toLowerCase().trim())
  if (!isValidLocaleCode(normalized)) return null
  if (isDefaultLocale(normalized)) return DEFAULT_LOCALE
  if (allCodes.includes(normalized)) return normalized
  return null
}

/**
 * Resolves locale with priority:
 * 1. ?lang= query param
 * 2. Saved preference (cookie / localStorage)
 * 3. Accept-Language header
 * 4. DEFAULT_LOCALE fallback
 */
export function resolveLocale(input: ResolveLocaleInput): string {
  const { langParam, preference, acceptLanguage } = input
  const enabledLocales = input.enabledLocales ?? DEFAULT_TRANSLATION_LOCALES
  const translationCodes = getTranslationLocaleCodes(enabledLocales)
  const allCodes = [DEFAULT_LOCALE, ...translationCodes]

  const fromParam = normalizePreferred(langParam, allCodes)
  if (fromParam) return fromParam

  const fromPreference = normalizePreferred(preference, allCodes)
  if (fromPreference) return fromPreference

  const tags = parseAcceptLanguage(acceptLanguage ?? null)
  for (const tag of tags) {
    const primary = primaryLanguageTag(tag)
    if (allCodes.includes(primary)) {
      return primary
    }
  }

  return DEFAULT_LOCALE
}
