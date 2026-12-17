import {
  DEFAULT_TRANSLATION_LOCALES,
  isValidLocaleCode,
  type LocaleConfig,
  type LocaleEntry,
  type LocaleStrings,
  getDefaultLocaleStrings,
} from "@rancho-cocory/shared"
import { getPrisma } from "./db"

const LOCALE_CONFIG_ID = "config"

export async function getLocaleConfig(): Promise<LocaleConfig> {
  const row = await getPrisma().localeConfig.findUnique({
    where: { id: LOCALE_CONFIG_ID },
  })

  if (!row) {
    return { locales: DEFAULT_TRANSLATION_LOCALES }
  }

  const data = row.locales as LocaleConfig | LocaleEntry[]
  const locales = Array.isArray(data)
    ? data
    : ((data as LocaleConfig).locales ?? [])

  if (!locales.length) {
    return { locales: DEFAULT_TRANSLATION_LOCALES }
  }

  return {
    locales: locales.filter(
      (locale) => isValidLocaleCode(locale.code) && locale.code !== "es",
    ),
  }
}

export async function getEnabledTranslationLocales(): Promise<LocaleEntry[]> {
  const config = await getLocaleConfig()
  return config.locales
}

export async function isTranslationLocaleEnabled(
  code: string,
): Promise<boolean> {
  if (code === "es") return false
  const locales = await getEnabledTranslationLocales()
  return locales.some((locale) => locale.code === code)
}

export async function addTranslationLocale(
  code: string,
  label: string,
): Promise<LocaleConfig> {
  const normalized = code.toLowerCase().trim()
  if (!isValidLocaleCode(normalized) || normalized === "es") {
    throw new Error("Invalid locale code")
  }

  const config = await getLocaleConfig()
  if (config.locales.some((locale) => locale.code === normalized)) {
    throw new Error("Locale already exists")
  }

  const nextConfig: LocaleConfig = {
    locales: [...config.locales, { code: normalized, label: label.trim() }],
  }

  await getPrisma().localeConfig.upsert({
    where: { id: LOCALE_CONFIG_ID },
    create: { id: LOCALE_CONFIG_ID, locales: nextConfig.locales },
    update: { locales: nextConfig.locales },
  })

  const defaultStrings = await getDefaultLocaleStrings(normalized)
  if (Object.keys(defaultStrings).length > 0) {
    await getPrisma().localeTranslation.upsert({
      where: { locale: normalized },
      create: { locale: normalized, data: defaultStrings },
      update: { data: defaultStrings },
    })
  }

  return nextConfig
}

export async function removeTranslationLocale(
  code: string,
): Promise<LocaleConfig> {
  const normalized = code.toLowerCase().trim()
  const config = await getLocaleConfig()

  const nextConfig: LocaleConfig = {
    locales: config.locales.filter((locale) => locale.code !== normalized),
  }

  await getPrisma().localeConfig.upsert({
    where: { id: LOCALE_CONFIG_ID },
    create: { id: LOCALE_CONFIG_ID, locales: nextConfig.locales },
    update: { locales: nextConfig.locales },
  })

  await getPrisma()
    .localeTranslation.delete({ where: { locale: normalized } })
    .catch(() => undefined)

  return nextConfig
}

export async function getLocaleTranslations(
  locale: string,
): Promise<LocaleStrings> {
  const row = await getPrisma().localeTranslation.findUnique({
    where: { locale },
  })

  if (!row) return {}
  return (row.data ?? {}) as LocaleStrings
}

export async function updateLocaleTranslation(
  locale: string,
  path: string,
  value: unknown,
): Promise<LocaleStrings> {
  const enabled = await isTranslationLocaleEnabled(locale)
  if (!enabled) {
    throw new Error("Locale is not enabled")
  }

  const current = await getLocaleTranslations(locale)
  const updated = setByPath(current, path.split("."), value) as LocaleStrings

  await getPrisma().localeTranslation.upsert({
    where: { locale },
    create: { locale, data: updated },
    update: { data: updated },
  })

  return updated
}

function setByPath(obj: unknown, keys: string[], value: unknown): unknown {
  if (keys.length === 0) return value

  const [head, ...rest] = keys

  if (rest.length === 0) {
    if (Array.isArray(obj)) {
      const index = Number(head)
      if (Number.isNaN(index)) return obj
      const copy = [...obj]
      copy[index] = value
      return copy
    }
    const base =
      typeof obj === "object" && obj !== null
        ? (obj as Record<string, unknown>)
        : {}
    return { ...base, [head]: value }
  }

  if (Array.isArray(obj)) {
    const index = Number(head)
    if (Number.isNaN(index)) return obj
    const copy = [...obj]
    copy[index] = setByPath(copy[index], rest, value)
    return copy
  }

  const record =
    typeof obj === "object" && obj !== null
      ? { ...(obj as Record<string, unknown>) }
      : {}

  const nextKey = rest[0]
  const isNextIndex = !Number.isNaN(Number(nextKey))
  let child = record[head]
  if (child === undefined) {
    child = isNextIndex ? [] : {}
  }

  return {
    ...record,
    [head]: setByPath(child, rest, value),
  }
}
