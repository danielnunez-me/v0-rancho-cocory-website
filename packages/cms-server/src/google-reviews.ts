import {
  GOOGLE_REVIEWS_MIN_RATING,
  type GoogleReview,
  type GoogleReviewsResponse,
} from "@rancho-cocory/shared"
import { buildGoogleMapsPlaceUrl } from "@rancho-cocory/shared"
import { getCached, getCacheMeta, isCacheFresh, setCache } from "./cache"
import { getPageContent } from "./content"

const CACHE_KEY = "google_reviews"
const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000

interface GoogleReviewRaw {
  name?: string
  rating?: number
  text?: { text?: string }
  relativePublishTimeDescription?: string
  authorAttribution?: {
    displayName?: string
    photoUri?: string
    uri?: string
  }
  googleMapsUri?: string
}

interface GooglePlaceResponse {
  displayName?: { text?: string }
  rating?: number
  userRatingCount?: number
  googleMapsUri?: string
  reviews?: GoogleReviewRaw[]
}

function effectiveMinRating(configured?: number): number {
  const value = typeof configured === "number" ? configured : GOOGLE_REVIEWS_MIN_RATING
  return Math.max(GOOGLE_REVIEWS_MIN_RATING, value)
}

export function filterReviewsByMinRating(
  reviews: GoogleReview[],
  minRating: number = GOOGLE_REVIEWS_MIN_RATING,
): GoogleReview[] {
  const floor = effectiveMinRating(minRating)
  return reviews.filter((review) => Number(review.rating) >= floor)
}

function mapRawReviews(
  reviews: GoogleReviewRaw[],
  placeUrl: string,
): GoogleReview[] {
  return (reviews ?? []).map((review, index) => ({
    id: review.name ?? `review-${index}`,
    authorName: review.authorAttribution?.displayName ?? "Visitante",
    rating: Number(review.rating ?? 0),
    text: review.text?.text ?? "",
    relativeTime: review.relativePublishTimeDescription ?? "",
    profilePhotoUrl: review.authorAttribution?.photoUri,
    reviewUrl:
      review.googleMapsUri ?? review.authorAttribution?.uri ?? placeUrl,
  }))
}

export async function fetchGoogleReviews(options?: {
  forceRefresh?: boolean
}): Promise<{
  data: GoogleReviewsResponse | null
  source: "api" | "cache" | "empty"
  minRating: number
}> {
  let placeId = process.env.GOOGLE_PLACE_ID ?? "ChIJ6eHmZkhIqowRNY9WuTsX2289"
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

  if (cacheOk && cached) {
    return {
      data: {
        ...cached,
        reviews: filterReviewsByMinRating(cached.reviews, minRating),
      },
      source: "cache",
      minRating,
    }
  }

  if (!apiKey) {
    if (cached) {
      return {
        data: {
          ...cached,
          reviews: filterReviewsByMinRating(cached.reviews, minRating),
        },
        source: "cache",
        minRating,
      }
    }
    return { data: null, source: "empty", minRating }
  }

  try {
    const url = `https://places.googleapis.com/v1/places/${placeId}`
    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "displayName,rating,userRatingCount,googleMapsUri,reviews",
      },
    })

    if (!res.ok) {
      throw new Error(`Google Places API error: ${res.status}`)
    }

    const json = (await res.json()) as GooglePlaceResponse
    const placeUrl = json.googleMapsUri ?? buildGoogleMapsPlaceUrl(placeId)
    const mapped = mapRawReviews(json.reviews ?? [], placeUrl)

    const data: GoogleReviewsResponse = {
      displayName: json.displayName?.text ?? "Rancho Cocory",
      rating: json.rating ?? 0,
      userRatingCount: json.userRatingCount ?? 0,
      googleMapsUri: placeUrl,
      reviews: mapped,
    }

    await setCache(CACHE_KEY, data)

    return {
      data: {
        ...data,
        reviews: filterReviewsByMinRating(data.reviews, minRating),
      },
      source: "api",
      minRating,
    }
  } catch (error) {
    console.error("Google Reviews fetch failed:", error)
    if (cached) {
      return {
        data: {
          ...cached,
          reviews: filterReviewsByMinRating(cached.reviews, minRating),
        },
        source: "cache",
        minRating,
      }
    }
    return { data: null, source: "empty", minRating }
  }
}
