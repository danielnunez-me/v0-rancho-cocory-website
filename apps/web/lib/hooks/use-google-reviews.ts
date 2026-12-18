"use client"

import { useEffect, useState } from "react"
import {
  GOOGLE_REVIEWS_MIN_RATING,
  type GoogleReviewsResponse,
} from "@rancho-cocory/shared"
import { getGoogleReviews } from "@/lib/cms-client"

const emptyReviews: GoogleReviewsResponse = {
  rating: 0,
  userRatingCount: 0,
  displayName: "",
  reviews: [],
}

export function useGoogleReviews(options?: {
  /** Polling interval in ms; 0 disables. */
  refreshIntervalMs?: number
  enabled?: boolean
}) {
  const enabled = options?.enabled !== false
  const refreshIntervalMs = options?.refreshIntervalMs ?? 0
  const [data, setData] = useState<GoogleReviewsResponse>(emptyReviews)
  const [isLoading, setIsLoading] = useState(true)
  const [source, setSource] = useState<string>("empty")
  const [minRating, setMinRating] = useState(GOOGLE_REVIEWS_MIN_RATING)

  useEffect(() => {
    if (!enabled) {
      setData(emptyReviews)
      setIsLoading(false)
      setSource("disabled")
      return
    }

    let cancelled = false

    async function load() {
      try {
        const response = await getGoogleReviews()
        if (!cancelled) {
          setData({
            rating: response.rating,
            userRatingCount: response.userRatingCount,
            displayName: response.displayName,
            googleMapsUri: response.googleMapsUri,
            reviews: response.reviews,
          })
          setSource(response.source)
          if (typeof response.minRating === "number") {
            setMinRating(response.minRating)
          }
        }
      } catch {
        if (!cancelled) {
          setData(emptyReviews)
          setSource("error")
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    setIsLoading(true)
    void load()

    let timer: ReturnType<typeof setInterval> | undefined
    if (refreshIntervalMs > 0) {
      timer = setInterval(() => {
        void load()
      }, refreshIntervalMs)
    }

    return () => {
      cancelled = true
      if (timer) clearInterval(timer)
    }
  }, [enabled, refreshIntervalMs])

  return { data, isLoading, source, minRating }
}
