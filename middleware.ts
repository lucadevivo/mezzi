import { NextRequest, NextResponse } from "next/server"

export function middleware(req: NextRequest) {
  // Blocca la registrazione via HTTP — solo le server action interne
  // con il secret possono creare account
  if (
    req.method === "POST" &&
    req.nextUrl.pathname === "/api/auth/sign-up/email"
  ) {
    const secret = req.headers.get("x-signup-secret")
    if (!secret || secret !== process.env.SIGNUP_SECRET) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
  }
  return NextResponse.next()
}

export const config = {
  matcher: "/api/auth/sign-up/email",
}
