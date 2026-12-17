import { NextResponse } from "next/server"
import { listMessages, markMessageRead } from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const unreadOnly = new URL(request.url).searchParams.get("unread") === "1"
  const messages = await listMessages(unreadOnly)
  return NextResponse.json({ messages })
}

export async function PATCH(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  if (!body.id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 })
  }

  const message = await markMessageRead(body.id)
  return NextResponse.json({ message })
}
