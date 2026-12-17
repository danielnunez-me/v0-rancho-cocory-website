"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type StaffUser = {
  id: string
  email: string
  name: string
  role: string
}

type Tab =
  | "contenido"
  | "crm"
  | "reservas"
  | "mensajes"
  | "avisos"
  | "media"

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Error ${res.status}`)
  }
  return res.json() as Promise<T>
}

export default function AdminPage() {
  const [user, setUser] = useState<StaffUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState("admin@ranchococory.com")
  const [password, setPassword] = useState("")
  const [tab, setTab] = useState<Tab>("crm")

  const refreshMe = useCallback(async () => {
    try {
      const data = await api<{
        isAuthenticated: boolean
        user: StaffUser | null
      }>("/api/cms/auth/me")
      setUser(data.isAuthenticated ? data.user : null)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshMe()
  }, [refreshMe])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    try {
      const data = await api<{ user: StaffUser }>("/api/cms/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      })
      setUser(data.user)
      toast.success(`Bienvenido, ${data.user.name}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login fallido")
    }
  }

  async function handleLogout() {
    await api("/api/cms/auth/logout", { method: "POST" })
    setUser(null)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Cargando…
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <div className="rounded-2xl bg-white/80 p-8 shadow-sm ring-1 ring-sky-100 backdrop-blur">
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            Admin Rancho Cocory
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acceso para roles Admin y Editor.
          </p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">Correo</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full rounded-full">
              Entrar
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            <Link href="/" className="underline">
              Volver al sitio
            </Link>
          </p>
        </div>
      </div>
    )
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "crm", label: "CRM" },
    { id: "reservas", label: "Reservas" },
    { id: "mensajes", label: "Mensajes" },
    { id: "avisos", label: "Avisos / Horarios" },
    { id: "contenido", label: "Contenido" },
    { id: "media", label: "Galería / Media" },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            CMS
          </p>
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            Panel Admin
          </h1>
          <p className="text-sm text-muted-foreground">
            {user.name} · {user.role}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/">Ver sitio</Link>
          </Button>
          <Button
            variant="secondary"
            className="rounded-full"
            onClick={() => void handleLogout()}
          >
            Salir
          </Button>
        </div>
      </header>

      <nav className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === item.id
                ? "bg-primary text-primary-foreground"
                : "bg-white/70 text-foreground ring-1 ring-sky-100 hover:bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main className="rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-sky-100 backdrop-blur md:p-6">
        {tab === "crm" && <CrmPanel />}
        {tab === "reservas" && <ReservationsPanel />}
        {tab === "mensajes" && <MessagesPanel />}
        {tab === "avisos" && <NoticesPanel />}
        {tab === "contenido" && <ContentPanel />}
        {tab === "media" && <MediaPanel />}
      </main>
    </div>
  )
}

