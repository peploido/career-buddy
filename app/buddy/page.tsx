 "use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "../classic.css";

type Mode = "pep" | "hardcore" | "mock" | "calm";
type Message = { role: "user" | "assistant"; content: string };

const stages = [
  "Recruiter / HR Screening", "Hiring Manager", "Product / Engineering Team",
  "Cross-functional Team", "Leadership / Executive Interview", "Culture Fit", "Final Interview", "Other"
];
const modes: { id: Mode; icon: string; title: string; desc: string; mascot: string }[] = [
  { id: "pep", icon: "🍬", title: "Sweet Pep Talk", desc: "A warm, specific confidence boost.", mascot: "🥰" },
  { id: "hardcore", icon: "🔥", title: "Hardcore Motivation", desc: "A loving kick in the ass. No more shrinking.", mascot: "😎" },
  { id: "mock", icon: "🎤", title: "Mock Interview", desc: "Practice for real. Get honest feedback.", mascot: "🧐" },
  { id: "calm", icon: "🧘", title: "Calm & Reset", desc: "Slow down, breathe, and get grounded.", mascot: "🧘" }
];

export default function Home() {
  const [identity, setIdentity] = useState<"kasia" | "other" | null>(null);
  const [candidateName, setCandidateName] = useState("");
  const [cvText, setCvText] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [jobText, setJobText] = useState("");
  const [stage, setStage] = useState(stages[0]);
  const [otherStage, setOtherStage] = useState("");
  const [mode, setMode] = useState<Mode>("pep");
  const [mockFocus, setMockFocus] = useState<string[]>(["Product strategy", "Behavioral questions"]);
  const [customFocus, setCustomFocus] = useState("");
  const [step, setStep] = useState(1);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [audioLoadingIndex, setAudioLoadingIndex] = useState<number | null>(null);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  // A job picked in Pipeline or Job offers arrives here.
  useEffect(() => {
    try {
      const job = JSON.parse(sessionStorage.getItem("cb_job") || "null");
      if (!job) return;
      setJobTitle(`${job.title} at ${job.company}`);
      setJobUrl(job.url || "");
      setJobText(job.text || "");
    } catch {}
  }, []);

  const selectedMode = useMemo(() => modes.find(m => m.id === mode)!, [mode]);

  async function uploadCv(file?: File) {
    if (!file) return;
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/parse-cv", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read this CV.");
      setCvText(data.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "CV upload failed.");
    }
  }

  async function loadJobFromUrl() {
    if (!jobUrl.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/job-from-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: jobUrl }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read the job page. You can paste the job description instead.");
      setJobText(data.text);
      if (data.title) setJobTitle(data.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load job.");
    } finally { setLoading(false); }
  }

  async function startSession() {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/coach", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start", candidateName: identity === "kasia" ? "Kasia" : candidateName || "Candidate",
          identity, cvText, linkedin, jobUrl, jobText, jobTitle,
          stage: stage === "Other" ? otherStage || "Other interview stage" : stage,
          mode, mockFocus, customFocus
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start your session.");
      setMessages([{ role: "assistant", content: data.reply }]);
      setStep(5);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  async function sendMessage(text = input) {
    if (!text.trim() || loading) return;
    const next = [...messages, { role: "user" as const, content: text.trim() }];
    setMessages(next); setInput(""); setLoading(true); setError("");
    try {
      const res = await fetch("/api/coach", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message", messages: next,
          candidateName: identity === "kasia" ? "Kasia" : candidateName || "Candidate",
          identity, cvText, linkedin, jobUrl, jobText, jobTitle,
          stage: stage === "Other" ? otherStage || "Other interview stage" : stage,
          mode, mockFocus, customFocus
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The coach could not respond.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setMessages(next);
    } finally { setLoading(false); }
  }

  function toggleFocus(item: string) {
    setMockFocus(prev => prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]);
  }

  async function speak(text: string, index: number) {
    // Clicking the active Listen button stops playback.
    if (playingIndex === index) {
      audioRef.current?.pause();
      audioRef.current = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      setPlayingIndex(null);
      return;
    }

    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setPlayingIndex(null);
    setAudioLoadingIndex(index);
    setError("");

    try {
      const response = await fetch("/api/read-aloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "ElevenLabs could not generate the voice. Check your API settings.");
      }
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = audioUrl;
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onended = () => {
        setPlayingIndex(null);
        audioRef.current = null;
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      };
      audio.onerror = () => {
        setPlayingIndex(null);
        setError("The generated audio could not be played. Please try again.");
      };
      await audio.play();
      setPlayingIndex(index);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate voice audio.");
    } finally {
      setAudioLoadingIndex(null);
    }
  }

  const focusOptions = ["Product strategy", "AI & Product Management", "Product sense", "Prioritization", "Metrics & analytics", "Stakeholder management", "Leadership", "Behavioral questions", "Case study", "Technical collaboration", "Surprise me"];

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mascot">🤓</span><span>career buddy<span className="brand-dot">.</span></span></a>
        <a className="top-note" href="/me">Back to workspace</a>
      </header>

      {step < 5 && <div className="progress"><div className={`progress-fill p${step}`} /></div>}

      {step === 1 && <section className="welcome">
        <div className="mascot-large">🤓</div>
        <p className="eyebrow">LET'S GET YOU READY</p>
        <h1>Big interview energy.<br/><em>Let's make it happen.</em></h1>
        <p className="subhead">First, who's stepping into the room?</p>
        <div className="identity-grid">
          <button className={`identity-card ${identity === "kasia" ? "selected" : ""}`} onClick={() => { setIdentity("kasia"); setCandidateName("Kasia"); }}>
            <span className="identity-emoji">👩🏻‍💻</span><strong>I'm Kasia</strong><small>Use my professional background</small>
          </button>
          <button className={`identity-card ${identity === "other" ? "selected" : ""}`} onClick={() => { setIdentity("other"); setCandidateName(""); }}>
            <span className="identity-emoji">👤</span><strong>Someone else</strong><small>Set up a fresh candidate profile</small>
          </button>
        </div>
        {identity === "other" && <input className="text-input name-input" placeholder="Candidate's name (optional)" value={candidateName} onChange={e => setCandidateName(e.target.value)} />}
        <button className="primary" disabled={!identity} onClick={() => setStep(2)}>Build my profile <span>→</span></button>
      </section>}

      {step === 2 && <section className="panel">
        <div className="step-label">01 / YOUR PROFILE</div><h1>Give your coach<br/><em>the context.</em></h1>
        <p className="subhead">Upload a CV and add LinkedIn. Your details stay in this session and are sent to the AI only when you use the coach.</p>
        <label className="field-label">UPLOAD YOUR CV</label>
        <label className="upload-box"><span className="upload-icon">↑</span><span><strong>{cvText ? "CV successfully added" : "Drop your CV here or browse"}</strong><small>PDF, DOCX or TXT · max 5 MB</small></span><input type="file" accept=".pdf,.docx,.txt" onChange={e => uploadCv(e.target.files?.[0])}/></label>
        {cvText && <div className="success-line">✓ CV text extracted ({cvText.length.toLocaleString()} characters)</div>}
        {identity === "kasia" && <div className="profile-note"><span>🤓</span><div><strong>Kasia's background is preloaded</strong><small>Your Housecall Pro, product and AI tooling experience is already part of the coach's context. Your CV can add detail and update anything that's changed.</small></div></div>}
        <label className="field-label">LINKEDIN PROFILE URL <span className="optional">OPTIONAL</span></label>
        <input className="text-input" placeholder="https://www.linkedin.com/in/your-profile/" value={linkedin} onChange={e => setLinkedin(e.target.value)}/>
        <p className="hint">LinkedIn pages often block automated access. Add the URL for reference, and paste any important profile details into your CV or the job/session notes.</p>
        {identity === "other" && <label className="field-label">PROFILE NOTES <span className="optional">OPTIONAL</span></label>}
        {identity === "other" && <textarea className="textarea" placeholder="Add experience, strengths, career goals or anything the coach should know..." value={cvText} onChange={e => setCvText(e.target.value)} />}
        <div className="button-row"><button className="secondary" onClick={() => setStep(1)}>Back</button><button className="primary" onClick={() => setStep(3)}>Next: the job <span>→</span></button></div>
      </section>}

      {step === 3 && <section className="panel">
        <div className="step-label">02 / THE OPPORTUNITY</div><h1>Where are we<br/><em>going?</em></h1>
        <p className="subhead">Give me the job description. The more context I have, the more specific I can be.</p>
        <label className="field-label">JOB POSTING URL <span className="optional">OPTIONAL</span></label>
        <div className="inline-input"><input className="text-input" placeholder="https://company.com/careers/role" value={jobUrl} onChange={e => setJobUrl(e.target.value)}/><button className="secondary" onClick={loadJobFromUrl} disabled={!jobUrl.trim() || loading}>{loading ? "Loading…" : "Fetch"}</button></div>
        <div className="or-divider"><span>OR PASTE THE FULL JOB DESCRIPTION</span></div>
        <label className="field-label">JOB DESCRIPTION</label>
        <textarea className="textarea job-textarea" placeholder="Paste the job description here..." value={jobText} onChange={e => setJobText(e.target.value)}/>
        <label className="field-label">ROLE TITLE <span className="optional">OPTIONAL</span></label>
        <input className="text-input" placeholder="e.g. Senior Product Manager" value={jobTitle} onChange={e => setJobTitle(e.target.value)}/>
        <div className="button-row"><button className="secondary" onClick={() => setStep(2)}>Back</button><button className="primary" disabled={!jobText.trim() && !jobUrl.trim()} onClick={() => setStep(4)}>Next: interview stage <span>→</span></button></div>
      </section>}

      {step === 4 && <section className="panel">
        <div className="step-label">03 / YOUR PREP SESSION</div><h1>What do you<br/><em>need today?</em></h1>
        <label className="field-label">INTERVIEW STAGE</label>
        <div className="stage-grid">{stages.map(s => <button key={s} onClick={() => setStage(s)} className={`choice-chip ${stage === s ? "active" : ""}`}>{s}</button>)}</div>
        {stage === "Other" && <input className="text-input stage-other" placeholder="Describe the interview stage..." value={otherStage} onChange={e => setOtherStage(e.target.value)}/>}
        <label className="field-label mode-label">PICK YOUR COACHING MODE</label>
        <div className="mode-grid">{modes.map(m => <button key={m.id} onClick={() => setMode(m.id)} className={`mode-card ${mode === m.id ? "selected" : ""}`}><span className="mode-icon">{m.icon}</span><span className="mode-mascot">{m.mascot}</span><strong>{m.title}</strong><small>{m.desc}</small></button>)}</div>
        {mode === "mock" && <div className="focus-panel"><label className="field-label">WHAT SHOULD WE PRACTICE?</label><div className="stage-grid">{focusOptions.map(f => <button key={f} onClick={() => toggleFocus(f)} className={`choice-chip ${mockFocus.includes(f) ? "active" : ""}`}>{f}</button>)}</div><textarea className="textarea compact" placeholder="Anything specific? e.g. Ask me about a difficult stakeholder situation..." value={customFocus} onChange={e => setCustomFocus(e.target.value)}/></div>}
        <div className="button-row"><button className="secondary" onClick={() => setStep(3)}>Back</button><button className="primary" disabled={loading} onClick={startSession}>{loading ? "Getting ready…" : "Meet my coach"} <span>→</span></button></div>
      </section>}

      {step === 5 && <section className="chat-layout">
        <aside className="session-sidebar"><div className="coach-avatar">{selectedMode.mascot}</div><h3>Career Buddy</h3><p>Your tiny, mighty interview coach.</p><div className="sidebar-divider"/><span className="sidebar-label">SESSION</span><strong>{selectedMode.title}</strong><span className="sidebar-label">INTERVIEW STAGE</span><strong>{stage === "Other" ? otherStage : stage}</strong><button className="new-session" onClick={() => { setStep(1); setMessages([]); }}>＋ New session</button></aside>
        <div className="chat-main">
          <div className="chat-header"><div><span className="online-dot"/> COACH IS HERE</div><span>🤓</span></div>
          <div className="messages">
            {messages.map((m, i) => <div key={i} className={`message-row ${m.role}`}><div className="message-avatar">{m.role === "assistant" ? selectedMode.mascot : "🙂"}</div><div className="message-content"><div className="message-bubble">{m.content}</div>{m.role === "assistant" && <button className="listen" onClick={() => speak(m.content, i)} disabled={audioLoadingIndex !== null}>{audioLoadingIndex === i ? "⏳ Generating voice…" : playingIndex === i ? "⏹ Stop voice" : "🔊 Listen"}</button>}</div></div>)}
            {loading && <div className="typing"><span/> <span/> <span/> <small>Coach is thinking…</small></div>}
          </div>
          <form className="composer" onSubmit={e => { e.preventDefault(); sendMessage(); }}><input value={input} onChange={e => setInput(e.target.value)} placeholder={mode === "mock" ? "Type your answer…" : "Tell your coach what’s on your mind…"}/><button className="send-button" disabled={!input.trim() || loading}>↑</button></form>
          <p className="chat-footnote">Your coach is AI-powered. Always keep your answers truthful and grounded in your real experience.</p>
        </div>
      </section>}

      {error && <div className="error-toast">{error}<button onClick={() => setError("")}>×</button></div>}
      <footer>MADE FOR THE MOMENT BEFORE YOU WALK INTO THE ROOM <span>🤓</span></footer>
    </main>
  );
}
