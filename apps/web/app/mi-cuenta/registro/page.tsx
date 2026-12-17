"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function MemberRegisterPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  })
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, role: "MEMBER" }),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error || "Error al registrar")
      return
    }
    setDone(true)
    toast.success(json.message)
  }

  if (done) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-center">
        <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
          Solicitud enviada
        </h1>
        <p className="mt-3 text-muted-foreground">
          Revisaremos tu membresía y te avisaremos cuando esté aprobada.
        </p>
        <Button asChild className="mt-6 rounded-full">
          <Link href="/mi-cuenta">Ir a iniciar sesión</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className="rounded-2xl bg-white/90 p-8 shadow-sm ring-1 ring-sky-100">
        <h1 className="font-[family-name:var(--font-playfair)] text-3xl font-bold">
          Registro de membresía
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Plan anual. Estado inicial: pendiente de aprobación.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label>Nombre</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Correo</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Teléfono</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <Label>Contraseña</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
            />
          </div>
          <Button type="submit" className="w-full rounded-full">
            Enviar solicitud
          </Button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link href="/mi-cuenta" className="underline">
            Ya tengo cuenta
          </Link>
        </p>
      </div>
    </div>
  )
}