function CrmPanel() {
  const [users, setUsers] = useState<any[]>([])
  const [role, setRole] = useState("MEMBER")
  const [status, setStatus] = useState("")
  const [q, setQ] = useState("")
  const [selected, setSelected] = useState<any | null>(null)
  const [notes, setNotes] = useState("")

  const load = useCallback(async () => {
    const params = new URLSearchParams()
    if (role) params.set("role", role)
    if (status) params.set("status", status)
    if (q) params.set("q", q)
    const data = await api<{ users: any[] }>(`/api/admin/crm?${params}`)
    setUsers(data.users)
  }, [q, role, status])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function saveSelected() {
    if (!selected) return
    try {
      const data = await api<{ user: any }>("/api/admin/crm", {
        method: "PATCH",
        body: JSON.stringify({
          id: selected.id,
          status: selected.status,
          notes,
          membership: selected.membership
            ? { status: selected.status }
            : undefined,
          tourOperator: selected.tourOperator
            ? {
                status: selected.status,
                commissionPercent: selected.tourOperator.commissionPercent,
                agencyName: selected.tourOperator.agencyName,
              }
            : undefined,
        }),
      })
      setSelected(data.user)
      toast.success("Actualizado")
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error")
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Rol" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEMBER">Miembros</SelectItem>
              <SelectItem value="TOUR_OPERATOR">Tour operadores</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={status || "ALL"}
            onValueChange={(v) => setStatus(v === "ALL" ? "" : v)}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos</SelectItem>
              <SelectItem value="PENDING">Pendiente</SelectItem>
              <SelectItem value="APPROVED">Aprobado</SelectItem>
              <SelectItem value="ACTIVE">Activo</SelectItem>
              <SelectItem value="SUSPENDED">Suspendido</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="Buscar…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <ul className="divide-y divide-sky-50 overflow-hidden rounded-xl ring-1 ring-sky-100">
          {users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-sky-50/60"
                onClick={() => {
                  setSelected(u)
                  setNotes(u.notes || "")
                }}
              >
                <div>
                  <p className="font-semibold">
                    {u.name}
                    {u.tourOperator?.agencyName
                      ? ` · ${u.tourOperator.agencyName}`
                      : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                  {u.membership?.memberCode && (
                    <p className="mt-1 text-xs font-mono text-primary">
                      {u.membership.memberCode}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-800">
                  {u.status}
                </span>
              </button>
            </li>
          ))}
          {users.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-muted-foreground">
              Sin resultados
            </li>
          )}
        </ul>
      </div>

      <div className="rounded-xl bg-sky-50/50 p-4 ring-1 ring-sky-100">
        {!selected ? (
          <p className="text-sm text-muted-foreground">
            Selecciona un contacto del CRM para editar estado, notas y ver
            historial de reservas.
          </p>
        ) : (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold">{selected.name}</h3>
              <p className="text-sm text-muted-foreground">{selected.email}</p>
            </div>
            <div>
              <Label>Estado</Label>
              <Select
                value={selected.status}
                onValueChange={(v) =>
                  setSelected({ ...selected, status: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">PENDING</SelectItem>
                  <SelectItem value="APPROVED">APPROVED</SelectItem>
                  <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                  <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {selected.tourOperator && (
              <div>
                <Label>Comisión %</Label>
                <Input
                  type="number"
                  value={selected.tourOperator.commissionPercent}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      tourOperator: {
                        ...selected.tourOperator,
                        commissionPercent: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
            )}
            <div>
              <Label>Notas internas</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Reservas vinculadas
              </p>
              <ul className="max-h-40 space-y-1 overflow-auto text-sm">
                {(selected.reservations || []).map((r: any) => (
                  <li key={r.id} className="rounded bg-white px-2 py-1">
                    {new Date(r.date).toLocaleDateString("es-DO")} ·{" "}
                    {r.guestName} · {r.status}
                  </li>
                ))}
                {(selected.reservations || []).length === 0 && (
                  <li className="text-muted-foreground">Sin reservas</li>
                )}
              </ul>
            </div>
            <Button className="w-full rounded-full" onClick={() => void saveSelected()}>
              Guardar
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function ReservationsPanel() {
  const [items, setItems] = useState<any[]>([])
  const [status, setStatus] = useState("")
  const [form, setForm] = useState({
    guestName: "",
    guestPhone: "",
    date: "",
    partySize: "2",
    activity: "",
  })

  const load = useCallback(async () => {
    const params = new URLSearchParams()
    if (status) params.set("status", status)
    const data = await api<{ reservations: any[] }>(
      `/api/admin/reservations?${params}`,
    )
    setItems(data.reservations)
  }, [status])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function createOne(e: React.FormEvent) {
    e.preventDefault()
    try {
      await api("/api/admin/reservations", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          partySize: Number(form.partySize),
          date: form.date,
        }),
      })
      toast.success("Reserva creada")
      setForm({
        guestName: "",
        guestPhone: "",
        date: "",
        partySize: "2",
        activity: "",
      })
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error")
    }
  }

  async function setResStatus(id: string, next: string) {
    await api("/api/admin/reservations", {
      method: "PATCH",
      body: JSON.stringify({ id, status: next }),
    })
    await load()
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={createOne}
        className="grid gap-3 rounded-xl bg-sky-50/50 p-4 md:grid-cols-5"
      >
        <Input
          placeholder="Nombre"
          value={form.guestName}
          onChange={(e) => setForm({ ...form, guestName: e.target.value })}
          required
        />
        <Input
          placeholder="Teléfono"
          value={form.guestPhone}
          onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
        />
        <Input
          type="datetime-local"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          required
        />
        <Input
          placeholder="Actividad"
          value={form.activity}
          onChange={(e) => setForm({ ...form, activity: e.target.value })}
        />
        <Button type="submit" className="rounded-full">
          Crear reserva
        </Button>
      </form>

      <div className="mb-3 max-w-xs">
        <Select
          value={status || "ALL"}
          onValueChange={(v) => setStatus(v === "ALL" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Filtrar estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas</SelectItem>
            <SelectItem value="PENDING">PENDING</SelectItem>
            <SelectItem value="CONFIRMED">CONFIRMED</SelectItem>
            <SelectItem value="CANCELLED">CANCELLED</SelectItem>
            <SelectItem value="COMPLETED">COMPLETED</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <ul className="divide-y divide-sky-50 overflow-hidden rounded-xl ring-1 ring-sky-100">
        {items.map((r) => (
          <li
            key={r.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold">{r.guestName}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(r.date).toLocaleString("es-DO")} · {r.partySize} pax
                {r.activity ? ` · ${r.activity}` : ""}
                {r.tourOperator?.agencyName
                  ? ` · ${r.tourOperator.agencyName}`
                  : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void setResStatus(r.id, s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    r.status === s
                      ? "bg-primary text-primary-foreground"
                      : "bg-sky-50 text-sky-900"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MessagesPanel() {
  const [messages, setMessages] = useState<any[]>([])

  const load = useCallback(async () => {
    const data = await api<{ messages: any[] }>("/api/admin/messages")
    setMessages(data.messages)
  }, [])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function markRead(id: string) {
    await api("/api/admin/messages", {
      method: "PATCH",
      body: JSON.stringify({ id }),
    })
    await load()
  }

  return (
    <ul className="space-y-3">
      {messages.map((m) => (
        <li
          key={m.id}
          className={`rounded-xl p-4 ring-1 ring-sky-100 ${
            m.readAt ? "bg-white" : "bg-amber-50/70"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">
                {m.name}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {m.email}
                </span>
              </p>
              <p className="mt-1 text-sm whitespace-pre-wrap">{m.body}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {new Date(m.createdAt).toLocaleString("es-DO")}
              </p>
            </div>
            {!m.readAt && (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => void markRead(m.id)}
              >
                Marcar leído
              </Button>
            )}
          </div>
        </li>
      ))}
      {messages.length === 0 && (
        <li className="text-sm text-muted-foreground">Sin mensajes</li>
      )}
    </ul>
  )
}

function NoticesPanel() {
  const [notices, setNotices] = useState<any[]>([])
  const [form, setForm] = useState({
    title: "",
    body: "",
    isHoliday: false,
  })

  const load = useCallback(async () => {
    const data = await api<{ notices: any[] }>("/api/admin/notices")
    setNotices(data.notices)
  }, [])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    await api("/api/admin/notices", {
      method: "POST",
      body: JSON.stringify(form),
    })
    setForm({ title: "", body: "", isHoliday: false })
    toast.success("Aviso guardado")
    await load()
  }

  async function remove(id: string) {
    await api(`/api/admin/notices?id=${id}`, { method: "DELETE" })
    await load()
  }

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="space-y-3 rounded-xl bg-sky-50/50 p-4">
        <Input
          placeholder="Título (ej. Cierre feriado)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <Textarea
          placeholder="Detalle / horario especial"
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          required
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isHoliday}
            onChange={(e) =>
              setForm({ ...form, isHoliday: e.target.checked })
            }
          />
          Cierre / feriado
        </label>
        <Button type="submit" className="rounded-full">
          Publicar aviso
        </Button>
      </form>

      <ul className="space-y-2">
        {notices.map((n) => (
          <li
            key={n.id}
            className="flex items-start justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-sky-100"
          >
            <div>
              <p className="font-semibold">
                {n.title}
                {n.isHoliday ? " · Feriado" : ""}
              </p>
              <p className="text-sm text-muted-foreground">{n.body}</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void remove(n.id)}
            >
              Eliminar
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ContentPanel() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p>
        El contenido público (actividades, precios, experiencias, FAQ, contacto,
        galería) se edita en vivo desde el sitio.
      </p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Inicia sesión aquí con tu cuenta Admin/Editor.
        </li>
        <li>
          Abre el{" "}
          <Link href="/" className="font-semibold text-primary underline">
            sitio principal
          </Link>{" "}
          — el editor inline detecta tu sesión de staff.
        </li>
        <li>
          Usa el botón flotante de edición para textos, listas, colores e
          imágenes.
        </li>
      </ol>
      <p>
        Avisos de feriados, reservas, mensajes y CRM se gestionan en las
        pestañas de este panel.
      </p>
    </div>
  )
}

function MediaPanel() {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [lastUrl, setLastUrl] = useState("")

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
      setLastUrl(data.url)
      toast.success("Archivo subido")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Sube imágenes o videos a almacenamiento local/S3. Se añaden a la
        biblioteca del CMS.
      </p>
      <Input
        type="file"
        accept="image/*,video/mp4,video/webm"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <Button
        className="rounded-full"
        disabled={!file || uploading}
        onClick={() => void upload()}
      >
        {uploading ? "Subiendo…" : "Subir"}
      </Button>
      {lastUrl && (
        <p className="break-all text-xs text-primary">
          URL: {lastUrl}
        </p>
      )}
    </div>
  )
}
