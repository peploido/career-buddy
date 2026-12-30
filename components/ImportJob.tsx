"use client";
import { useState } from "react";
import type { Job } from "@/lib/jobs";
import type { Card } from "./store";

type Pick = Omit<Card, "note" | "stage">;
type Props = { cards: Card[]; save: (j: Pick) => void; tailor: (j: Pick) => void; practise: (j: Pick) => void; known: string[]; follow: (entry: string) => void };

export default function ImportJob({ cards, save, tailor, practise, known, follow }: Props) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [manual, setManual] = useState(false);
  const [done, setDone] = useState<{ job: Pick; board?: string; repeat: boolean } | null>(null);

  function finish(job: Pick, board?: string) {
    const repeat = cards.some(c => c.id === job.id);
    save(job);
    setDone({ job, board, repeat }); setManual(false); setError(""); setUrl("");
  }
  async function read(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setDone(null); setManual(false);
    try {
      const res = await fetch("/api/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const data: { job: Job; board?: string; error?: string; manual?: boolean } = await res.json();
      if (res.ok) finish(data.job, data.board);
      else { setError(data.error || "The import did not work. Try again."); setManual(!!data.manual); }
    } catch { setError("The import did not work. Try again."); }
    setBusy(false);
  }
  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    if (v("title") && v("company")) finish({ id: `url:${url.trim()}`, title: v("title"), company: v("company"), text: v("text").slice(0, 8000), url: /^https?:\/\//.test(url.trim()) ? url.trim() : "" });
  }
  const name = done?.job.company.replace(/[,:]/g, " ").trim() || "";
  const followed = known.some(k => k.toLowerCase() === name.toLowerCase());

  return (
    <div className="import">
      <form className="tools" onSubmit={read}>
        <input type="url" required aria-label="Link to a job" placeholder="Paste a link to a job" value={url} onChange={e => setUrl(e.target.value)} />
        <button className="btn" disabled={busy}>{busy ? "Reading…" : "Import job"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {manual && <form className="manual" onSubmit={add}>
        <label>Role<input name="title" required /></label>
        <label>Company<input name="company" required /></label>
        <label>Job description<textarea name="text" rows={6} /></label>
        <button className="btn primary">Save to pipeline</button>
      </form>}
      {done && <div role="status">
        <p><strong>{done.job.title}</strong> at {done.job.company} {done.repeat ? "was already in your pipeline." : "is saved in your pipeline."}</p>
        <div className="actions">
          <button className="btn" onClick={() => tailor(done.job)}>Adjust my CV to this offer</button>
          <button className="btn" onClick={() => practise(done.job)}>Practise interview</button>
          {done.board && !followed && <button className="btn" onClick={() => follow(`${name}:${done.board}`)}>Add {name} to job search</button>}
        </div>
      </div>}
    </div>
  );
}
