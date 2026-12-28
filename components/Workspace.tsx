"use client";
import { useEffect, useState } from "react";
import { demoCards } from "@/lib/demo";
import Cv, { Target } from "./Cv";
import Logo from "./Logo";
import Jobs from "./Jobs";
import Pipeline from "./Pipeline";
import { Card, useStored } from "./store";

const SECTIONS = [["jobs", "Job offers"], ["cv", "My CV"], ["pipeline", "Pipeline"], ["buddy", "Interview Buddy"], ["learn", "Learn"]] as const;
type Section = (typeof SECTIONS)[number][0];

export default function Workspace({ demo = false }: { demo?: boolean }) {
  const [section, setSection] = useState<Section>("jobs");
  const [cards, setCards] = useStored<Card[]>(demo ? "cb_demo_cards" : "cb_cards", () => (demo ? demoCards() : []));

  const [target, setTarget] = useStored<Target | null>(demo ? "cb_demo_target" : "cb_target", () => null);

  function tailor(job: Omit<Card, "note" | "stage">) {
    setTarget({ id: job.id, title: job.title, company: job.company, text: job.text });
    setCards(c => (c.some(x => x.id === job.id) ? c : [...c, { id: job.id, company: job.company, title: job.title, url: job.url, text: job.text, note: "", stage: "Saved" }]));
    location.hash = "cv";
  }

  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setSection(SECTIONS.some(s => s[0] === h) ? (h as Section) : "jobs"); };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  function practise(job: { title: string; company: string; url: string; text: string }) {
    if (demo) { location.hash = "buddy"; return; }
    sessionStorage.setItem("cb_job", JSON.stringify(job));
    location.href = "/buddy";
  }

  return (
    <div className="app" data-on={section}>
      <nav aria-label="Sections">
        <span className="brand"><Logo />Career Buddy</span>
        <ul>{SECTIONS.map(([id, label]) => <li key={id}><a data-section={id} href={`#${id}`} aria-current={section === id ? "page" : undefined}>{label}{id === "pipeline" && cards.length > 0 && <span>{cards.length}</span>}</a></li>)}</ul>
        {demo ? <p>Live job offers. The CV and pipeline belong to a fictional candidate. <a href="/me">My workspace</a></p> : <p><a href="/">See the public demo</a></p>}
      </nav>
      <main>
        {section === "jobs" && <Jobs demo={demo} cards={cards} setCards={setCards} practise={practise} tailor={tailor} />}
        {section === "pipeline" && <Pipeline cards={cards} setCards={setCards} practise={practise} />}
        {section === "buddy" && <Soon title="Interview Buddy" text={demo ? "Voice interview practice is private in this demo." : "The new voice version comes next. Your current coach works today."}>{!demo && <a className="btn primary" href="/buddy">Open the current coach</a>}</Soon>}
        {section === "cv" && <Cv demo={demo} target={target} />}
        {section === "learn" && <Soon title="Learn" text="Skill gaps and free courses come in the next round." />}
      </main>
    </div>
  );
}

function Soon({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return <section className="soon"><h1>{title}</h1><p>{text}</p>{children}</section>;
}
