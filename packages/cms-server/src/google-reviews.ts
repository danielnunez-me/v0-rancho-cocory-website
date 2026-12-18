import {
  GOOGLE_REVIEWS_MIN_RATING,
  buildGoogleMapsPlaceUrl,
  type GoogleReview,
  type GoogleReviewsResponse,
} from "@rancho-cocory/shared"
import { getCached, getCacheMeta, isCacheFresh, setCache } from "./cache"
import { getPageContent } from "./content"

const CACHE_KEY = "google_reviews"
const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000
/** Prefer reviews published within the last year when available. */
const RECENT_REVIEW_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000
/** Target card count on the public home (hard cap from CMS maxReviews). */
export const TARGET_PUBLIC_REVIEWS = 6

interface LegacyPlaceReview {
  author_name?: string
  author_url?: string
  profile_photo_url?: string
  rating?: number
  relative_time_description?: string
  text?: string
  time?: number
  language?: string
}

interface LegacyPlaceDetailsResult {
  name?: string
  rating?: number
  user_ratings_total?: number
  url?: string
  reviews?: LegacyPlaceReview[]
}

interface LegacyPlaceDetailsResponse {
  status?: string
  error_message?: string
  result?: LegacyPlaceDetailsResult
}

type ReviewsSort = "newest" | "most_relevant"

function effectiveMinRating(configured?: number): number {
  const value =
    typeof configured === "number" ? configured : GOOGLE_REVIEWS_MIN_RATING
  return Math.max(GOOGLE_REVIEWS_MIN_RATING, value)
}

export function filterReviewsByMinRating(
  reviews: GoogleReview[],
  minRating: number = GOOGLE_REVIEWS_MIN_RATING,
): GoogleReview[] {
  const floor = effectiveMinRating(minRating)
  return reviews.filter((review) => Number(review.rating) >= floor)
}

export function filterReviewsWithText(reviews: GoogleReview[]): GoogleReview[] {
  return reviews.filter((review) => Boolean(review.text?.trim()))
}

function reviewTimestamp(review: GoogleReview): number {
  if (!review.publishTime) return 0
  const ts = Date.parse(review.publishTime)
  return Number.isFinite(ts) ? ts : 0
}

function reviewDedupeKey(review: GoogleReview): string {
  return [
    review.authorName.trim().toLowerCase(),
    review.publishTime ?? "",
    review.text.trim().slice(0, 80).toLowerCase(),
  ].join("|")
}

/**
 * Prefer last-year reviews, then fill with older written reviews (newest first)
 * up to `limit`. Never invents placeholders — if Google returns fewer qualifying
 * reviews than `limit`, the result is shorter.
 */
export function selectPublicReviews(
  reviews: GoogleReview[],
  options?: {
    minRating?: number
    limit?: number
    maxAgeMs?: number
  },
): GoogleReview[] {
  const floor = effectiveMinRating(options?.minRating)
  const limit = Math.max(1, options?.limit ?? TARGET_PUBLIC_REVIEWS)
  const maxAgeMs = options?.maxAgeMs ?? RECENT_REVIEW_MAX_AGE_MS
  const now = Date.now()

  const qualified = filterReviewsWithText(
    filterReviewsByMinRating(reviews, floor),
  )

  const seen = new Set<string>()
  const unique: GoogleReview[] = []
  for (const review of qualified) {
    const key = reviewDedupeKey(review)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(review)
  }

  const recent: GoogleReview[] = []
  const older: GoogleReview[] = []
  for (const review of unique) {
    const ts = reviewTimestamp(review)
    if (ts > 0 && now - ts <= maxAgeMs) recent.push(review)
    else older.push(review)
  }

  recent.sort((a, b) => reviewTimestamp(b) - reviewTimestamp(a))
  older.sort((a, b) => reviewTimestamp(b) - reviewTimestamp(a))

  return [...recent, ...older].slice(0, limit)
}

/** @deprecated Prefer selectPublicReviews — kept for callers/tests. */
export function preferRecentReviews(
  reviews: GoogleReview[],
  maxAgeMs: number = RECENT_REVIEW_MAX_AGE_MS,
): GoogleReview[] {
  return selectPublicReviews(reviews, {
    maxAgeMs,
    limit: Math.max(TARGET_PUBLIC_REVIEWS, reviews.length),
  })
}

function mapLegacyReviews(
  reviews: LegacyPlaceReview[],
  placeUrl: string,
): GoogleReview[] {
  return (reviews ?? []).map((review, index) => {
    const epochSec = Number(review.time ?? 0)
    const publishTime =
      Number.isFinite(epochSec) && epochSec > 0
        ? new Date(epochSec * 1000).toISOString()
        : undefined

    return {
      id: `legacy-review-${epochSec || index}-${review.author_name ?? "anon"}`,
      authorName: review.author_name ?? "Visitante",
      rating: Number(review.rating ?? 0),
      text: review.text ?? "",
      relativeTime: review.relative_time_description ?? "",
      publishTime,
      profilePhotoUrl: review.profile_photo_url,
      reviewUrl: review.author_url ?? placeUrl,
    }
  })
}

