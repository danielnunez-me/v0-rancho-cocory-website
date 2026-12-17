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
  /** Wider control for mobile menu footer */
  wide,
}: {
  className?: string
  wide?: boolean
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
        "inline-flex items-center gap-0.5 rounded-full border border-border/50 bg-background/80 p-0.5 backdrop-blur-sm",
        wide ? "h-9 w-full justify-center" : "h-7",
        className,
      )}
      role="group"
      aria-label="Idioma / Language"
    >
      <Globe
        className={cn(
          "shrink-0 text-foreground/55",
          wide ? "ml-2 size-3.5" : "ml-1 size-3",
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
              "rounded-full font-bold tracking-wide transition",
              wide
                ? "flex-1 px-3 py-1.5 text-xs"
                : "px-1.5 py-0.5 text-[10px] leading-none",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-foreground/65 hover:text-foreground",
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
