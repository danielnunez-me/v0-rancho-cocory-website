import { NextResponse } from "next/server"
import {
  getPageContent,
  listLocalMediaFiles,
  syncLocalMediaToLibrary,
} from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET() {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [local, content] = await Promise.all([
    listLocalMediaFiles(),
    getPageContent(),
  ])

  return NextResponse.json({
    local,
    library: content.mediaLibrary,
    deleted: content.mediaLibrary.filter((item) => Boolean(item.deletedAt)),
  })
}

export async function POST(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string }
  if (body.action === "sync") {
    const result = await syncLocalMediaToLibrary()
    return NextResponse.json(result)
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 })
}
