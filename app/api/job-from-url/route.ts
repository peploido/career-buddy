import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid URL");
    const response = await fetch(parsed.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 CareerBuddy/1.0" },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return NextResponse.json({ error: "This job page blocked access. Please paste the job description manually." }, { status: 422 });
    const html = await response.text();
    const $ = cheerio.load(html);
    $("script, style, nav, footer, header, noscript, iframe").remove();
    const title = $("h1").first().text().trim() || $("title").text().trim();
    const text = $("main").text() || $("article").text() || $("body").text();
    const clean = text.replace(/\s+/g, " ").trim().slice(0, 14000);
    if (clean.length < 300) return NextResponse.json({ error: "Not enough readable text was found. Please paste the job description manually." }, { status: 422 });
    return NextResponse.json({ title, text: clean });
  } catch {
    return NextResponse.json({ error: "Could not fetch this URL. Some job sites block automated access. Please paste the job description instead." }, { status: 400 });
  }
}