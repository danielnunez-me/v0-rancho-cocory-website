import {
  defaultPageContent,
  mergeWithDefaults,
  pageContentSchema,
  stripSoftDeletedContent,
  type PageContent,
} from "@rancho-cocory/shared"
import { getPrisma } from "./db"

const PAGE_CONTENT_ID = "main"
const AFFILIATES_HREF = "#aliados"

function ensureAffiliatesNavLink(content: PageContent): PageContent {
  const links = content.navbar.navLinks
  if (links.some((link) => link.href === AFFILIATES_HREF)) {
    return content
  }

  const experienceIdx = links.findIndex((link) => link.href === "#experiencias")
  const insertAt = experienceIdx >= 0 ? experienceIdx + 1 : Math.min(3, links.length)
  const next = [...links]
  next.splice(insertAt, 0, {
    id: "nav-aliados",
    label: "Afiliados",
    href: AFFILIATES_HREF,
  })

  return {
    ...content,
    navbar: {
      ...content.navbar,
      navLinks: next,
    },
  }
}

function normalizeContent(data: unknown): PageContent {
  const merged = pageContentSchema.parse(mergeWithDefaults(data))
  return ensureAffiliatesNavLink(merged)
}

export async function getPageContent(): Promise<PageContent> {
  const row = await getPrisma().pageContent.findUnique({
    where: { id: PAGE_CONTENT_ID },
  })

  if (!row) {
    throw new Error("Page content not found")
  }

  return normalizeContent(row.data)
}

/** Public site payload — soft-deleted CMS list items are hidden. */
export async function getPublicPageContent(): Promise<PageContent> {
  return stripSoftDeletedContent(await getPageContent())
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
    const rawNav = (existing.data as { navbar?: { navLinks?: { href?: string }[] } })
      ?.navbar?.navLinks
    const needsAffiliates =
      !Array.isArray(rawNav) ||
      !rawNav.some((link) => link.href === AFFILIATES_HREF)
    if (needsAffiliates) {
      await replacePageContent(normalizeContent(existing.data))
    }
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
