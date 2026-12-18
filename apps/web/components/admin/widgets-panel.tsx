"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import type { PageContent } from "@rancho-cocory/shared"
import { GOOGLE_REVIEWS_MIN_RATING } from "@rancho-cocory/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

async function loadContent(): Promise<PageContent> {
  const res = await fetch("/api/cms/content", { credentials: "include" })
  if (!res.ok) throw new Error("No se pudo cargar el contenido")
  return res.json()
}

async function patchContent(path: string, value: unknown): Promise<PageContent> {
  const res = await fetch("/api/cms/content", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, value }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Error ${res.status}`)
  }
  return res.json()
}

export function WidgetsPanel() {
  const [content, setContent] = useState<PageContent | null>(null)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const [elfsightEnabled, setElfsightEnabled] = useState(true)
  const [elfsightAppId, setElfsightAppId] = useState("")

  const [reviewsEnabled, setReviewsEnabled] = useState(true)
  const [googlePlaceId, setGooglePlaceId] = useState("")
  const [googleApiKey, setGoogleApiKey] = useState("")
  const [googleReviewsUrl, setGoogleReviewsUrl] = useState("")
  const [minRating, setMinRating] = useState(String(GOOGLE_REVIEWS_MIN_RATING))
  const [maxReviews, setMaxReviews] = useState("6")
  const [cacheTtlHours, setCacheTtlHours] = useState("6")
  const [clientRefreshMinutes, setClientRefreshMinutes] = useState("30")

  const hydrate = useCallback((data: PageContent) => {
    setContent(data)
    setElfsightEnabled(data.gallery.elfsightEnabled !== false)
    setElfsightAppId(data.gallery.elfsightAppId || "")
    setReviewsEnabled(data.testimonials.enabled !== false)
    setGooglePlaceId(data.testimonials.googlePlaceId || "")
    setGoogleApiKey(data.testimonials.googleApiKey || "")
    setGoogleReviewsUrl(data.testimonials.googleReviewsUrl || "")
    setMinRating(String(data.testimonials.minRating ?? GOOGLE_REVIEWS_MIN_RATING))
    setMaxReviews(String(data.testimonials.maxReviews ?? 6))
    setCacheTtlHours(String(data.testimonials.cacheTtlHours ?? 6))
    setClientRefreshMinutes(
      String(data.testimonials.clientRefreshMinutes ?? 30),
    )
  }, [])

  const load = useCallback(async () => {
    const data = await loadContent()
    hydrate(data)
  }, [hydrate])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function save() {
    if (!content) return
    setSaving(true)
    try {
      const parsedMin = Math.max(
        GOOGLE_REVIEWS_MIN_RATING,
        Number(minRating) || GOOGLE_REVIEWS_MIN_RATING,
      )
      let updated = await patchContent("gallery", {
        ...content.gallery,
        elfsightEnabled,
        elfsightAppId: elfsightAppId.trim(),
      })
      updated = await patchContent("testimonials", {
        ...updated.testimonials,
        enabled: reviewsEnabled,
        googlePlaceId: googlePlaceId.trim(),
        googleApiKey: googleApiKey.trim(),
        googleReviewsUrl: googleReviewsUrl.trim(),
        minRating: parsedMin,
        maxReviews: Math.max(1, Number(maxReviews) || 6),
        cacheTtlHours: Math.max(1, Number(cacheTtlHours) || 6),
        clientRefreshMinutes: Math.max(1, Number(clientRefreshMinutes) || 30),
      })
      hydrate(updated)
      toast.success("Widgets guardados")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  async function refreshReviews() {
    setRefreshing(true)
    try {
      const res = await fetch("/api/cms/google/reviews?refresh=1", {
        credentials: "include",
        cache: "no-store",
      })
      if (!res.ok) throw new Error("No se pudo actualizar reseñas")
      const data = await res.json()
      toast.success(
        `Reseñas actualizadas (${data.source}): ${data.reviews?.length ?? 0} con ≥ ${data.minRating ?? GOOGLE_REVIEWS_MIN_RATING}★`,
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error")
    } finally {
      setRefreshing(false)
    }
  }

  if (!content) {
    return (
      <p className="text-sm text-muted-foreground">Cargando widgets…</p>
    )
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-950">
        <p className="font-semibold">Widgets externos</p>
        <p className="mt-1 text-sky-900/80">
          Activa o desactiva Elfsight (Instagram) y Google Reviews, y gestiona
          IDs / API keys sin tocar código. La API key de Google se guarda en el
          CMS y no se expone al sitio público.
        </p>
      </div>

      <section className="space-y-4 rounded-xl bg-sky-50/40 p-4 ring-1 ring-sky-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Elfsight (Galería Instagram)
          </h3>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={elfsightEnabled}
              onChange={(e) => setElfsightEnabled(e.target.checked)}
            />
            Activo
          </label>
        </div>
        <div className="space-y-1.5">
          <Label>App ID de Elfsight</Label>
          <Input
            value={elfsightAppId}
            onChange={(e) => setElfsightAppId(e.target.value)}
            placeholder="uuid-del-widget"
          />
          <p className="text-xs text-muted-foreground">
            Si está desactivado o vacío, la galería usa las imágenes fallback
            del CMS.
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-xl bg-sky-50/40 p-4 ring-1 ring-sky-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Google Reviews
          </h3>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={reviewsEnabled}
              onChange={(e) => setReviewsEnabled(e.target.checked)}
            />
            Activo
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Google Places API Key</Label>
            <Input
              type="password"
              autoComplete="off"
              value={googleApiKey}
              onChange={(e) => setGoogleApiKey(e.target.value)}
              placeholder="AIza… (opcional; si vacío usa GOOGLE_PLACES_API_KEY del servidor)"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Place ID</Label>
            <Input
              value={googlePlaceId}
              onChange={(e) => setGooglePlaceId(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>URL “Ver todas”</Label>
            <Input
              value={googleReviewsUrl}
              onChange={(e) => setGoogleReviewsUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Rating mínimo (público ≥ {GOOGLE_REVIEWS_MIN_RATING})</Label>
            <Input
              type="number"
              min={GOOGLE_REVIEWS_MIN_RATING}
              step="0.1"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Máx. reseñas en home</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={maxReviews}
              onChange={(e) => setMaxReviews(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Caché servidor (horas)</Label>
            <Input
              type="number"
              min={1}
              value={cacheTtlHours}
              onChange={(e) => setCacheTtlHours(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Refresh cliente (minutos)</Label>
            <Input
              type="number"
              min={1}
              value={clientRefreshMinutes}
              onChange={(e) => setClientRefreshMinutes(e.target.value)}
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Solo reseñas con texto escrito y rating ≥ {GOOGLE_REVIEWS_MIN_RATING}.
          Se combinan las 5 más nuevas + 5 más relevantes de Google (máx. API),
          se deduplican y se eligen hasta 6 (último año primero; si faltan, las
          siguientes más nuevas). No se inventan fallbacks. El promedio/total
          vienen del Place en vivo. El cliente reconsulta cada N minutos; el
          servidor revalida cuando expira la caché.
        </p>

        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          disabled={refreshing}
          onClick={() => void refreshReviews()}
        >
          {refreshing ? "Actualizando…" : "Forzar actualización de reseñas"}
        </Button>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button
          className="rounded-full"
          disabled={saving}
          onClick={() => void save()}
        >
          {saving ? "Guardando…" : "Guardar widgets"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="rounded-full"
          onClick={() => void load().then(() => toast.message("Recargado"))}
        >
          Recargar
        </Button>
      </div>
    </div>
  )
}
