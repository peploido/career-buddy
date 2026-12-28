import { NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const password = process.env.APP_PASSWORD;
  if (!password || form.get("password") !== password) {
    await new Promise(r => setTimeout(r, 1000)); // slows down guessing
    return NextResponse.redirect(new URL(password ? "/login?error=wrong" : "/login?error=unset", req.url), 303);
  }
  const res = NextResponse.redirect(new URL("/me", req.url), 303);
  res.cookies.set(COOKIE, await sessionToken(password), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
