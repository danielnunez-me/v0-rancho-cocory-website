import { NextResponse } from "next/server"
import {
  deleteNotice,
  listNotices,
  upsertNotice,
} from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET() {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const notices = await listNotices()
  return NextResponse.json({ notices })
}

export async function POST(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const notice = await upsertNotice({
    id: body.id,
    title: body.title,
    body: body.body,
    startsAt: body.startsAt ? new Date(body.startsAt) : null,
    endsAt: body.endsAt ? new Date(body.endsAt) : null,
    isHoliday: body.isHoliday,
    active: body.active,
  })

  return NextResponse.json({ notice })
}

export async function DELETE(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const id = new URL(request.url).searchParams.get("id")
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 })
  }

  await deleteNotice(id)
  return NextResponse.json({ ok: true })
}
