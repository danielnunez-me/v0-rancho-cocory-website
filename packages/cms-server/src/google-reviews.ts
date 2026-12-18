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

/** Prefer reviews from the last year; fall back to newest available if none. */
export function preferRecentReviews(
  reviews: GoogleReview[],
  maxAgeMs: number = RECENT_REVIEW_MAX_AGE_MS,
): GoogleReview[] {
  const now = Date.now()
  const withTime = [...reviews].sort((a, b) => {
    const aTime = a.publishTime ? Date.parse(a.publishTime) : 0
    const bTime = b.publishTime ? Date.parse(b.publishTime) : 0
    if (bTime !== aTime) return bTime - aTime
    // Prefer reviews that include text when timestamps tie / are missing.
    return (b.text?.trim() ? 1 : 0) - (a.text?.trim() ? 1 : 0)
  })

  const recent = withTime.filter((review) => {
    if (!review.publishTime) return false
    const ts = Date.parse(review.publishTime)
    return Number.isFinite(ts) && now - ts <= maxAgeMs
  })

  const pool = recent.length > 0 ? recent : withTime
  // Keep empty-text recent reviews, but show written ones first.
  return [...pool].sort((a, b) => {
    const textDelta = (b.text?.trim() ? 1 : 0) - (a.text?.trim() ? 1 : 0)
    if (textDelta !== 0) return textDelta
    const aTime = a.publishTime ? Date.parse(a.publishTime) : 0
    const bTime = b.publishTime ? Date.parse(b.publishTime) : 0
    return bTime - aTime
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

async function fetchLegacyNewestReviews(options: {
  placeId: string
  apiKey: string
}): Promise<GoogleReviewsResponse> {
  const params = new URLSearchParams({
    place_id: options.placeId,
    fields: "name,rating,user_ratings_total,reviews,url",
    reviews_sort: "newest",
    language: "es",
    key: options.apiKey,
  })

  const res = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`,
  )

  if (!res.ok) {
    throw new Error(`Google Places Legacy API HTTP ${res.status}`)
  }

  const json = (await res.json()) as LegacyPlaceDetailsResponse
  if (json.status !== "OK" || !json.result) {
    throw new Error(
      `Google Places Legacy API status ${json.status ?? "UNKNOWN"}: ${
        json.error_message ?? "no result"
      }`,
    )
  }

  const placeUrl =
    json.result.url ?? buildGoogleMapsPlaceUrl(options.placeId)
  const mapped = mapLegacyReviews(json.result.reviews ?? [], placeUrl)

  return {
    displayName: json.result.name ?? "Rancho Cocory",
    rating: json.result.rating ?? 0,
    userRatingCount: json.result.user_ratings_total ?? 0,
    googleMapsUri: placeUrl,
    reviews: mapped,
  }
}

export async function fetchGoogleReviews(options?: {
  forceRefresh?: boolean
}): Promise<{
  data: GoogleReviewsResponse | null
  source: "api" | "cache" | "empty"
  minRating: number
}> {
  let placeId = process.env.GOOGLE_PLACE_ID ?? "ChIJ6eHmZkiwqI4RNY9WuTsX228"
  let apiKey = process.env.GOOGLE_PLACES_API_KEY ?? ""
  let ttlMs = DEFAULT_TTL_MS
  let minRating = GOOGLE_REVIEWS_MIN_RATING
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
    minRating = effectiveMinRating(t.minRating)
  } catch (error) {
    console.error("Could not load CMS testimonials settings:", error)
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
    const filtered = filterReviewsByMinRating(data.reviews, minRating)
    return {
      ...data,
      reviews: preferRecentReviews(filtered),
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
    // Legacy Place Details supports reviews_sort=newest (Places API New does not).
    // That is required to surface reviews from the last year instead of old "most relevant" ones.
    const data = await fetchLegacyNewestReviews({ placeId, apiKey })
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
