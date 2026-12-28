"use client";
import { useEffect, useRef, useState } from "react";
import type { Card } from "./store";

type Message = { role: "user" | "assistant"; content: string };
const MODES = [["mock", "Mock interview"], ["pep", "Pep talk"], ["hardcore", "Hardcore motivation"], ["calm", "Calm and reset"]];
const STAGES = ["Recruiter screening", "Hiring manager", "Product and engineering", "Leadership", "Final interview"];
const BARS = 40;

export default function Buddy({ demo, cv, cards, initial }: { demo: boolean; cv: string; cards: Card[]; initial: string }) {
  const [jobId, setJobId] = useState(initial);
  const [mode, setMode] = useState("mock");
  const [stage, setStage] = useState(STAGES[0]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [error, setError] = useState("");
  const bars = useRef<HTMLDivElement>(null);
  const mic = useRef<{ stop: () => void } | null>(null);
  const audio = useRef<AudioBufferSourceNode | null>(null);
  const output = useRef<AudioContext | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const turn = useRef(0);

  function quiet() {
    turn.current++;
    try { audio.current?.stop(); } catch {}
    audio.current = null;
  }
  useEffect(() => { alive.current = true; return () => { alive.current = false; mic.current?.stop(); quiet(); }; }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages, status]);

  // Browsers only allow sound that was switched on by a click, so every button that leads to speech calls this.
  function unlock() {
    output.current ||= new AudioContext();
    output.current.resume();
  }

  async function speak(text: string) {
    const id = ++turn.current;
    setStatus("speaking");
    try {
      const res = await fetch("/api/read-aloud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      const ctx = output.current!;
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      if (turn.current !== id || !alive.current) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => { if (turn.current === id && alive.current) setStatus("idle"); };
      audio.current = source;
      source.start();
    } catch (e) {
      if (turn.current !== id || !alive.current) return;
      setError((e as Error).message || "The voice did not play. Read Buddy's answer below.");
      setStatus("idle");
    }
  }

  async function ask(history: Message[]) {
    setStatus("thinking"); setError("");
    const card = cards.find(c => c.id === jobId);
    try {
      const res = await fetch("/api/buddy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history, mode, stage, cv, job: card && { title: card.title, company: card.company, text: card.text } }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!alive.current) return;
      setMessages([...history, { role: "assistant", content: data.reply }]);
      speak(data.reply);
    } catch (e) { setError((e as Error).message || "Buddy could not answer."); setStatus("idle"); }
  }

  async function listen() {
    quiet(); setError("");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setError("I can't hear you. Allow the microphone in your browser, or type your answer."); setStatus("idle"); return; }
    if (!alive.current) return stream.getTracks().forEach(t => t.stop());

    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const history = Array(BARS).fill(0);
    let frame = 0, last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 50) return;
      last = now;
      analyser.getByteTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / samples.length);
      history.push(Math.min(1, rms * 5)); history.shift();
      Array.from(bars.current?.children || []).forEach((b, i) => ((b as HTMLElement).style.height = `${6 + history[i] * 94}%`));
      bars.current?.parentElement?.style.setProperty("--level", String(history[BARS - 1]));
    };
    frame = requestAnimationFrame(draw);

    /* eslint-disable @typescript-eslint/no-explicit-any */
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    let recognition: any = null;
    let active = true;
    if (Recognition) {
      recognition = new Recognition();
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;
      const before = draft.trim();
      let kept = before;
      let current = before;
      recognition.onresult = (e: any) => {
        const heard = Array.from(e.results as ArrayLike<any>).map(r => r[0].transcript).join(" ");
        current = `${kept} ${heard}`.trim();
        setDraft(current);
      };
      // Browsers end recognition after a pause; keep going until the user stops.
      recognition.onend = () => { kept = current; if (active) try { recognition.start(); } catch {} };
      recognition.onerror = (e: any) => { if (e.error !== "no-speech" && e.error !== "aborted") { active = false; setError("Speech-to-text stopped. You can type the rest."); } };
      recognition.start();
    } else setError("This browser can't turn speech into text. Use Chrome or Safari, or type your answer.");

    mic.current = {
      stop: () => {
        active = false;
        recognition?.abort();
        cancelAnimationFrame(frame);
        stream.getTracks().forEach(t => t.stop());
        ctx.close();
        mic.current = null;
      },
    };
    setStatus("listening");
  }

  function send() {
    const text = draft.trim();
    mic.current?.stop();
    if (!text) return setStatus("idle");
    quiet(); unlock();
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next); setDraft("");
    ask(next);
  }

  const label = { idle: messages.length ? "Your turn" : "Ready when you are", listening: "Listening to you", thinking: "Buddy is thinking", speaking: "Buddy is speaking" }[status];

  return (
    <section className="buddy">
      <header>
        <h1>Interview Buddy</h1>
        <p>{demo ? "Talk to the coach." : "Talk to your coach."}</p>
        <div className="tools">
          <select aria-label="Job to practise for" value={jobId} onChange={e => setJobId(e.target.value)}><option value="">Any senior product role</option>{cards.map(c => <option key={c.id} value={c.id}>{c.company}: {c.title}</option>)}</select>
          <select aria-label="Mode" value={mode} onChange={e => setMode(e.target.value)}>{MODES.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          <select aria-label="Interview stage" value={stage} onChange={e => setStage(e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</select>
        </div>
      </header>

      <div className="stage" data-status={status}>
        <div className="orb" aria-hidden="true" />
        <div className="wave" ref={bars} aria-hidden="true">{Array.from({ length: BARS }, (_, i) => <span key={i} />)}</div>
        <p role="status">{label}</p>
        <div className="actions">
          {!messages.length && <button className="btn primary" disabled={status !== "idle"} onClick={() => { unlock(); ask([]); }}>Start session</button>}
          {messages.length > 0 && status !== "listening" && <button className="btn primary" disabled={status === "thinking"} onClick={listen}>Answer with your voice</button>}
          {status === "listening" && <button className="btn primary" onClick={send}>Stop and send</button>}
          {status === "speaking" && <button className="btn" onClick={() => { quiet(); setStatus("idle"); }}>Stop the voice</button>}
          {!messages.length && status !== "listening" && <button className="btn" onClick={listen}>Test my microphone</button>}
          {messages.length > 0 && <button className="btn" onClick={() => { mic.current?.stop(); quiet(); setMessages([]); setDraft(""); setStatus("idle"); }}>New session</button>}
        </div>
      </div>

      {error && <p role="alert">{error}</p>}
      {(messages.length > 0 || draft || status === "listening") && <form onSubmit={e => { e.preventDefault(); send(); }}>
        <textarea aria-label="Your answer" placeholder="Your words appear here. You can also type." value={draft} onChange={e => setDraft(e.target.value)} />
        <button className="btn" disabled={!draft.trim() || status === "thinking"}>Send</button>
      </form>}
      <ol className="chat">{messages.map((m, i) => <li key={i} className={m.role}><strong>{m.role === "user" ? "You" : "Buddy"}</strong>{m.content}{m.role === "assistant" && <button onClick={() => { mic.current?.stop(); quiet(); unlock(); speak(m.content); }}>Play again</button>}</li>)}</ol>
      <div ref={end} />
    </section>
  );
}
