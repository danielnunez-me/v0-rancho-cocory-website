import { Hono } from "hono"
import { setCookie, deleteCookie, getCookie } from "hono/cookie"
import {
  authenticateUser,
  createSession,
  deleteSession,
  getSessionUser,
  isValidEditKey,
  SESSION_COOKIE,
  STAFF_ROLES,
} from "@rancho-cocory/cms-server"

export const authRoutes = new Hono()

authRoutes.post("/login", async (c) => {
  const body = await c.req.json<{
    email?: string
    password?: string
    editKey?: string
  }>()
  const editKey =
    body.editKey ?? c.req.header("x-edit-key") ?? c.req.query("edit_key")

  if (!isValidEditKey(editKey)) {
    return c.json({ error: "Invalid edit key" }, 403)
  }

  if (!body.password) {
    return c.json({ error: "Invalid credentials" }, 401)
  }

  const email =
    body.email ?? process.env.ADMIN_EMAIL ?? "admin@ranchococory.com"
  const user = await authenticateUser(email, body.password)

  if (!user || !STAFF_ROLES.includes(user.role)) {
    return c.json({ error: "Invalid credentials" }, 401)
  }

  const token = await createSession(user.id)
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Lax",
    path: "/",
    maxAge: 8 * 60 * 60,
  })

  return c.json({ ok: true, user })
})

authRoutes.post("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) {
    await deleteSession(token)
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" })
  return c.json({ ok: true })
})

authRoutes.get("/me", async (c) => {
  const editKey = c.req.query("edit_key") ?? c.req.header("x-edit-key")
  const token = getCookie(c, SESSION_COOKIE)
  const hasValidKey = isValidEditKey(editKey)
  const user = await getSessionUser(token)
  const isStaff = !!user && STAFF_ROLES.includes(user.role)

  return c.json({
    hasValidEditKey: hasValidKey,
    isAuthenticated: isStaff,
    canEdit: (hasValidKey || !process.env.EDIT_KEY) && isStaff,
    user: isStaff ? user : null,
  })
})
