import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { importJob } from "@/lib/importJob";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await isOwner())) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { url = "" } = await req.json().catch(() => ({}));
  let link: URL;
  try { link = new URL(String(url).trim()); if (!/^https?:$/.test(link.protocol)) throw 0; } catch { return NextResponse.json({ error: "Paste the full link, starting with https://" }, { status: 400 }); }
  const found = await importJob(link.href).catch(() => null);
  return found ? NextResponse.json(found) : NextResponse.json({ error: "This page could not be read. Add the details below instead.", manual: true }, { status: 422 });
}
