import type { PageContent } from "./page-content"

type SoftDeletable = { deletedAt?: string | null }

export function isActiveRecord<T extends SoftDeletable>(item: T): boolean {
  return item.deletedAt == null || item.deletedAt === ""
}

export function filterActive<T extends SoftDeletable>(items: T[]): T[] {
  return items.filter(isActiveRecord)
}

/** Remove soft-deleted list items for public site rendering. */
export function stripSoftDeletedContent(content: PageContent): PageContent {
  return {
    ...content,
    mediaLibrary: filterActive(content.mediaLibrary),
    services: {
      ...content.services,
      items: filterActive(content.services.items),
    },
    experiences: {
      ...content.experiences,
      items: filterActive(content.experiences.items),
    },
    faq: {
      ...content.faq,
      items: filterActive(content.faq.items),
    },
    partners: {
      ...content.partners,
      memberships: {
        ...content.partners.memberships,
        benefits: filterActive(content.partners.memberships.benefits ?? []),
      },
      tourOperators: {
        ...content.partners.tourOperators,
        benefits: filterActive(content.partners.tourOperators.benefits ?? []),
      },
    },
  }
}
