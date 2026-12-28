"use client";
import { useState } from "react";
import { useStored } from "./store";

export type Target = { id: string; title: string; company: string; text: string };

const DEMO_CV = `Alex Nowak (fictional)
Senior Product Manager

Key results
Raised trial-to-paid conversion from 8% to 11%.

Experience
Product Manager
Bluefern Software
Mar 2022 - Present
Own onboarding and billing for a B2B SaaS product.`;

export default function Cv({ demo, target }: { demo: boolean; target: Target | null }) {
  const [cv, setCv] = useStored<string>(demo ? "cb_demo_cv" : "cb_cv", () => (demo ? DEMO_CV : ""));
  const [versions, setVersions] = useStored<Record<string, string>>(demo ? "cb_demo_versions" : "cb_cv_versions", () => ({}));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setError(""); setFile(`Reading ${file.name}…`);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/parse-cv", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCv(data.text);
      setFile(`${file.name} added. Its text is below.`);
    } catch (e) { setFile(""); setError((e as Error).message || "Could not read this file. Paste the text instead."); }
  }

  async function adjust() {
    if (!target) return;
    const id = target.id;
    setBusy(true); setError("");
    if (demo) {
      setVersions(v => ({ ...v, [id]: `${DEMO_CV}\n\n(Demo sample. The private app drafts this for ${target.title} at ${target.company}.)` }));
    } else {
      try {
        const res = await fetch("/api/tailor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cv, job: target }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setVersions(v => ({ ...v, [id]: data.text + (data.cutOff ? "\n\n[The draft was cut off. Try again.]" : "") }));
      } catch (e) { setError((e as Error).message || "Could not adjust the CV."); }
    }
    setBusy(false);
  }

  const version = target ? versions[target.id] : "";

  return (
    <section className="cv">
      <header>
        <h1>My CV</h1>
        <p>{demo ? "Try it with any CV. The file is read on the server and the text stays in your browser." : "Saved in this browser. It is sent to Gemini only when you adjust it to an offer."}</p>
        <div className="tools">
          <label className="btn primary">Upload CV (PDF, DOCX or TXT)<input type="file" accept=".pdf,.docx,.txt" onChange={e => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        </div>
        {file && <p role="status">{file}</p>}
      </header>
      {error && <p role="alert">{error}</p>}
      {target && <div className="target">
        <h2>{target.title} at {target.company}</h2>
        <button className="btn primary" disabled={busy || !cv.trim()} onClick={adjust}>{busy ? "Drafting…" : version ? "Draft again" : "Adjust my CV to this offer"}</button>
        {!cv.trim() && <p>Add your CV below first.</p>}
        {version && <>
          <p>Check every line before you send it.</p>
          <textarea className="draft" aria-label="Adjusted CV" value={version} onChange={e => setVersions(v => ({ ...v, [target.id]: e.target.value }))} />
          <div className="actions"><button className="btn" onClick={() => navigator.clipboard.writeText(version.split("\n---")[0])}>Copy the CV</button></div>
        </>}
      </div>}
      <label>Your base CV<textarea className="draft" value={cv} placeholder="Upload a file or paste your CV here" onChange={e => setCv(e.target.value)} /></label>
    </section>
  );
}
