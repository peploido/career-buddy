"use client";
import { useState } from "react";
import { SKILLS, detect } from "@/lib/skills";
import type { Job } from "@/lib/jobs";
import type { Card } from "./store";

export default function Learn({ demo, cv, cards, jobs }: { demo: boolean; cv: string; cards: Card[]; jobs: Job[] }) {
  const [pick, setPick] = useState("saved");
  const one = cards.find(c => c.id === pick);
  const postings = pick === "all" ? jobs.map(j => j.asks) : (one ? [one] : cards).map(c => detect(`${c.title} ${c.text}`));
  const usable = postings.filter(p => p.length);
  const have = new Set(detect(cv));
  const gaps = SKILLS.filter(s => !have.has(s.name))
    .map(s => ({ ...s, count: usable.filter(p => p.includes(s.name)).length }))
    .filter(s => s.count).sort((a, b) => b.count - a.count).slice(0, 3);

  return (
    <section className="learn">
      <header>
        <h1>Learn</h1>
        <p>The skills jobs ask for that {demo ? "the CV in My CV" : "your CV"} does not mention yet.</p>
        <div className="tools">
          <select aria-label="Compare with" value={pick} onChange={e => setPick(e.target.value)}>
            <option value="saved">All jobs in the pipeline</option>
            <option value="all">All jobs in Job offers</option>
            {cards.map(c => <option key={c.id} value={c.id}>{c.company}: {c.title}</option>)}
          </select>
        </div>
      </header>
      {!cv.trim() && <p>Add your CV in My CV first.</p>}
      {cv.trim() && !usable.length && <p>There are no job descriptions to compare. Save a job from Job offers.</p>}
      {cv.trim() && usable.length > 0 && !gaps.length && <p>Your CV mentions every skill these postings ask for.</p>}
      {cv.trim() && <ol className="gaps">{gaps.map(g => <li key={g.name}>
        <h2>{g.name}</h2>
        <p>Asked for in {g.count} of {usable.length} {usable.length === 1 ? "posting" : "postings"}. If you have this experience, add it to your CV.</p>
        {g.course && <a className="btn" href={g.course[1]} target="_blank" rel="noreferrer">{g.course[0]}</a>}
        <a className="btn" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${g.name} for product managers course`)}`} target="_blank" rel="noreferrer">Find videos on YouTube</a>
      </li>)}</ol>}
    </section>
  );
}
