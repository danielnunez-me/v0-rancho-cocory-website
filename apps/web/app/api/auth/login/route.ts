import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@rancho-cocory/cms-server"

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string
    password?: string
  }

  if (!body.email || !body.password) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 400 })
  }

  const user = await authenticateUser(body.email, body.password)
  if (!user) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 })
  }

  if (user.status === "PENDING") {
    return NextResponse.json(
      { error: "Tu cuenta está pendiente de aprobación" },
      { status: 403 },
    )
  }

  const token = await createSession(user.id)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  })

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    },
  })
}
