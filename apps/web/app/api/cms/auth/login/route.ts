import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  authenticateUser,
  createSession,
  getPrisma,
  isValidEditKey,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  STAFF_ROLES,
  verifyPassword,
} from "@rancho-cocory/cms-server"

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string
    password?: string
    editKey?: string
  }

  const url = new URL(request.url)
  const editKey =
    body.editKey ??
    request.headers.get("x-edit-key") ??
    url.searchParams.get("edit_key")

  if (!isValidEditKey(editKey ?? undefined)) {
    return NextResponse.json({ error: "Invalid edit key" }, { status: 403 })
  }

  if (!body.password) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
  }

  let user = null

  if (body.email) {
    user = await authenticateUser(body.email, body.password)
  } else {
    // Legacy inline editor: password-only against seeded ADMIN
    const adminEmail = (
      process.env.ADMIN_EMAIL ?? "admin@ranchococory.com"
    ).toLowerCase()
    user = await authenticateUser(adminEmail, body.password)

    if (!user && (await verifyPassword(body.password))) {
      const fallback = await getPrisma().user.findFirst({
        where: { role: "ADMIN", status: "ACTIVE" },
      })
      if (fallback) {
        user = {
          id: fallback.id,
          email: fallback.email,
          name: fallback.name,
          phone: fallback.phone,
          role: fallback.role,
          status: fallback.status,
        }
      }
    }
  }

  if (!user || !STAFF_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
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
    },
  })
}
