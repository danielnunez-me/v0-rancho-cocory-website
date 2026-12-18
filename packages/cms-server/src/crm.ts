import { randomBytes } from "node:crypto"
import type {
  AccountStatus,
  MembershipPlan,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ReservationStatus,
  Role,
} from "@prisma/client"
import { getPrisma } from "./db"
import { hashPassword } from "./auth"

const DEFAULT_MEMBER_BENEFITS = [
  "Descuento en entrada general",
  "Acceso prioritario en temporada alta",
  "Hasta 2 invitados con tarifa preferencial",
]

const DEFAULT_NET_RATES = {
  entradaAdulto: 280,
  entradaNino: 180,
  buggy: null as number | null,
  paintball: null as number | null,
}

function generateMemberCode(): string {
  return `RC-${randomBytes(4).toString("hex").toUpperCase()}`
}

export async function listCrmUsers(filters?: {
  role?: Role
  status?: AccountStatus
  q?: string
  includeDeleted?: boolean
}) {
  const where: Prisma.UserWhereInput = {}
  if (!filters?.includeDeleted) where.deletedAt = null
  if (filters?.role) where.role = filters.role
  if (filters?.status) where.status = filters.status
  if (filters?.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
      { phone: { contains: filters.q, mode: "insensitive" } },
      { tourOperator: { agencyName: { contains: filters.q, mode: "insensitive" } } },
      { membership: { memberCode: { contains: filters.q, mode: "insensitive" } } },
    ]
  }

  return getPrisma().user.findMany({
    where,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      status: true,
      notes: true,
      deletedAt: true,
      createdAt: true,
      updatedAt: true,
      membership: {
        include: { visits: { orderBy: { visitedAt: "desc" }, take: 10 } },
      },
      tourOperator: true,
      reservations: {
        where: { deletedAt: null },
        orderBy: { date: "desc" },
        take: 20,
      },
      payments: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
    orderBy: { updatedAt: "desc" },
  })
}

export async function softDeleteCrmUser(id: string) {
  return getPrisma().user.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}

export async function restoreCrmUser(id: string) {
  return getPrisma().user.update({
    where: { id },
    data: { deletedAt: null },
  })
}

export async function getCrmUser(id: string) {
  return getPrisma().user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      status: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      membership: { include: { visits: { orderBy: { visitedAt: "desc" } } } },
      tourOperator: { include: { reservations: { orderBy: { date: "desc" } } } },
      reservations: { orderBy: { date: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  })
}

export async function createPortalUser(input: {
  email: string
  password: string
  name: string
  phone?: string
  role: "MEMBER" | "TOUR_OPERATOR"
  agencyName?: string
  status?: AccountStatus
  notes?: string
}) {
  const passwordHash = await hashPassword(input.password)
  const status = input.status ?? "PENDING"

  return getPrisma().$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email.toLowerCase().trim(),
        passwordHash,
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        role: input.role,
        status,
        notes: input.notes ?? "",
      },
    })

    if (input.role === "MEMBER") {
      const renewsAt = new Date()
      renewsAt.setFullYear(renewsAt.getFullYear() + 1)
      await tx.membership.create({
        data: {
          userId: user.id,
          plan: "ANNUAL",
          memberCode: generateMemberCode(),
          benefits: DEFAULT_MEMBER_BENEFITS,
          startsAt: status === "ACTIVE" ? new Date() : null,
          renewsAt: status === "ACTIVE" ? renewsAt : null,
          status,
        },
      })
    }

    if (input.role === "TOUR_OPERATOR") {
      await tx.tourOperator.create({
        data: {
          userId: user.id,
          agencyName: input.agencyName?.trim() || input.name.trim(),
          commissionPercent: 15,
          netRates: DEFAULT_NET_RATES,
          contactEmail: input.email.toLowerCase().trim(),
          contactPhone: input.phone?.trim() || null,
          status,
        },
      })
    }

    return tx.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        membership: true,
        tourOperator: true,
      },
    })
  })
}

export async function updateCrmUser(
  id: string,
  data: {
    name?: string
    phone?: string | null
    status?: AccountStatus
    notes?: string
    membership?: {
      plan?: MembershipPlan
      benefits?: string[]
      status?: AccountStatus
      renewsAt?: Date | null
      startsAt?: Date | null
    }
    tourOperator?: {
      agencyName?: string
      commissionPercent?: number
      netRates?: Prisma.InputJsonValue
      contactEmail?: string | null
      contactPhone?: string | null
      status?: AccountStatus
    }
  },
) {
  return getPrisma().$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        name: data.name,
        phone: data.phone,
        status: data.status,
        notes: data.notes,
      },
    })

    if (data.membership) {
      await tx.membership.updateMany({
        where: { userId: id },
        data: {
          plan: data.membership.plan,
          benefits: data.membership.benefits,
          status: data.membership.status ?? data.status,
          renewsAt: data.membership.renewsAt,
          startsAt: data.membership.startsAt,
        },
      })
    }

    if (data.tourOperator) {
      await tx.tourOperator.updateMany({
        where: { userId: id },
        data: {
          agencyName: data.tourOperator.agencyName,
          commissionPercent: data.tourOperator.commissionPercent,
          netRates: data.tourOperator.netRates,
          contactEmail: data.tourOperator.contactEmail,
          contactPhone: data.tourOperator.contactPhone,
          status: data.tourOperator.status ?? data.status,
        },
      })
    }

    return getCrmUser(id)
  })
}

