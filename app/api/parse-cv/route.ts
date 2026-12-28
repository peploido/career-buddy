import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import mammoth from "mammoth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Please choose a CV file." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Please keep your CV under 5 MB." }, { status: 413 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const name = file.name.toLowerCase();
    let text = "";
    if (name.endsWith(".pdf")) {
      text = (await extractText(new Uint8Array(buffer), { mergePages: false })).text.join("\n");
    } else if (name.endsWith(".docx")) {
      const parsed = await mammoth.extractRawText({ buffer });
      text = parsed.value;
    } else if (name.endsWith(".txt")) {
      text = buffer.toString("utf8");
    } else {
      return NextResponse.json({ error: "Supported formats: PDF, DOCX and TXT." }, { status: 400 });
    }
    if (!text.trim()) return NextResponse.json({ error: "I couldn't extract text. If this is a scanned PDF, please paste the CV text instead." }, { status: 422 });
    return NextResponse.json({ text: text.slice(0, 18000) });
  } catch (error) {
    console.error("CV parsing failed:", error);
    return NextResponse.json({ error: "CV parsing failed. Try a DOCX or text-based PDF." }, { status: 500 });
  }
}