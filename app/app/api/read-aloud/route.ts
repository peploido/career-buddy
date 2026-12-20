import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    if (!process.env.ELEVENLABS_API_KEY || !process.env.ELEVENLABS_VOICE_ID) {
      return NextResponse.json({ error: "ElevenLabs is not configured. Use browser speech instead." }, { status: 501 });
    }
    const { text } = await req.json();
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}`, {
      method: "POST",
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json", "Accept": "audio/mpeg" },
      body: JSON.stringify({ text: String(text).slice(0, 4000), model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.48, similarity_boost: 0.75 } })
    });
    if (!response.ok) return NextResponse.json({ error: "ElevenLabs could not generate audio. Check your API key, voice ID and plan limits." }, { status: 502 });
    return new Response(await response.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Text-to-speech request failed." }, { status: 500 });
  }
}