import { randomBytes } from "node:crypto"
import bcrypt from "bcryptjs"
import type { Role, User } from "@prisma/client"
import { getPrisma, isDatabaseConfigured } from "./db"

const SESSION_COOKIE = "cms_session"
const SESSION_HOURS = 8

export { SESSION_COOKIE }

export const STAFF_ROLES: Role[] = ["ADMIN", "EDITOR"]
export const PORTAL_ROLES: Role[] = ["MEMBER", "TOUR_OPERATOR"]

export type SessionUser = Pick<
  User,
  "id" | "email" | "name" | "phone" | "role" | "status"
>

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPasswordAgainstHash(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/** @deprecated Prefer user-based login. Kept for one-time bootstrap seed. */
export function getAdminPasswordHash(): string {
  const password = process.env.ADMIN_PASSWORD ?? "admin123"
  if (password.startsWith("$2")) {
    return password
  }
  return bcrypt.hashSync(password, 10)
}

/** @deprecated Prefer authenticateUser. */
export async function verifyPassword(password: string): Promise<boolean> {
  const envPassword = process.env.ADMIN_PASSWORD ?? "admin123"
  if (envPassword.startsWith("$2")) {
    return bcrypt.compare(password, envPassword)
  }
  return password === envPassword
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<SessionUser | null> {
  if (!isDatabaseConfigured()) return null

  const user = await getPrisma().user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })

  if (!user || user.deletedAt) return null
  if (user.status === "SUSPENDED") return null

  const ok = await verifyPasswordAgainstHash(password, user.passwordHash)
  if (!ok) return null

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    status: user.status,
  }
}

export async function createSession(userId: string): Promise<string> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured")
  }

  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000)

  await getPrisma().session.create({
    data: { token, userId, expiresAt },
  })

  return token
}

export async function validateSession(
  token: string | undefined,
): Promise<boolean> {
  const user = await getSessionUser(token)
  return user !== null
}

export async function getSessionUser(
  token: string | undefined,
): Promise<SessionUser | null> {
  if (!token || !isDatabaseConfigured()) return null

  const session = await getPrisma().session.findUnique({
    where: { token },
    include: { user: true },
  })

  if (!session) return null

  if (session.expiresAt < new Date()) {
    await getPrisma().session.delete({ where: { token } }).catch(() => undefined)
    return null
  }

  if (session.user.deletedAt) return null
  if (session.user.status === "SUSPENDED") return null

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    phone: session.user.phone,
    role: session.user.role,
    status: session.user.status,
  }
}

export async function requireStaff(
  token: string | undefined,
  roles: Role[] = STAFF_ROLES,
): Promise<SessionUser | null> {
  const user = await getSessionUser(token)
  if (!user) return null
  if (!roles.includes(user.role)) return null
  return user
}

export async function deleteSession(token: string): Promise<void> {
  await getPrisma()
    .session.delete({ where: { token } })
    .catch(() => undefined)
}

/** Legacy edit-key gate (optional; admin panel uses role auth). */
export function isValidEditKey(editKey: string | undefined): boolean {
  const expected = process.env.EDIT_KEY
  if (!expected) {
    // Without EDIT_KEY, authenticated staff can edit without the URL gate.
    return true
  }
  return !!editKey && editKey === expected
}

export const SESSION_MAX_AGE_SECONDS = SESSION_HOURS * 60 * 60
