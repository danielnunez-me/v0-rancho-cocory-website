import { NextResponse } from "next/server"
import {
  createPortalUser,
  listCrmUsers,
  restoreCrmUser,
  softDeleteCrmUser,
  updateCrmUser,
} from "@rancho-cocory/cms-server"
import { getStaffUser } from "@/lib/admin-auth"

export async function GET(request: Request) {
  const staff = await getStaffUser()
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const role = searchParams.get("role") as
    | "MEMBER"
    | "TOUR_OPERATOR"
    | "ADMIN"
    | "EDITOR"
    | null
  const status = searchParams.get("status") as
    | "PENDING"
    | "APPROVED"
    | "ACTIVE"
    | "SUSPENDED"
    | null
  const q = searchParams.get("q") ?? undefined
  const includeDeleted = searchParams.get("includeDeleted") === "1"

  const users = await listCrmUsers({
    role: role ?? undefined,
    status: status ?? undefined,
    q,
    includeDeleted,
  })

  return NextResponse.json({ users })
}

export async function POST(request: Request) {
  const staff = await getStaffUser(["ADMIN"])
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  try {
    const user = await createPortalUser({
      email: body.email,
      password: body.password || "changeme123",
      name: body.name,
      phone: body.phone,
      role: body.role,
      agencyName: body.agencyName,
      status: body.status ?? "PENDING",
      notes: body.notes,
    })
    return NextResponse.json({ user })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: "No se pudo crear" }, { status: 400 })
  }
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
    await restoreCrmUser(body.id)
    const users = await listCrmUsers({ includeDeleted: true })
    const user = users.find((item) => item.id === body.id) ?? null
    return NextResponse.json({ user })
  }

  const user = await updateCrmUser(body.id, {
    name: body.name,
    phone: body.phone,
    status: body.status,
    notes: body.notes,
    membership: body.membership,
    tourOperator: body.tourOperator,
  })

  return NextResponse.json({ user })
}

export async function DELETE(request: Request) {
  const staff = await getStaffUser(["ADMIN"])
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const id = new URL(request.url).searchParams.get("id")
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 })
  }

  await softDeleteCrmUser(id)
  return NextResponse.json({ ok: true })
}
