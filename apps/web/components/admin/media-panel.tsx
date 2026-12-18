"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type LocalItem = {
  url: string
  name: string
  source: "uploads" | "public" | "library"
  size?: number
}

type LibraryItem = {
  id: string
  url: string
  name: string
  deletedAt?: string | null
}

export function MediaPanel() {
  const [local, setLocal] = useState<LocalItem[]>([])
  const [library, setLibrary] = useState<LibraryItem[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState("")
  const [showDeleted, setShowDeleted] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/media", { credentials: "include" })
    if (!res.ok) throw new Error("No se pudo listar media")
    const data = await res.json()
    setLocal(data.local || [])
    setLibrary(data.library || [])
  }, [])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function syncLocal() {
    const res = await fetch("/api/admin/media", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync" }),
    })
    if (!res.ok) {
      toast.error("Sync falló")
      return
    }
    const data = await res.json()
    toast.success(
      data.added > 0
        ? `Sincronizados ${data.added} archivos a la biblioteca`
        : "Biblioteca ya estaba al día",
    )
    await load()
  }

  async function upload() {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await fetch("/api/cms/media", {
        method: "POST",
        credentials: "include",
        body: formData,
      })
      if (!res.ok) throw new Error("Upload failed")
      const data = await res.json()
      toast.success(`Subido: ${data.url}`)
      setFile(null)
      setSelected(data.url)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error")
    } finally {
      setUploading(false)
    }
  }

  async function removeFromLibrary(id: string) {
    const res = await fetch(`/api/cms/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    })
    if (!res.ok) {
      toast.error("No se pudo eliminar")
      return
    }
    toast.success("Movido a eliminados (soft delete)")
    await load()
  }

  async function restoreLibraryItem(id: string) {
    const res = await fetch("/api/cms/media", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore", id }),
    })
    if (!res.ok) {
      toast.error("No se pudo restaurar")
      return
    }
    toast.success("Restaurado")
    await load()
  }

  const q = filter.trim().toLowerCase()
  const visibleLocal = local.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q),
  )
  const activeLibrary = library.filter((item) => !item.deletedAt)
  const deletedLibrary = library.filter((item) => Boolean(item.deletedAt))
  const visibleLibrary = (showDeleted ? deletedLibrary : activeLibrary).filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q),
  )

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
        <p className="font-semibold">Almacenamiento local</p>
        <p className="mt-1 text-amber-900/80">
          Sin S3 por ahora. Se leen archivos de{" "}
          <code className="text-xs">UPLOAD_DIR</code> (<code className="text-xs">/uploads</code>)
          y de <code className="text-xs">public/images</code>. Usa{" "}
          <strong>Sincronizar</strong> para añadirlos a la biblioteca del CMS.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Input
            type="file"
            accept="image/*,video/mp4,video/webm"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button
          className="rounded-full"
          disabled={!file || uploading}
          onClick={() => void upload()}
        >
          {uploading ? "Subiendo…" : "Subir a /uploads"}
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void syncLocal()}
        >
          Sincronizar disco → biblioteca
        </Button>
      </div>

      <Input
        placeholder="Filtrar por nombre o URL…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />

      {selected && (
        <p className="break-all rounded-lg bg-sky-50 px-3 py-2 text-xs text-primary">
          Seleccionado: <strong>{selected}</strong> — copia esta URL en Hero /
          Servicios / Galería.
        </p>
      )}

      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Archivos locales ({visibleLocal.length})
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleLocal.map((item) => {
            const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(item.url)
            return (
              <li
                key={`${item.source}-${item.url}`}
                className={`overflow-hidden rounded-xl ring-1 ring-sky-100 ${
                  selected === item.url ? "ring-2 ring-primary" : "bg-white"
                }`}
              >
                <button
                  type="button"
                  className="block w-full text-left"
                  onClick={() => {
                    setSelected(item.url)
                    void navigator.clipboard
                      ?.writeText(item.url)
                      .then(() => toast.message("URL copiada"))
                      .catch(() => undefined)
                  }}
                >
                  <div className="aspect-video bg-sky-50">
                    {isImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                        {item.name}
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5 p-2">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {item.source} · {item.url}
                    </p>
                  </div>
                </button>
              </li>
            )
          })}
          {visibleLocal.length === 0 && (
            <li className="text-sm text-muted-foreground sm:col-span-2">
              No hay archivos locales. Sube uno o coloca imágenes en{" "}
              <code>public/images</code> / <code>uploads</code>.
            </li>
          )}
        </ul>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Biblioteca CMS (
            {showDeleted ? deletedLibrary.length : activeLibrary.length})
          </h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={() => setShowDeleted((v) => !v)}
          >
            {showDeleted
              ? "Ver activos"
              : `Eliminados (${deletedLibrary.length})`}
          </Button>
        </div>
        <ul className="divide-y divide-sky-50 overflow-hidden rounded-xl ring-1 ring-sky-100">
          {visibleLibrary.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left hover:text-primary"
                onClick={() => {
                  setSelected(item.url)
                  void navigator.clipboard?.writeText(item.url)
                }}
              >
                {item.name}{" "}
                <span className="text-xs text-muted-foreground">{item.url}</span>
              </button>
              {item.deletedAt ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => void restoreLibraryItem(item.id)}
                >
                  Restaurar
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void removeFromLibrary(item.id)}
                >
                  Eliminar
                </Button>
              )}
            </li>
          ))}
          {visibleLibrary.length === 0 && (
            <li className="px-3 py-4 text-sm text-muted-foreground">
              {showDeleted
                ? "No hay archivos eliminados."
                : "Biblioteca vacía — sincroniza o sube archivos."}
            </li>
          )}
        </ul>
      </div>
    </div>
  )
}
