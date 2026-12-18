import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  getMemberPortal,
  getOperatorPortal,
  getSessionUser,
  SESSION_COOKIE,
} from "@rancho-cocory/cms-server"

export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  const user = await getSessionUser(token)

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (user.role === "MEMBER") {
    const profile = await getMemberPortal(user.id)
    return NextResponse.json({ role: "MEMBER", profile })
  }

  if (user.role === "TOUR_OPERATOR") {
    const profile = await getOperatorPortal(user.id)
    return NextResponse.json({ role: "TOUR_OPERATOR", profile })
  }

  return NextResponse.json(
    { error: "Esta cuenta no tiene portal", role: user.role },
    { status: 403 },
  )
}
