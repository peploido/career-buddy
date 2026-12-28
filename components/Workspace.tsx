"use client";
import { useEffect, useState } from "react";
import { DEMO_CV, demoCards } from "@/lib/demo";
import type { Job } from "@/lib/jobs";
import Buddy from "./Buddy";
import Cv, { Target } from "./Cv";
import Jobs, { Status } from "./Jobs";
import Learn from "./Learn";
import Logo from "./Logo";
import Pipeline from "./Pipeline";
import { Card, useStored } from "./store";

const SECTIONS = [["jobs", "Job offers"], ["cv", "My CV"], ["pipeline", "Pipeline"], ["buddy", "Interview Buddy"], ["learn", "Learn"]] as const;
type Section = (typeof SECTIONS)[number][0];
export type Feed = { jobs: Job[]; companies: Status[]; total: number };

export default function Workspace({ demo = false }: { demo?: boolean }) {
  const [section, setSection] = useState<Section>("jobs");
  const key = (name: string) => `cb_${demo ? "demo_" : ""}${name}`;
  const [cards, setCards] = useStored<Card[]>(key("cards"), () => (demo ? demoCards() : []));
  const [cv, setCv] = useStored<string>(demo ? "cb_demo_cv_v2" : "cb_cv", () => (demo ? DEMO_CV : ""));
  const [target, setTarget] = useStored<Target | null>(key("target"), () => null);
  const [practice, setPractice] = useState("");
  const [extra, setExtra, ready] = useStored<string[]>("cb_companies", () => []);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setSection(SECTIONS.some(s => s[0] === h) ? (h as Section) : "jobs"); };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    setFeed(null); setError("");
    fetch(demo ? "/api/jobs?view=all" : `/api/jobs?view=mine&add=${encodeURIComponent(extra.join(","))}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => live && setFeed(d))
      .catch(() => live && setError("The job boards did not load. Reload the page to try again."));
    return () => { live = false; };
  }, [demo, ready, extra]);

  type Pick = Omit<Card, "note" | "stage">;
  const asCard = (j: Pick): Card => ({ id: j.id, company: j.company, title: j.title, url: j.url, text: j.text, note: "", stage: "Saved" });
  const save = (j: Pick) => setCards(c => (c.some(x => x.id === j.id) ? c : [...c, asCard(j)]));
  function tailor(job: Pick) {
    setTarget({ id: job.id, title: job.title, company: job.company, text: job.text });
    save(job);
    location.hash = "cv";
  }
  function practise(job: Pick) {
    save(job);
    setPractice(job.id);
    location.hash = "buddy";
  }

  return (
    <div className="app">
      <nav aria-label="Sections">
        <span className="brand"><Logo />Career Buddy</span>
        <ul>{SECTIONS.map(([id, label]) => <li key={id}><a data-section={id} href={`#${id}`} aria-current={section === id ? "page" : undefined}>{label}{id === "pipeline" && cards.length > 0 && <span>{cards.length}</span>}</a></li>)}</ul>
        {demo ? <p>Live job offers. The CV and pipeline belong to a fictional candidate. <a href="/me">My workspace</a></p> : <p><a href="/">See the public demo</a></p>}
      </nav>
      <main data-on={section}>
        {section === "jobs" && <Jobs demo={demo} feed={feed} error={error} cv={cv} cards={cards} save={save} practise={practise} tailor={tailor} extra={extra} setExtra={setExtra} />}
        {section === "cv" && <Cv demo={demo} cv={cv} setCv={setCv} target={target} />}
        {section === "pipeline" && <Pipeline cards={cards} setCards={setCards} practise={practise} />}
        {section === "buddy" && <Buddy demo={demo} cv={cv} cards={cards} initial={practice} />}
        {section === "learn" && <Learn demo={demo} cv={cv} cards={cards} jobs={feed?.jobs || []} />}
      </main>
    </div>
  );
}
