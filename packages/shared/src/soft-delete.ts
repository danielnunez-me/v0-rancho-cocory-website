import {
  GOOGLE_REVIEWS_MIN_RATING,
  type PageContent,
} from "./page-content"

type SoftDeletable = { deletedAt?: string | null }

export function isActiveRecord<T extends SoftDeletable>(item: T): boolean {
  return item.deletedAt == null || item.deletedAt === ""
}

export function filterActive<T extends SoftDeletable>(items: T[]): T[] {
  return items.filter(isActiveRecord)
}

/** Mark one list item as soft-deleted (persisted via pageContent). */
export function softDeleteAt<T extends SoftDeletable>(
  items: T[],
  index: number,
  deletedAt: string = new Date().toISOString(),
): T[] {
  return items.map((item, i) =>
    i === index ? { ...item, deletedAt } : item,
  )
}

/** Clear deletedAt on one list item. */
export function restoreAt<T extends SoftDeletable>(
  items: T[],
  index: number,
): T[] {
  return items.map((item, i) =>
    i === index ? { ...item, deletedAt: null } : item,
  )
}

/**
 * Move an item within an array (navbar order, etc.).
 * Returns a new array; no-op if indices are out of range.
 */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length ||
    from === to
  ) {
    return items
  }
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** Remove soft-deleted list items for public site rendering. */
export function stripSoftDeletedContent(content: PageContent): PageContent {
  return {
    ...content,
    mediaLibrary: filterActive(content.mediaLibrary),
    navbar: {
      ...content.navbar,
      navLinks: filterActive(content.navbar.navLinks),
    },
    footer: {
      ...content.footer,
      navLinks: filterActive(content.footer.navLinks),
    },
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
    contact: {
      ...content.contact,
      contactInfo: filterActive(content.contact.contactInfo),
      socialLinks: filterActive(content.contact.socialLinks),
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
    // Never expose Places API key to anonymous/public clients.
    // Also hide reviews below the public floor so fallbacks cannot leak low ratings.
    testimonials: (() => {
      const floor = Math.max(
        GOOGLE_REVIEWS_MIN_RATING,
        Number(content.testimonials.minRating) || GOOGLE_REVIEWS_MIN_RATING,
      )
      return {
        ...content.testimonials,
        googleApiKey: "",
        minRating: floor,
        fallbackReviews: (content.testimonials.fallbackReviews ?? []).filter(
          (review) => Number(review.rating) >= floor,
        ),
      }
    })(),
  }
}
