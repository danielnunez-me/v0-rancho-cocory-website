import { NextResponse } from "next/server"
import { createPortalUser } from "@rancho-cocory/cms-server"

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string
    password?: string
    name?: string
    phone?: string
    role?: "MEMBER" | "TOUR_OPERATOR"
    agencyName?: string
  }

  if (!body.email || !body.password || !body.name || !body.role) {
    return NextResponse.json({ error: "Datos incompletos" }, { status: 400 })
  }

  if (!["MEMBER", "TOUR_OPERATOR"].includes(body.role)) {
    return NextResponse.json({ error: "Rol inválido" }, { status: 400 })
  }

  if (body.password.length < 6) {
    return NextResponse.json(
      { error: "La contraseña debe tener al menos 6 caracteres" },
      { status: 400 },
    )
  }

  try {
    const user = await createPortalUser({
      email: body.email,
      password: body.password,
      name: body.name,
      phone: body.phone,
      role: body.role,
      agencyName: body.agencyName,
      status: "PENDING",
    })

    return NextResponse.json({
      ok: true,
      message:
        "Registro recibido. Te avisaremos cuando tu cuenta sea aprobada.",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al registrar"
    if (message.includes("Unique constraint") || message.includes("Unique")) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese correo" },
        { status: 409 },
      )
    }
    console.error(error)
    return NextResponse.json({ error: "Error al registrar" }, { status: 500 })
  }
}
