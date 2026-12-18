import { NextResponse } from "next/server"
import { createMessage } from "@rancho-cocory/cms-server"

export async function POST(request: Request) {
  const body = await request.json()
  if (!body.name || !body.email || !body.body) {
    return NextResponse.json({ error: "Datos incompletos" }, { status: 400 })
  }

  const message = await createMessage({
    name: String(body.name).slice(0, 120),
    email: String(body.email).slice(0, 200),
    phone: body.phone ? String(body.phone).slice(0, 40) : undefined,
    subject: body.subject ? String(body.subject).slice(0, 200) : undefined,
    body: String(body.body).slice(0, 5000),
  })

  return NextResponse.json({ ok: true, id: message.id })
}
