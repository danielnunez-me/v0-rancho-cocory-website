import { NextResponse } from "next/server"
import {
  createReservation,
  listReservations,
  updateReservation,
} from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status") as
    | "PENDING"
    | "CONFIRMED"
    | "CANCELLED"
    | "COMPLETED"
    | "NO_SHOW"
    | null
  const q = searchParams.get("q") ?? undefined

  const reservations = await listReservations({
    status: status ?? undefined,
    q,
  })

  return NextResponse.json({ reservations })
}

export async function POST(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const reservation = await createReservation({
    guestName: body.guestName,
    guestEmail: body.guestEmail,
    guestPhone: body.guestPhone,
    date: new Date(body.date),
    partySize: body.partySize,
    activity: body.activity,
    amount: body.amount,
    notes: body.notes,
    source: body.source ?? "admin",
    userId: body.userId,
    tourOperatorId: body.tourOperatorId,
    status: body.status,
  })

  return NextResponse.json({ reservation })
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

  const reservation = await updateReservation(body.id, {
    status: body.status,
    date: body.date ? new Date(body.date) : undefined,
    partySize: body.partySize,
    activity: body.activity,
    amount: body.amount,
    notes: body.notes,
    guestName: body.guestName,
    guestEmail: body.guestEmail,
    guestPhone: body.guestPhone,
  })

  return NextResponse.json({ reservation })
}
