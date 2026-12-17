import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  createReservation,
  getPrisma,
  getSessionUser,
  SESSION_COOKIE,
} from "@rancho-cocory/cms-server"

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  const user = await getSessionUser(token)

  if (!user || user.role !== "TOUR_OPERATOR") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (user.status !== "ACTIVE" && user.status !== "APPROVED") {
    return NextResponse.json(
      { error: "Cuenta no activa para reservar" },
      { status: 403 },
    )
  }

  const operator = await getPrisma().tourOperator.findUnique({
    where: { userId: user.id },
  })

  if (!operator) {
    return NextResponse.json({ error: "Operador no encontrado" }, { status: 404 })
  }

  const body = await request.json()
  const reservation = await createReservation({
    guestName: body.guestName || operator.agencyName,
    guestEmail: body.guestEmail || operator.contactEmail || user.email,
    guestPhone: body.guestPhone || operator.contactPhone || undefined,
    date: new Date(body.date),
    partySize: Number(body.partySize) || 1,
    activity: body.activity,
    amount: body.amount ? Number(body.amount) : undefined,
    notes: body.notes,
    source: "tour-operator",
    userId: user.id,
    tourOperatorId: operator.id,
    status: "PENDING",
  })

  return NextResponse.json({ reservation })
}
