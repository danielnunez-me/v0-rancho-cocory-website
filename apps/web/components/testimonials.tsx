"use client"

import Image from "next/image"
import { Star } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { StarRating } from "@/components/ui/star-rating"
import { EditableText } from "@/components/editor/editor-mode"
import { EditableLink } from "@/components/editor/editable-link"
import { EditableSection } from "@/components/editor/editable-section"
import {
  buildGoogleMapsPlaceUrl,
  GOOGLE_REVIEWS_MIN_RATING,
} from "@rancho-cocory/shared"
import type { GoogleReview } from "@rancho-cocory/shared"
import { useContent } from "@/components/content-provider"
import { useGoogleReviews } from "@/lib/hooks/use-google-reviews"

function effectiveMinRating(configured?: number): number {
  const value =
    typeof configured === "number" ? configured : GOOGLE_REVIEWS_MIN_RATING
  return Math.max(GOOGLE_REVIEWS_MIN_RATING, value)
}

function mergeReviews(
  apiReviews: GoogleReview[],
  fallbackReviews: GoogleReview[],
  minRating: number,
  maxReviews: number,
): GoogleReview[] {
  const floor = effectiveMinRating(minRating)
  const merged: GoogleReview[] = []
  const seen = new Set<string>()

  // Live Google reviews only when present. Never invent cards — if the API
  // returns fewer than maxReviews with written text, we show fewer.
  // Fallbacks are last-resort offline content and must also have text.
  const source = apiReviews.length > 0 ? apiReviews : fallbackReviews

  for (const review of source) {
    const rating = Number(review.rating)
    const text = review.text?.trim() ?? ""
    if (!Number.isFinite(rating) || rating < floor) continue
    if (!text) continue
    const key = review.id || `${review.authorName}-${text.slice(0, 40)}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push({ ...review, rating, text })
    if (merged.length >= maxReviews) break
  }

  return merged
}

function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function Testimonials() {
  const { content } = useContent()
  const { testimonials } = content
  const enabled = testimonials.enabled !== false
  const refreshMinutes = Math.max(1, testimonials.clientRefreshMinutes ?? 30)
  const { data, isLoading } = useGoogleReviews({
    enabled,
    refreshIntervalMs: enabled ? refreshMinutes * 60 * 1000 : 0,
  })

  if (!enabled) {
    return null
  }

  const minRating = effectiveMinRating(testimonials.minRating)
  const reviews = mergeReviews(
    data.reviews,
    testimonials.fallbackReviews,
    minRating,
    testimonials.maxReviews,
  )

  const apiRating = data.rating || 0
  const hasLiveGoogleRating = apiRating > 0
  const reviewCount = hasLiveGoogleRating
    ? data.userRatingCount || 0
    : reviews.length
  const fallbackAverage =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) /
        reviews.length
      : 0
  // Always prefer the live Google place rating over CMS overrides.
  const displayRating = hasLiveGoogleRating
    ? apiRating
    : (testimonials.displayRating ?? fallbackAverage)
  const ratingSummary = hasLiveGoogleRating
    ? `${apiRating.toFixed(1)} en Google Reviews${
        reviewCount > 0 ? ` (${reviewCount})` : ""
      }`
    : testimonials.ratingSummary ||
      `${displayRating.toFixed(1)} en Google Reviews${
        reviewCount > 0 ? ` (${reviewCount})` : ""
      }`

  const reviewsUrl =
    testimonials.googleReviewsUrl ||
    data.googleMapsUri ||
    buildGoogleMapsPlaceUrl(testimonials.googlePlaceId)

  return (
    <EditableSection
      sectionId="testimonios"
      stylePath="testimonials.style"
      style={testimonials.style}
      className="px-4 pb-12 pt-0 md:pb-16"
    >
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center md:mb-10">
          <p className="text-sm font-bold uppercase tracking-widest text-primary mb-2">
            <EditableText
              path="testimonials.eyebrow"
              value={testimonials.eyebrow}
            />
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground font-serif text-balance">
            <EditableText path="testimonials.title" value={testimonials.title} />
          </h2>
          <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
            <GoogleLogo className="size-5" />
            <StarRating rating={displayRating || 0} sizeClass="size-5" />
            <span className="text-muted-foreground text-sm font-semibold">
              <EditableText
                path="testimonials.ratingSummary"
                value={ratingSummary}
              />
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {Array.from({ length: testimonials.maxReviews }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-2xl" />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {reviews.map((review, index) => (
              <article
                key={review.id}
                className="relative flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {review.profilePhotoUrl ? (
                      <Image
                        src={review.profilePhotoUrl}
                        alt={review.authorName}
                        width={40}
                        height={40}
                        className="size-10 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${index % 2 === 0 ? "bg-primary" : "bg-accent"} text-primary-foreground text-sm font-bold`}
                        aria-hidden="true"
                      >
                        {getInitials(review.authorName)}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {review.authorName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {review.relativeTime}
                      </p>
                    </div>
                  </div>
                  <GoogleLogo className="size-4 shrink-0 mt-1" />
                </div>
                <StarRating rating={review.rating} sizeClass="size-4" />
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-5">
                  {review.text}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground">
            Las reseñas de Google (≥ {minRating}★) se mostrarán cuando
            configures la API key en Admin → Widgets, o cuando haya fallbacks
            válidos.
          </p>
        )}

        <div className="text-center mt-8">
          <EditableLink
            hrefPath="testimonials.googleReviewsUrl"
            textPath="testimonials.viewAllLabel"
            href={reviewsUrl}
            value={testimonials.viewAllLabel}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold border border-primary text-primary hover:bg-primary hover:text-primary-foreground h-11 px-8 text-sm transition-colors"
          >
            <Star className="size-5" />
            {testimonials.viewAllLabel}
          </EditableLink>
        </div>
      </div>
    </EditableSection>
  )
}
