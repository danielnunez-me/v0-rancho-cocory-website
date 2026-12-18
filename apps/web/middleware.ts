import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  LOCALE_PARAM,
  resolveLocale,
} from "@rancho-cocory/shared"

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function middleware(request: NextRequest) {
  const hasEditKey = request.nextUrl.searchParams.has("edit_key")
  const langParam = request.nextUrl.searchParams.get(LOCALE_PARAM)
  const acceptLanguage = request.headers.get("accept-language")
  const preference = request.cookies.get(LOCALE_COOKIE)?.value

  const locale = hasEditKey
    ? DEFAULT_LOCALE
    : resolveLocale({ langParam, preference, acceptLanguage })

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(LOCALE_HEADER, locale)

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  // Persist explicit ?lang= choice as cookie override
  if (langParam && !hasEditKey) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: COOKIE_MAX_AGE,
      sameSite: "lax",
    })
  }

  return response
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
}
