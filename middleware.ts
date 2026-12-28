import { NextRequest, NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/auth";

// With no APP_PASSWORD set, private pages stay locked.
export async function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  const cookie = req.cookies.get(COOKIE)?.value;
  if (password && cookie === (await sessionToken(password))) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

// The front page is a public demo. Only these need the password.
export const config = { matcher: ["/me/:path*", "/buddy/:path*", "/api/coach", "/api/read-aloud", "/api/tailor", "/api/job-from-url"] };
