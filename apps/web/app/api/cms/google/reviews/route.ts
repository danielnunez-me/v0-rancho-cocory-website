import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  fetchGoogleReviews,
  getSessionUser,
  SESSION_COOKIE,
  STAFF_ROLES,
} from "@rancho-cocory/cms-server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const forceRefresh = url.searchParams.get("refresh") === "1"

  if (forceRefresh) {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE)?.value
    const user = await getSessionUser(token)
    if (!user || !STAFF_ROLES.includes(user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  const { data, source, minRating } = await fetchGoogleReviews({
    forceRefresh,
  })

  return NextResponse.json({
    ...(data ?? {
      rating: 0,
      userRatingCount: 0,
      displayName: "",
      reviews: [],
    }),
    source,
    minRating,
  })
}
