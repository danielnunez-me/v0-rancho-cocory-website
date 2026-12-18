import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

export function StarRating({
  rating,
  sizeClass = "size-5",
  className,
}: {
  rating: number
  sizeClass?: string
  className?: string
}) {
  const safeRating = Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0

  return (
    <div
      className={cn("flex shrink-0 gap-0.5", className)}
      aria-label={`${safeRating.toFixed(1)} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fillPercent =
          Math.max(0, Math.min(1, safeRating - star + 1)) * 100

        return (
          <span
            key={star}
            className={cn("relative inline-flex", sizeClass)}
            aria-hidden="true"
          >
            <Star
              className={cn(
                sizeClass,
                "fill-muted text-muted-foreground/40",
              )}
            />
            {fillPercent > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  className={cn(sizeClass, "fill-amber-400 text-amber-400")}
                />
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}
