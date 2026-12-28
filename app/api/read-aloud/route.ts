import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { limited } from "@/lib/limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;

    if (!apiKey || !voiceId) {
      return NextResponse.json(
        { error: "ElevenLabs is not configured yet. Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in Vercel Environment Variables, then redeploy." },
        { status: 501 }
      );
    }

    const owner = await isOwner();
    if (!owner && limited("voice", req, 20, 100)) {
      return NextResponse.json({ error: "The demo's voice limit is used up for this hour." }, { status: 429 });
    }

    const body = await req.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json({ error: "There is no text to read aloud." }, { status: 400 });
    }

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: text.slice(0, owner ? 4500 : 700),
        model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.42,
          similarity_boost: 0.78,
          style: 0.25,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      let message = "ElevenLabs could not generate audio. Check your API key, voice ID and plan limits.";
      try {
        const parsed = JSON.parse(details);
        message = parsed.detail?.message || parsed.detail?.status || parsed.message || message;
      } catch {
        if (details) message = details.slice(0, 500);
      }
      console.error("read-aloud failed:", response.status, message);
      return NextResponse.json({ error: owner ? `ElevenLabs error (${response.status}): ${message}` : "The voice is unavailable right now." }, { status: 502 });
    }

    return new Response(await response.arrayBuffer(), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "Content-Disposition": "inline; filename=career-buddy-voice.mp3"
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown text-to-speech error.";
    return NextResponse.json({ error: `Text-to-speech request failed: ${message}` }, { status: 500 });
  }
}
