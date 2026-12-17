"use client"

import { useMemo } from "react"
import { Globe } from "lucide-react"
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_PARAM,
} from "@rancho-cocory/shared"
import { useContent } from "@/components/content-provider"
import { cn } from "@/lib/utils"

const OPTIONS = [
  { code: "es", label: "ES" },
  { code: "en", label: "EN" },
] as const

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

function persistLocale(code: string) {
  try {
    localStorage.setItem(LOCALE_COOKIE, code)
  } catch {
    // ignore
  }
  document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(code)};path=/;max-age=${COOKIE_MAX_AGE};samesite=lax`
}

export function LanguageSwitcher({
  className,
  compact,
}: {
  className?: string
  /** Smaller control for mobile CTA row */
  compact?: boolean
}) {
  const { locale } = useContent()
  const active = useMemo(() => {
    const code = (locale || DEFAULT_LOCALE).toLowerCase()
    return code.startsWith("en") ? "en" : "es"
  }, [locale])

  function select(code: string) {
    if (code === active) return
    persistLocale(code)
    const url = new URL(window.location.href)
    url.searchParams.set(LOCALE_PARAM, code)
    window.location.assign(url.toString())
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/70 p-0.5",
        compact ? "h-9" : "h-9",
        className,
      )}
      role="group"
      aria-label="Idioma / Language"
    >
      <Globe
        className={cn(
          "ml-1.5 shrink-0 text-foreground/60",
          compact ? "size-3.5" : "size-3.5",
        )}
        aria-hidden
      />
      {OPTIONS.map((option) => {
        const isActive = option.code === active
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => select(option.code)}
            className={cn(
              "rounded-full px-2.5 text-xs font-bold tracking-wide transition",
              compact ? "py-1" : "py-1.5",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-foreground/70 hover:text-foreground",
            )}
            aria-pressed={isActive}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
