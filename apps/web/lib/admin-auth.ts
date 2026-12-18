import { cookies } from "next/headers"
import {
  requireStaff,
  SESSION_COOKIE,
  STAFF_ROLES,
  type SessionUser,
} from "@rancho-cocory/cms-server"

export async function getStaffUser(
  roles: SessionUser["role"][] = STAFF_ROLES,
): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  return requireStaff(token, roles)
}