async function fetchLegacyPlaceDetails(options: {
  placeId: string
  apiKey: string
  reviewsSort: ReviewsSort
}): Promise<GoogleReviewsResponse> {
  const params = new URLSearchParams({
    place_id: options.placeId,
    fields: "name,rating,user_ratings_total,reviews,url",
    reviews_sort: options.reviewsSort,
    language: "es",
    key: options.apiKey,
  })

  const res = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`,
  )

  if (!res.ok) {
    throw new Error(
      `Google Places Legacy API HTTP ${res.status} (${options.reviewsSort})`,
    )
  }

  const json = (await res.json()) as LegacyPlaceDetailsResponse
  if (json.status !== "OK" || !json.result) {
    throw new Error(
      `Google Places Legacy API status ${json.status ?? "UNKNOWN"} (${
        options.reviewsSort
      }): ${json.error_message ?? "no result"}`,
    )
  }

  const placeUrl =
    json.result.url ?? buildGoogleMapsPlaceUrl(options.placeId)

  return {
    displayName: json.result.name ?? "Rancho Cocory",
    rating: json.result.rating ?? 0,
    userRatingCount: json.result.user_ratings_total ?? 0,
    googleMapsUri: placeUrl,
    reviews: mapLegacyReviews(json.result.reviews ?? [], placeUrl),
  }
}

/**
 * Google Place Details returns at most 5 reviews per call. We fetch both
 * `newest` and `most_relevant`, merge/dedupe, then select written reviews
 * (≥ min rating, last-year first) up to the public target of 6.
 */
async function fetchMergedLegacyReviews(options: {
  placeId: string
  apiKey: string
}): Promise<GoogleReviewsResponse> {
  const [newest, relevant] = await Promise.all([
    fetchLegacyPlaceDetails({ ...options, reviewsSort: "newest" }),
    fetchLegacyPlaceDetails({ ...options, reviewsSort: "most_relevant" }),
  ])

  const byKey = new Map<string, GoogleReview>()
  for (const review of [...newest.reviews, ...relevant.reviews]) {
    const key = reviewDedupeKey(review)
    if (!byKey.has(key)) byKey.set(key, review)
  }

  return {
    displayName: newest.displayName || relevant.displayName,
    rating: newest.rating || relevant.rating,
    userRatingCount: newest.userRatingCount || relevant.userRatingCount,
    googleMapsUri: newest.googleMapsUri || relevant.googleMapsUri,
    reviews: Array.from(byKey.values()),
  }
}

export async function fetchGoogleReviews(options?: {
  forceRefresh?: boolean
  maxReviews?: number
}): Promise<{
  data: GoogleReviewsResponse | null
  source: "api" | "cache" | "empty"
  minRating: number
}> {
  let placeId = process.env.GOOGLE_PLACE_ID ?? "ChIJ6eHmZkiwqI4RNY9WuTsX228"
  let apiKey = process.env.GOOGLE_PLACES_API_KEY ?? ""
  let ttlMs = DEFAULT_TTL_MS
  let minRating = GOOGLE_REVIEWS_MIN_RATING
  let maxReviews = TARGET_PUBLIC_REVIEWS
  let enabled = true

  try {
    const content = await getPageContent()
    const t = content.testimonials
    enabled = t.enabled !== false
    if (t.googlePlaceId?.trim()) placeId = t.googlePlaceId.trim()
    if (t.googleApiKey?.trim()) apiKey = t.googleApiKey.trim()
    if (typeof t.cacheTtlHours === "number" && t.cacheTtlHours > 0) {
      ttlMs = t.cacheTtlHours * 60 * 60 * 1000
    }
    if (typeof t.maxReviews === "number" && t.maxReviews > 0) {
      maxReviews = t.maxReviews
    }
    minRating = effectiveMinRating(t.minRating)
  } catch (error) {
    console.error("Could not load CMS testimonials settings:", error)
  }

  if (typeof options?.maxReviews === "number" && options.maxReviews > 0) {
    maxReviews = options.maxReviews
  }

  if (!enabled) {
    return {
      data: {
        displayName: "",
        rating: 0,
        userRatingCount: 0,
        googleMapsUri: buildGoogleMapsPlaceUrl(placeId),
        reviews: [],
      },
      source: "empty",
      minRating,
    }
  }

  const cached = await getCached<GoogleReviewsResponse>(CACHE_KEY)
  const meta = await getCacheMeta(CACHE_KEY)
  const cacheOk =
    !options?.forceRefresh &&
    meta &&
    isCacheFresh(meta.fetchedAt, ttlMs) &&
    cached

  function shape(data: GoogleReviewsResponse): GoogleReviewsResponse {
    return {
      ...data,
      reviews: selectPublicReviews(data.reviews, {
        minRating,
        limit: maxReviews,
      }),
    }
  }

  if (cacheOk && cached) {
    return {
      data: shape(cached),
      source: "cache",
      minRating,
    }
  }

  if (!apiKey) {
    if (cached) {
      return { data: shape(cached), source: "cache", minRating }
    }
    return { data: null, source: "empty", minRating }
  }

  try {
    const data = await fetchMergedLegacyReviews({ placeId, apiKey })
    // Cache the raw merged set (pre-selection) so minRating/maxReviews changes
    // can re-shape without another Places round-trip while cache is fresh.
    await setCache(CACHE_KEY, data)

    return {
      data: shape(data),
      source: "api",
      minRating,
    }
  } catch (error) {
    console.error("Google Reviews fetch failed:", error)
    if (cached) {
      return { data: shape(cached), source: "cache", minRating }
    }
    return { data: null, source: "empty", minRating }
  }
}
