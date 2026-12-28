import { cookies } from "next/headers";
export const COOKIE = "cb_session";

/** Session token derived from the password, so changing APP_PASSWORD signs everyone out. */
export async function sessionToken(password: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("career-buddy-session-v1"));
  return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, "0")).join("");
}

export async function isOwner() {
  const password = process.env.APP_PASSWORD;
  return !!password && (await cookies()).get(COOKIE)?.value === (await sessionToken(password));
}
