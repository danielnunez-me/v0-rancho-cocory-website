import { NextResponse } from "next/server"
import {
  listMessages,
  markMessageRead,
  restoreMessage,
  softDeleteMessage,
} from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const unreadOnly = params.get("unread") === "1"
  const includeDeleted = params.get("includeDeleted") === "1"
  const messages = await listMessages(unreadOnly, { includeDeleted })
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

  if (body.action === "restore") {
    const message = await restoreMessage(body.id)
    return NextResponse.json({ message })
  }

  const message = await markMessageRead(body.id)
  return NextResponse.json({ message })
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

  await softDeleteMessage(id)
  return NextResponse.json({ ok: true })
}
