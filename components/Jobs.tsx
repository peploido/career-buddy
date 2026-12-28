"use client";
import { useEffect, useState } from "react";
import { Job, freshness } from "@/lib/jobs";
import { Card, useStored } from "./store";

type Status = { name: string; source: string; matches: number; careers: string };
type Props = { demo: boolean; cards: Card[]; setCards: (f: (c: Card[]) => Card[]) => void; practise: (j: Card | Job) => void; tailor: (j: Job) => void };

const age = (iso: string) => {
  const h = (Date.now() - Date.parse(iso)) / 36e5;
  if (Number.isNaN(h)) return "date unknown";
  return h < 24 ? `${Math.max(1, Math.round(h))} h ago` : `${Math.round(h / 24)} d ago`;
};

export default function Jobs({ demo, cards, setCards, practise, tailor }: Props) {
  const [data, setData] = useState<{ jobs: Job[]; companies: Status[] } | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"fresh" | "fit">("fresh");
  const [type, setType] = useState("All");
  const [name, setName] = useState("");
  const [extra, setExtra, ready] = useStored<string[]>("cb_companies", () => []);
  const [notes, setNotes] = useStored<Record<string, string>>(demo ? "cb_demo_notes" : "cb_notes", () => ({}));

  useEffect(() => {
    if (!ready) return;
    let live = true;
    setData(null); setError("");
    fetch(demo ? "/api/jobs" : `/api/jobs?add=${encodeURIComponent(extra.join(","))}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => live && setData(d))
      .catch(() => live && setError("The job boards did not load. Reload the page to try again."));
    return () => { live = false; };
  }, [demo, ready, extra]);

  const jobs = (data?.jobs || [])
    .filter(j => (type === "All" || j.workType === type) && `${j.title} ${j.company}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sort === "fit" ? b.fit - a.fit : Date.parse(b.published) - Date.parse(a.published)));
  const open = jobs.find(j => j.id === selected) || jobs[0];
  const saved = (id: string) => cards.some(c => c.id === id);
  const save = (j: Job) => setCards(c => (c.some(x => x.id === j.id) ? c : [...c, { id: j.id, company: j.company, title: j.title, url: j.url, text: j.text, note: notes[j.id] || "", stage: "Saved" }]));

  return (
    <section className="jobs">
      <header>
        <h1>Job offers</h1>
        <p>Senior product roles, remote or hybrid.</p>
        <div className="tools">
          <input aria-label="Search jobs" placeholder="Search title or company" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Work type" value={type} onChange={e => setType(e.target.value)}>{["All", "Remote", "Hybrid", "Not stated"].map(t => <option key={t} value={t}>{t === "All" ? "All work types" : t}</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as "fresh" | "fit")}><option value="fresh">Newest first</option><option value="fit">Best fit first</option></select>
        </div>
      </header>

      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Reading job boards. The first load of the day takes longer.</p>}
      {data && !jobs.length && <p>No matching roles. Change the filters or check the careers pages below.</p>}

      {open && <div className="split">
        <ul className="list">{jobs.map(j => <li key={j.id}><button aria-current={j.id === open.id} onClick={() => setSelected(j.id)}>
          <i aria-hidden="true" data-tone={j.company.charCodeAt(0) % 5}>{j.company[0]}</i>
          <strong>{j.title}</strong><span>{j.company}, {j.workType === "Not stated" ? "work type not stated" : j.workType.toLowerCase()}</span><span>{age(j.published)}{j.salary && `, ${j.salary}`}{saved(j.id) && ", saved"}</span>
        </button></li>)}</ul>
        <article key={open.id}>
          <h2>{open.title}</h2>
          <p>{open.company}. {open.location}</p>
          <dl>
            <div><dt>Freshness</dt><dd>{freshness(open.published) ?? "?"}<meter min={0} max={100} value={freshness(open.published) ?? 0} /></dd></div>
            <div><dt>Fit</dt><dd>{open.fit}<meter min={0} max={100} value={open.fit} /></dd></div>
            <div><dt>Salary</dt><dd>{open.salary || "Not published"}</dd></div>
          </dl>
          {open.matched.length > 0 && <p>Matches: {open.matched.join(", ")}.</p>}
          <div className="actions">
            {open.url && <a className="btn primary" href={open.url} target="_blank" rel="noreferrer">Apply on their site</a>}
            <button className="btn" onClick={() => tailor(open)}>Adjust my CV to this offer</button>
            <button className="btn" disabled={saved(open.id)} onClick={() => save(open)}>{saved(open.id) ? "In your pipeline" : "Save to pipeline"}</button>
            <button className="btn" onClick={() => practise(open)}>Practise interview</button>
          </div>
          <label>Your note<textarea value={notes[open.id] || ""} onChange={e => setNotes(n => ({ ...n, [open.id]: e.target.value }))} /></label>
          {open.text && <p className="description">{open.text.slice(0, 1200)}{open.text.length > 1200 && "…"}</p>}
        </article>
      </div>}

      {data && <details>
        <summary>Companies ({data.companies.filter(c => c.source).length} of {data.companies.length} with a readable job feed)</summary>
        <ul>{data.companies.map(c => <li key={c.name}><span>{c.name}</span><span>{c.source ? `${c.matches} matching, via ${c.source}` : c.careers ? <a href={c.careers} target="_blank" rel="noreferrer">Check their careers page</a> : "No public feed found"}</span>{!demo && extra.includes(c.name) && <button className="btn" onClick={() => setExtra(x => x.filter(n => n !== c.name))}>Remove</button>}</li>)}</ul>
        {!demo && <form onSubmit={e => { e.preventDefault(); const n = name.replace(/,/g, "").trim(); if (n && !extra.includes(n)) setExtra(x => [...x, n]); setName(""); }}>
          <input aria-label="Company to add" placeholder="Add a company with a Warsaw office" value={name} onChange={e => setName(e.target.value)} /><button className="btn">Add company</button>
        </form>}
      </details>}
    </section>
  );
}
