import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { KASIA_PROFILE, SYSTEM_PROMPT } from "@/lib/prompts";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is missing. Add it to .env.local locally or to Vercel Environment Variables after deployment." }, { status: 500 });
    }

    const body = await req.json();
    const {
      action, candidateName, identity, cvText, linkedin, jobUrl, jobText, jobTitle,
      stage, mode, mockFocus, customFocus, messages
    } = body;

    const profile = [
      identity === "kasia" ? KASIA_PROFILE : `Candidate name: ${candidateName || "Candidate"}.`,
      cvText ? `UPLOADED CV / PROFILE NOTES:\n${String(cvText).slice(0, 18000)}` : "No CV text supplied.",
      linkedin ? `LinkedIn URL (not independently verified): ${linkedin}` : ""
    ].filter(Boolean).join("\n\n");

    const job = [
      jobTitle ? `Role title: ${jobTitle}` : "",
      jobUrl ? `Job posting URL: ${jobUrl}` : "",
      jobText ? `JOB DESCRIPTION:\n${String(jobText).slice(0, 14000)}` : ""
    ].filter(Boolean).join("\n\n");

    const modeNames: Record<string, string> = {
      pep: "Sweet Pep Talk", hardcore: "Hardcore Motivation", mock: "Mock Interview", calm: "Calm & Reset"
    };
    const context = `CANDIDATE:\n${profile}\n\nTARGET ROLE:\n${job || "The candidate has not provided the job description yet."}\n\nINTERVIEW STAGE: ${stage || "Not specified"}\nCOACHING MODE: ${modeNames[mode] || mode}\nMOCK INTERVIEW FOCUS: ${(mockFocus || []).join(", ") || "Use your judgement"}\nADDITIONAL REQUEST: ${customFocus || "None"}\n\n${action === "start" ? "Start the session. Acknowledge the role and interview stage if known. Be specific and immediately useful. In Mock Interview mode, ask one relevant opening question and wait." : "Continue the conversation, keeping all context and the selected coaching mode in mind."}`;

    const history = action === "message" && Array.isArray(messages)
      ? messages.slice(-16).map((m: { role: string; content: string }) => ({
          role: m.role === "assistant" ? "model" as const : "user" as const,
          parts: [{ text: String(m.content).slice(0, 5000) }]
        }))
      : [{ role: "user" as const, parts: [{ text: "Please begin my coaching session." }] }];

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: history,
      config: {
        systemInstruction: `${SYSTEM_PROMPT}\n\nSESSION CONTEXT:\n${context}`,
        temperature: mode === "mock" ? 0.55 : 0.85,
        maxOutputTokens: 900
      }
    });

    return NextResponse.json({ reply: response.text || "I'm here. Let's get you ready." });
  } catch (error) {
    console.error("Career Buddy Gemini API error:", error);
    const message = error instanceof Error ? error.message : "Unknown Gemini API error";
    return NextResponse.json({ error: `Gemini could not complete the request. Check your API key, model access and quota. Details: ${message.slice(0, 260)}` }, { status: 500 });
  }
}
