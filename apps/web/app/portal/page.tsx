"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export default function PortalPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState({
    guestName: "",
    date: "",
    partySize: "10",
    activity: "Entrada general",
    notes: "",
  })

  async function load() {
    try {
      const res = await fetch("/api/portal/me", { credentials: "include" })
      if (!res.ok) {
        setData(null)
        return
      }
      const json = await res.json()
      if (json.role !== "TOUR_OPERATOR") {
        window.location.href = "/mi-cuenta"
        return
      }
      setData(json)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function login(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error || "No se pudo iniciar sesión")
      return
    }
    if (json.user?.role !== "TOUR_OPERATOR") {
      toast.error("Esta cuenta no es de tour operador")
      return
    }
    await load()
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
    setData(null)
  }

  async function createBooking(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch("/api/portal/reservations", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error || "No se pudo crear la reserva")
      return
    }
    toast.success("Reserva grupal enviada")
    setBooking({
      guestName: data?.profile?.tourOperator?.agencyName || "",
      date: "",
      partySize: "10",
      activity: "Entrada general",
      notes: "",
    })
    await load()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Cargando…
      </div>
    )
  }

  if (!data) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <div className="rounded-2xl bg-white/90 p-8 shadow-sm ring-1 ring-amber-100">
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            Portal operadores
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tarifas netas, comisiones y reservas grupales.
          </p>
          <form onSubmit={login} className="mt-6 space-y-4">
            <div>
              <Label>Correo</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Contraseña</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full rounded-full bg-foreground text-background hover:bg-foreground/90">
              Entrar
            </Button>
          </form>
          <p className="mt-4 text-center text-sm">
            ¿Nueva agencia?{" "}
            <Link href="/portal/registro" className="font-semibold underline">
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    )
  }

  const op = data.profile.tourOperator
  const netRates = (op?.netRates || {}) as Record<string, number | null>

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-10">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
            Tour operadores
          </p>
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            {op?.agencyName || data.profile.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Estado: {op?.status} · Comisión: {op?.commissionPercent}%
          </p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={() => void logout()}>
          Salir
        </Button>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-amber-50/60 p-6 ring-1 ring-amber-100">
          <h2 className="mb-3 text-lg font-bold">Tarifas netas</h2>
          <ul className="space-y-2 text-sm">
            {Object.entries(netRates).map(([key, value]) => (
              <li key={key} className="flex justify-between rounded-lg bg-white px-3 py-2">
                <span className="capitalize">{key}</span>
                <span className="font-semibold">
                  {value == null ? "Consultar" : `RD$${value}`}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 text-sm text-muted-foreground">
            <p>Contacto: {op?.contactEmail || data.profile.email}</p>
            <p>{op?.contactPhone || data.profile.phone || ""}</p>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 ring-1 ring-sky-100">
          <h2 className="mb-3 text-lg font-bold">Reserva grupal rápida</h2>
          <form onSubmit={createBooking} className="space-y-3">
            <Input
              placeholder="Nombre del grupo / guía"
              value={booking.guestName}
              onChange={(e) =>
                setBooking({ ...booking, guestName: e.target.value })
              }
              required
            />
            <Input
              type="datetime-local"
              value={booking.date}
              onChange={(e) => setBooking({ ...booking, date: e.target.value })}
              required
            />
            <Input
              type="number"
              min={1}
              value={booking.partySize}
              onChange={(e) =>
                setBooking({ ...booking, partySize: e.target.value })
              }
              required
            />
            <Input
              placeholder="Actividad"
              value={booking.activity}
              onChange={(e) =>
                setBooking({ ...booking, activity: e.target.value })
              }
            />
            <Textarea
              placeholder="Notas / facturación"
              value={booking.notes}
              onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
            />
            <Button type="submit" className="w-full rounded-full">
              Enviar reserva
            </Button>
          </form>
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-sky-100">
        <h2 className="mb-3 text-lg font-bold">Historial de reservas / facturación</h2>
        <ul className="space-y-2 text-sm">
          {(op?.reservations || []).map((r: any) => (
            <li
              key={r.id}
              className="flex flex-col gap-1 rounded-lg bg-sky-50/50 px-3 py-2 sm:flex-row sm:justify-between"
            >
              <span>
                {new Date(r.date).toLocaleString("es-DO")} · {r.guestName} ·{" "}
                {r.partySize} pax
              </span>
              <span className="font-semibold">
                {r.status}
                {r.amount != null ? ` · RD$${r.amount}` : ""}
              </span>
            </li>
          ))}
          {(op?.reservations || []).length === 0 && (
            <li className="text-muted-foreground">Sin reservas aún</li>
          )}
        </ul>
      </section>
    </div>
  )
}
