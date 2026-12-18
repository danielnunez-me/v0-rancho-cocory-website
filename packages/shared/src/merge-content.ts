import type { PageContent } from "./page-content"
import { defaultPageContent } from "./default-content"

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function mergeWithDefaults(
  data: unknown,
  defaults: PageContent = defaultPageContent,
): PageContent {
  if (Array.isArray(data) && Array.isArray(defaults)) {
    return (data.length > 0 ? data : defaults) as PageContent
  }

  if (!isPlainObject(data) || !isPlainObject(defaults)) {
    return (data ?? defaults) as PageContent
  }

  const result: Record<string, unknown> = { ...defaults }
  const keys = new Set([...Object.keys(defaults), ...Object.keys(data)])

  for (const key of keys) {
    const defaultValue = defaults[key as keyof PageContent]
    const incoming = data[key]

    if (incoming === undefined) {
      if (key in defaults) result[key] = defaultValue
      continue
    }

    if (Array.isArray(defaultValue)) {
      result[key] = Array.isArray(incoming) ? incoming : defaultValue
      continue
    }

    if (isPlainObject(defaultValue) && isPlainObject(incoming)) {
      result[key] = mergeWithDefaults(incoming, defaultValue as PageContent)
      continue
    }

    // Preserve CMS fields present in stored data even when defaults omit them
    // (e.g. optional displayRating / ratingSummary).
    if (!(key in defaults)) {
      result[key] = incoming
      continue
    }

    result[key] = incoming
  }

  return result as PageContent
}
