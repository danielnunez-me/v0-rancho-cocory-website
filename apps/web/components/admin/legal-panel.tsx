"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import type { Legal, PageContent } from "@rancho-cocory/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

type DocKey = keyof Legal

const DOCS: { id: DocKey; label: string }[] = [
  { id: "privacyPolicy", label: "Política de Privacidad" },
  { id: "termsAndConditions", label: "Términos y Condiciones" },
]

export function LegalPanel() {
  const [legal, setLegal] = useState<Legal | null>(null)
  const [doc, setDoc] = useState<DocKey>("privacyPolicy")
  const [draft, setDraft] = useState<{
    title: string
    lastUpdated: string
    content: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch("/api/cms/content", { credentials: "include" })
    if (!res.ok) throw new Error("No se pudo cargar contenido")
    const data = (await res.json()) as PageContent
    setLegal(data.legal)
  }, [])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  useEffect(() => {
    if (!legal) return
    const current = legal[doc]
    setDraft({
      title: current?.title ?? "",
      lastUpdated: current?.lastUpdated ?? "",
      content: current?.content ?? "",
    })
  }, [legal, doc])

  async function save() {
    if (!draft || !legal) return
    setSaving(true)
    try {
      const nextLegal: Legal = {
        ...legal,
        [doc]: { ...draft },
      }
      const res = await fetch("/api/cms/content", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: "legal", value: nextLegal }),
      })
      if (!res.ok) throw new Error("Error al guardar")
      const updated = (await res.json()) as PageContent
      setLegal(updated.legal)
      toast.success("Documento legal guardado")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error")
    } finally {
      setSaving(false)
    }
  }

  if (!legal || !draft) {
    return (
      <p className="text-sm text-muted-foreground">Cargando documentos…</p>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Edita los textos legales que se muestran en el sitio (footer → modales).
        Se guardan en la misma fuente de contenido público.
      </p>

      <nav className="flex gap-2 overflow-x-auto">
        {DOCS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDoc(item.id)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              doc === item.id
                ? "bg-foreground text-background"
                : "bg-sky-50 text-foreground ring-1 ring-sky-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Título</Label>
          <Input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Última actualización</Label>
          <Input
            value={draft.lastUpdated}
            onChange={(e) =>
              setDraft({ ...draft, lastUpdated: e.target.value })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Contenido (HTML permitido)</Label>
          <Textarea
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            rows={16}
            className="font-mono text-xs"
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          className="rounded-full"
          disabled={saving}
          onClick={() => void save()}
        >
          {saving ? "Guardando…" : "Guardar documento"}
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void load().then(() => toast.message("Recargado"))}
        >
          Recargar
        </Button>
      </div>
    </div>
  )
}