export async function listReservations(filters?: {
  status?: ReservationStatus
  from?: Date
  to?: Date
  q?: string
  includeDeleted?: boolean
}) {
  const where: Prisma.ReservationWhereInput = {}
  if (filters?.status) where.status = filters.status
  if (filters?.from || filters?.to) {
    where.date = {}
    if (filters.from) where.date.gte = filters.from
    if (filters.to) where.date.lte = filters.to
  }
  if (filters?.q) {
    where.OR = [
      { guestName: { contains: filters.q, mode: "insensitive" } },
      { guestEmail: { contains: filters.q, mode: "insensitive" } },
      { guestPhone: { contains: filters.q, mode: "insensitive" } },
      { activity: { contains: filters.q, mode: "insensitive" } },
    ]
  }

  if (!filters?.includeDeleted) {
    where.deletedAt = null
  }

  return getPrisma().reservation.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      tourOperator: { select: { id: true, agencyName: true } },
    },
    orderBy: { date: "desc" },
  })
}

export async function createReservation(input: {
  guestName: string
  guestEmail?: string
  guestPhone?: string
  date: Date
  partySize?: number
  activity?: string
  amount?: number
  notes?: string
  source?: string
  userId?: string
  tourOperatorId?: string
  status?: ReservationStatus
}) {
  return getPrisma().reservation.create({
    data: {
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      guestPhone: input.guestPhone,
      date: input.date,
      partySize: input.partySize ?? 1,
      activity: input.activity,
      amount: input.amount,
      notes: input.notes ?? "",
      source: input.source ?? "web",
      userId: input.userId,
      tourOperatorId: input.tourOperatorId,
      status: input.status ?? "PENDING",
    },
  })
}

export async function updateReservation(
  id: string,
  data: Partial<{
    status: ReservationStatus
    date: Date
    partySize: number
    activity: string
    amount: number
    notes: string
    guestName: string
    guestEmail: string
    guestPhone: string
  }>,
) {
  return getPrisma().reservation.update({ where: { id }, data })
}

export async function softDeleteReservation(id: string) {
  return getPrisma().reservation.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}

export async function restoreReservation(id: string) {
  return getPrisma().reservation.update({
    where: { id },
    data: { deletedAt: null },
  })
}

export async function listMessages(
  unreadOnly = false,
  options?: { includeDeleted?: boolean },
) {
  const where: Prisma.ContactMessageWhereInput = {}
  if (!options?.includeDeleted) where.deletedAt = null
  if (unreadOnly) where.readAt = null

  return getPrisma().contactMessage.findMany({
    where,
    orderBy: { createdAt: "desc" },
  })
}

export async function createMessage(input: {
  name: string
  email: string
  phone?: string
  subject?: string
  body: string
}) {
  return getPrisma().contactMessage.create({ data: input })
}

export async function markMessageRead(id: string) {
  return getPrisma().contactMessage.update({
    where: { id },
    data: { readAt: new Date() },
  })
}

export async function softDeleteMessage(id: string) {
  return getPrisma().contactMessage.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}

export async function restoreMessage(id: string) {
  return getPrisma().contactMessage.update({
    where: { id },
    data: { deletedAt: null },
  })
}

export async function listNotices(options?: { includeDeleted?: boolean }) {
  return getPrisma().siteNotice.findMany({
    where: options?.includeDeleted ? undefined : { deletedAt: null },
    orderBy: { updatedAt: "desc" },
  })
}

export async function listActiveNotices(now = new Date()) {
  return getPrisma().siteNotice.findMany({
    where: {
      deletedAt: null,
      active: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { updatedAt: "desc" },
  })
}

export async function upsertNotice(input: {
  id?: string
  title: string
  body: string
  startsAt?: Date | null
  endsAt?: Date | null
  isHoliday?: boolean
  active?: boolean
}) {
  if (input.id) {
    return getPrisma().siteNotice.update({
      where: { id: input.id },
      data: {
        title: input.title,
        body: input.body,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        isHoliday: input.isHoliday ?? false,
        active: input.active ?? true,
      },
    })
  }

  return getPrisma().siteNotice.create({
    data: {
      title: input.title,
      body: input.body,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      isHoliday: input.isHoliday ?? false,
      active: input.active ?? true,
    },
  })
}

export async function deleteNotice(id: string) {
  return getPrisma().siteNotice.update({
    where: { id },
    data: { deletedAt: new Date(), active: false },
  })
}

export async function restoreNotice(id: string) {
  return getPrisma().siteNotice.update({
    where: { id },
    data: { deletedAt: null },
  })
}

export async function createPayment(input: {
  userId: string
  amount: number
  method?: PaymentMethod
  status?: PaymentStatus
  period?: string
  notes?: string
  paidAt?: Date
}) {
  return getPrisma().payment.create({
    data: {
      userId: input.userId,
      amount: input.amount,
      method: input.method ?? "OTHER",
      status: input.status ?? "PENDING",
      period: input.period,
      notes: input.notes ?? "",
      paidAt: input.paidAt,
    },
  })
}

export async function getMemberPortal(userId: string) {
  return getPrisma().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      status: true,
      membership: {
        include: { visits: { orderBy: { visitedAt: "desc" }, take: 50 } },
      },
      reservations: { orderBy: { date: "desc" }, take: 50 },
      payments: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  })
}

export async function getOperatorPortal(userId: string) {
  return getPrisma().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      status: true,
      tourOperator: {
        include: {
          reservations: { orderBy: { date: "desc" }, take: 100 },
        },
      },
      payments: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  })
}

export async function recordVisit(membershipId: string, notes?: string) {
  return getPrisma().visit.create({
    data: { membershipId, notes },
  })
}

export { DEFAULT_MEMBER_BENEFITS, DEFAULT_NET_RATES }
