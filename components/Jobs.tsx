"use client";
import { useEffect, useState } from "react";
import { Job, freshness } from "@/lib/jobs";
import { match } from "@/lib/skills";
import ImportJob from "./ImportJob";
import { Card, useStored } from "./store";
import type { Feed } from "./Workspace";

export type Status = { name: string; source: string; matches: number; careers: string };
type Props = { demo: boolean; feed: Feed | null; error: string; cv: string; cards: Card[]; save: (j: Omit<Card, "note" | "stage">) => void; practise: (j: Omit<Card, "note" | "stage">) => void; tailor: (j: Omit<Card, "note" | "stage">) => void; extra: string[]; setExtra: (f: (x: string[]) => string[]) => void };

const age = (iso: string) => {
  const h = (Date.now() - Date.parse(iso)) / 36e5;
  if (Number.isNaN(h)) return "date unknown";
  return h < 24 ? `${Math.max(1, Math.round(h))} h ago` : `${Math.round(h / 24)} d ago`;
};
const Bar = ({ value }: { value: number }) => <span className="bar" role="img" aria-label={`${value} out of 100`}><span style={{ width: `${value}%` }} /></span>;
const PAGE = 60;

export default function Jobs({ demo, feed, error, cv, cards, save, practise, tailor, extra, setExtra }: Props) {
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"fresh" | "fit">("fresh");
  const [type, setType] = useState("All");
  const [shown, setShown] = useState(PAGE);
  const [name, setName] = useState("");
  const [notes, setNotes] = useStored<Record<string, string>>(demo ? "cb_demo_notes" : "cb_notes", () => ({}));
  useEffect(() => setShown(PAGE), [query, sort, type]);

  const jobs = (feed?.jobs || [])
    .filter(j => (type === "All" || j.workType === type) && `${j.title} ${j.company} ${j.location}`.toLowerCase().includes(query.toLowerCase()))
    .map(j => ({ ...j, ...match(j.asks, cv) }))
    .sort((a, b) => (sort === "fit" ? (b.score ?? -1) - (a.score ?? -1) || b.matched.length - a.matched.length : (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0)));
  const open = jobs.find(j => j.id === selected) || jobs[0];
  const saved = (id: string) => cards.some(c => c.id === id);
  const fresh = open ? freshness(open.published) : null;

  return (
    <section className="jobs">
      <header>
        <h1>Job offers</h1>
        <p>{demo ? "Product roles across Europe." : "Product roles at the companies you follow, and senior remote roles elsewhere in Europe."} {feed && `${jobs.length} shown.`}</p>
        <div className="tools">
          <input aria-label="Search jobs" placeholder="Search title, company or city" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Work type" value={type} onChange={e => setType(e.target.value)}>{["All", "Remote", "Hybrid", ...(demo ? ["On-site"] : []), "Not stated"].map(t => <option key={t} value={t}>{t === "All" ? "All work types" : t}</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as "fresh" | "fit")}><option value="fresh">Newest first</option><option value="fit">Best fit first</option></select>
        </div>
      </header>

      {!demo && <ImportJob cards={cards} save={save} tailor={tailor} practise={practise} known={[...(feed?.companies.map(c => c.name) || []), ...extra.map(x => x.split(":")[0])]} follow={entry => setExtra(x => [...x, entry])} />}

      {error && <p role="alert">{error}</p>}
      {!feed && !error && <p role="status">Reading job boards. The first load of the day can take a minute.</p>}
      {feed && !jobs.length && <p>No matching roles. Change the filters.</p>}

      {open && <div className="split">
        <ul className="list">
          {jobs.slice(0, shown).map(j => <li key={j.id}><button aria-current={j.id === open.id} onClick={() => setSelected(j.id)}>
            <i aria-hidden="true" data-tone={j.company.charCodeAt(0) % 5}>{j.company[0]}</i>
            <strong>{j.title}</strong><span>{j.company}, {j.workType === "Not stated" ? "work type not stated" : j.workType.toLowerCase()}</span><span>{age(j.published)}{j.score !== null && `, fit ${j.score}`}{saved(j.id) && ", saved"}</span>
          </button></li>)}
          {jobs.length > shown && <li><button onClick={() => setShown(s => s + PAGE)}>Show more ({jobs.length - shown} left)</button></li>}
        </ul>
        <article key={open.id}>
          <h2>{open.title}</h2>
          <p>{open.company}. {open.location}. Source: {open.source}.</p>
          <dl>
            <div><dt>Freshness</dt><dd>{fresh ?? "?"}<Bar value={fresh ?? 0} /></dd></div>
            <div><dt>CV fit</dt><dd>{open.score ?? "?"}<Bar value={open.score ?? 0} /></dd></div>
            <div><dt>Salary</dt><dd>{open.salary || "Not published"}</dd></div>
          </dl>
          <p>{!cv.trim() ? "Add your CV in My CV to see how you fit." : !open.asks.length ? "This feed gives no description to compare with your CV." : `${demo ? "The CV in My CV" : "Your CV"} shows ${open.matched.length} of the ${open.asks.length} skills this posting mentions.`}</p>
          {cv.trim() && open.asks.length > 0 && <ul className="chips">{open.matched.map(s => <li key={s} className="has">{s}</li>)}{open.missing.map(s => <li key={s}>{s}, not in CV</li>)}</ul>}
          <div className="actions">
            {open.url && <a className="btn primary" href={open.url} target="_blank" rel="noreferrer">Apply on their site</a>}
            <button className="btn" onClick={() => tailor(open)}>Adjust my CV to this offer</button>
            <button className="btn" disabled={saved(open.id)} onClick={() => save(open)}>{saved(open.id) ? "In your pipeline" : "Save to pipeline"}</button>
            <button className="btn" onClick={() => practise(open)}>Practise interview</button>
          </div>
          <label>Your note<textarea value={notes[open.id] || ""} onChange={e => setNotes(n => ({ ...n, [open.id]: e.target.value }))} /></label>
          {open.text && <p className="description">{open.text}{open.text.length >= 1500 && "…"}</p>}
        </article>
      </div>}

      {feed && <details>
        <summary>Sources ({feed.companies.filter(c => c.source).length} of {feed.companies.length} with a readable feed)</summary>
        <ul>{feed.companies.map(c => <li key={c.name}><span>{c.name}</span><span>{c.source ? `${c.matches} matching, via ${c.source}` : c.careers ? <a href={c.careers} target="_blank" rel="noreferrer">Check their careers page</a> : "No public feed found"}</span>{!demo && extra.some(x => x.split(":")[0] === c.name) && <button className="btn" onClick={() => setExtra(x => x.filter(n => n.split(":")[0] !== c.name))}>Remove</button>}</li>)}</ul>
        {!demo && <form onSubmit={e => { e.preventDefault(); const n = name.replace(/[,:]/g, "").trim(); if (n && !extra.some(x => x.split(":")[0] === n)) setExtra(x => [...x, n]); setName(""); }}>
          <input aria-label="Company to add" placeholder="Add a company to follow" value={name} onChange={e => setName(e.target.value)} /><button className="btn">Add company</button>
        </form>}
      </details>}
    </section>
  );
}
