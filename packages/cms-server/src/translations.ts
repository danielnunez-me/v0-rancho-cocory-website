import {
  applyLocaleOverlay,
  getDefaultLocaleStrings,
  stripSoftDeletedContent,
  type PageContent,
} from "@rancho-cocory/shared"
import { getPageContent, getPublicPageContent } from "./content"
import {
  getLocaleTranslations,
  isTranslationLocaleEnabled,
} from "./locale-config"

export async function getLocalizedPageContent(
  locale: string,
  options?: { includeDeleted?: boolean },
): Promise<PageContent> {
  const spanish = options?.includeDeleted
    ? await getPageContent()
    : await getPublicPageContent()

  if (locale === "es") {
    return spanish
  }

  const enabled = await isTranslationLocaleEnabled(locale)
  if (!enabled) {
    return spanish
  }

  const overlay = await getLocaleTranslations(locale)
  const fallback = await getDefaultLocaleStrings(locale)
  const localized = applyLocaleOverlay(spanish, overlay, fallback)
  return options?.includeDeleted
    ? localized
    : stripSoftDeletedContent(localized)
}

export {
  getLocaleConfig,
  getEnabledTranslationLocales,
  isTranslationLocaleEnabled,
  addTranslationLocale,
  removeTranslationLocale,
  getLocaleTranslations,
  updateLocaleTranslation,
} from "./locale-config"
