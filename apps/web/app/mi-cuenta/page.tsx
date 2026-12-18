"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type PortalPayload = {
  role: string
  profile: any
}

export default function MiCuentaPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [data, setData] = useState<PortalPayload | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      const res = await fetch("/api/portal/me", { credentials: "include" })
      if (!res.ok) {
        setData(null)
        return
      }
      const json = await res.json()
      if (json.role !== "MEMBER") {
        toast.message("Redirigiendo al portal de operadores…")
        window.location.href = "/portal"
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
    if (json.user?.role !== "MEMBER") {
      toast.error("Esta cuenta no es de membresía")
      return
    }
    await load()
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
    setData(null)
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
        <div className="rounded-2xl bg-white/90 p-8 shadow-sm ring-1 ring-sky-100">
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            Mi cuenta
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acceso para miembros de Rancho Cocory.
          </p>
          <form onSubmit={login} className="mt-6 space-y-4">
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
          <p className="mt-4 text-center text-sm">
            ¿Aún no eres miembro?{" "}
            <Link href="/mi-cuenta/registro" className="font-semibold text-primary underline">
              Regístrate
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            <Link href="/">Volver al sitio</Link>
          </p>
        </div>
      </div>
    )
  }

  const membership = data.profile.membership
  const benefits: string[] = Array.isArray(membership?.benefits)
    ? membership.benefits
    : []

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-10">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Membresía
          </p>
          <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
            Hola, {data.profile.name}
          </h1>
          <p className="text-sm text-muted-foreground">{data.profile.email}</p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={() => void logout()}>
          Salir
        </Button>
      </header>

      <section className="mb-6 rounded-2xl bg-gradient-to-br from-sky-50 to-white p-6 ring-1 ring-sky-100">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          ID de miembro
        </p>
        <p className="mt-1 font-mono text-2xl font-bold text-primary">
          {membership?.memberCode ?? "—"}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Estado</p>
            <p className="font-semibold">{membership?.status ?? data.profile.status}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Plan</p>
            <p className="font-semibold">{membership?.plan ?? "ANNUAL"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Renovación</p>
            <p className="font-semibold">
              {membership?.renewsAt
                ? new Date(membership.renewsAt).toLocaleDateString("es-DO")
                : "Pendiente"}
            </p>
          </div>
        </div>
        {/* Simple QR-like member ID block for scanning at entrance */}
        <div className="mt-6 flex justify-center">
          <div className="rounded-xl bg-white p-4 text-center ring-1 ring-sky-100">
            <div
              className="mx-auto grid size-36 place-items-center bg-[repeating-linear-gradient(90deg,#0ea5e9_0_2px,transparent_2px_6px),repeating-linear-gradient(0deg,#0ea5e9_0_2px,transparent_2px_6px)] opacity-80"
              aria-hidden
            />
            <p className="mt-2 text-xs font-mono">{membership?.memberCode}</p>
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-2xl bg-white p-6 ring-1 ring-sky-100">
        <h2 className="mb-3 text-lg font-bold">Beneficios</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {benefits.map((b) => (
            <li key={b}>{b}</li>
          ))}
          {benefits.length === 0 && (
            <li className="list-none text-muted-foreground">Sin beneficios cargados</li>
          )}
        </ul>
      </section>

      <section className="rounded-2xl bg-white p-6 ring-1 ring-sky-100">
        <h2 className="mb-3 text-lg font-bold">Historial de visitas</h2>
        <ul className="space-y-2 text-sm">
          {(membership?.visits || []).map((v: any) => (
            <li key={v.id} className="rounded-lg bg-sky-50/60 px-3 py-2">
              {new Date(v.visitedAt).toLocaleString("es-DO")}
              {v.notes ? ` · ${v.notes}` : ""}
            </li>
          ))}
          {(membership?.visits || []).length === 0 && (
            <li className="text-muted-foreground">Aún no hay visitas registradas</li>
          )}
        </ul>
      </section>
    </div>
  )
}
