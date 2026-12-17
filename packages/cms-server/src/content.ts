import {
  defaultPageContent,
  mergeWithDefaults,
  pageContentSchema,
  type PageContent,
} from "@rancho-cocory/shared"
import { getPrisma } from "./db"

const PAGE_CONTENT_ID = "main"

export async function getPageContent(): Promise<PageContent> {
  const row = await getPrisma().pageContent.findUnique({
    where: { id: PAGE_CONTENT_ID },
  })

  if (!row) {
    throw new Error("Page content not found")
  }

  return pageContentSchema.parse(mergeWithDefaults(row.data))
}

export async function updatePageContent(
  path: string,
  value: unknown,
): Promise<PageContent> {
  const current = await getPageContent()
  const updated = setByPath(current, path.split("."), value)
  const parsed = pageContentSchema.parse(updated)

  await getPrisma().pageContent.upsert({
    where: { id: PAGE_CONTENT_ID },
    create: { id: PAGE_CONTENT_ID, data: parsed },
    update: { data: parsed },
  })

  return parsed
}

export async function replacePageContent(
  content: PageContent,
): Promise<PageContent> {
  const parsed = pageContentSchema.parse(content)

  await getPrisma().pageContent.upsert({
    where: { id: PAGE_CONTENT_ID },
    create: { id: PAGE_CONTENT_ID, data: parsed },
    update: { data: parsed },
  })

  return parsed
}

export async function seedPageContent(content: PageContent): Promise<void> {
  await replacePageContent(content)
}

export async function ensurePageContentInitialized(): Promise<{
  seeded: boolean
}> {
  const existing = await getPrisma().pageContent.findUnique({
    where: { id: PAGE_CONTENT_ID },
  })

  if (existing) {
    return { seeded: false }
  }

  await seedPageContent(defaultPageContent)
  return { seeded: true }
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
    if (typeof obj === "object" && obj !== null) {
      return { ...(obj as Record<string, unknown>), [head]: value }
    }
    return obj
  }

  if (Array.isArray(obj)) {
    const index = Number(head)
    if (Number.isNaN(index)) return obj
    const copy = [...obj]
    copy[index] = setByPath(copy[index], rest, value)
    return copy
  }

  if (typeof obj === "object" && obj !== null) {
    const record = obj as Record<string, unknown>
    return {
      ...record,
      [head]: setByPath(record[head], rest, value),
    }
  }

  return obj
}
