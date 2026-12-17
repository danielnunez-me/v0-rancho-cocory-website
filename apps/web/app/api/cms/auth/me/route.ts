import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ensurePageContentInitialized,
  getSessionUser,
  isDatabaseConfigured,
  isValidEditKey,
  SESSION_COOKIE,
  STAFF_ROLES,
} from "@rancho-cocory/cms-server"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const editKey =
    url.searchParams.get("edit_key") ??
    request.headers.get("x-edit-key") ??
    undefined

  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  const hasValidKey = isValidEditKey(editKey)
  const user = await getSessionUser(token)
  const isStaff = !!user && STAFF_ROLES.includes(user.role)

  let dbSynced = false

  if ((hasValidKey || isStaff) && isDatabaseConfigured()) {
    try {
      const { seeded } = await ensurePageContentInitialized()
      if (seeded) {
        dbSynced = true
        console.log("[CMS] Database sync: seeded pageContent/main")
      }
    } catch (error) {
      console.error("[CMS] Database sync failed:", error)
    }
  }

  return NextResponse.json({
    hasValidEditKey: hasValidKey,
    isAuthenticated: isStaff,
    canEdit: (hasValidKey || !process.env.EDIT_KEY) && isStaff,
    dbSynced,
    firebaseSynced: dbSynced,
    user: isStaff
      ? {
          id: user!.id,
          email: user!.email,
          name: user!.name,
          role: user!.role,
        }
      : null,
  })
}
