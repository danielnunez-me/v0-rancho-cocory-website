"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useContent } from "@/components/content-provider"

const MIN_VISIBLE_MS = 1300

export function PageLoader() {
  const { content } = useContent()
  const { loader } = content

  const [isReturningVisit] = useState<boolean>(() => {
    if (typeof window === "undefined") return false
    return sessionStorage.getItem("ranchoCocoryLoaderShown") === "true"
  })
  const [isVisible, setIsVisible] = useState(true)
  const [isExiting, setIsExiting] = useState(false)
  const [progress, setProgress] = useState(0)
  const hasCompleted = useRef(false)
  const startedAt = useRef<number>(0)

  const exitDurationClass = isReturningVisit ? "duration-150" : "duration-700"
  const exitMs = isReturningVisit ? 150 : 700
  const minVisible = isReturningVisit ? 200 : MIN_VISIBLE_MS

  const completeLoading = useCallback(() => {
    if (hasCompleted.current) return

    const elapsed = performance.now() - startedAt.current
    const wait = Math.max(0, minVisible - elapsed)

    window.setTimeout(() => {
      if (hasCompleted.current) return
      hasCompleted.current = true

      setProgress(100)
      sessionStorage.setItem("ranchoCocoryLoaderShown", "true")

      requestAnimationFrame(() => {
        setIsExiting(true)
        setTimeout(() => setIsVisible(false), exitMs)
      })
    }, wait)
  }, [exitMs, minVisible])

  useEffect(() => {
    startedAt.current = performance.now()
  }, [])

  useEffect(() => {
    if (!isVisible || hasCompleted.current) return

    let rafId: number
    const startTime = performance.now()

    const tick = (now: number) => {
      if (hasCompleted.current) return
      const elapsed = now - startTime
      const simulated = 90 * (1 - Math.exp(-elapsed / 900))
      setProgress((prev) => Math.max(prev, Math.min(simulated, 90)))
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(rafId)
  }, [isVisible])

  useEffect(() => {
    if (document.readyState === "complete") {
      completeLoading()
      return
    }
    const handleLoad = () => completeLoading()
    window.addEventListener("load", handleLoad)
    return () => window.removeEventListener("load", handleLoad)
  }, [completeLoading])

  if (!isVisible) return null

  const src = loader.videoUrl.endsWith(".webm")
    ? loader.videoUrl.replace(/\.webm$/, ".gif")
    : loader.videoUrl

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-white transition-opacity ease-out ${exitDurationClass} ${
        isExiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex w-full max-w-sm sm:max-w-md md:max-w-lg flex-col items-center gap-5 px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          width={480}
          height={677}
          decoding="async"
          fetchPriority="high"
          className="block w-full h-auto object-contain bg-white"
          onError={() => completeLoading()}
        />

        <div className="w-40 sm:w-48 h-[2px] bg-sky-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-150 ease-out"
            style={{
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${loader.progressGradientStart}, ${loader.progressGradientEnd})`,
            }}
          />
        </div>

        <p className="text-sm text-gray-400 font-light">{loader.loadingText}</p>
      </div>

      <span className="sr-only">Cargando Rancho Cocory</span>
    </div>
  )
}
