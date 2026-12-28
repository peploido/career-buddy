"use client";
import { useState } from "react";
import { Card, STAGES } from "./store";

type Props = { cards: Card[]; setCards: (f: (c: Card[]) => Card[]) => void; practise: (c: Card) => void };

export function toCards(input: unknown): Card[] {
  if (!Array.isArray(input)) throw new Error("not a list");
  return input.filter(x => x && typeof x.company === "string").map((x, i) => ({
    id: String(x.id || `import:${x.company}:${x.title || ""}:${i}`), company: x.company, title: String(x.title || ""),
    url: /^https?:\/\//.test(x.url) ? x.url : "", text: String(x.text || ""), note: String(x.note || ""),
    stage: STAGES.includes(x.stage) ? x.stage : "Saved",
  }));
}

export default function Pipeline({ cards, setCards, practise }: Props) {
  const [message, setMessage] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const move = (id: string, stage: string) => setCards(c => c.map(x => (x.id === id ? { ...x, stage } : x)));

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const incoming = toCards(JSON.parse(await file.text()));
      const added = incoming.filter(n => !cards.some(c => c.id === n.id));
      setCards(c => [...c, ...added.filter(n => !c.some(x => x.id === n.id))]);
      setMessage(`Added ${added.length} applications.`);
    } catch { setMessage("That file is not a pipeline export."); }
  }
  function exportFile() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(cards, null, 2)], { type: "application/json" }));
    a.download = "pipeline.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="pipeline">
      <header>
        <h1>Pipeline</h1>
        <p>Drag a card, or change its stage in the card. Saved in this browser only.</p>
        <form className="tools" onSubmit={e => { e.preventDefault(); if (!company.trim()) return; setCards(c => [...c, { id: `own:${Date.now()}`, company: company.trim(), title: title.trim(), url: "", text: "", note: "", stage: "Saved" }]); setCompany(""); setTitle(""); }}>
          <input aria-label="Company" placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} />
          <input aria-label="Role" placeholder="Role" value={title} onChange={e => setTitle(e.target.value)} />
          <button className="btn">Add</button>
          <label className="btn">Import<input type="file" accept=".json" onChange={e => { importFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button type="button" className="btn" onClick={exportFile} disabled={!cards.length}>Export</button>
        </form>
        {message && <p role="status">{message}</p>}
      </header>
      <div className="board">
        {STAGES.map(stage => {
          const list = cards.filter(c => c.stage === stage);
          return <div key={stage} className="column" onDragOver={e => e.preventDefault()} onDrop={e => move(e.dataTransfer.getData("text/plain"), stage)}>
            <h2>{stage} <span>{list.length}</span></h2>
            {list.map(c => <article key={c.id} draggable onDragStart={e => e.dataTransfer.setData("text/plain", c.id)}>
              <strong>{c.title || "Role not set"}</strong><span>{c.company}</span>
              <textarea aria-label={`Note for ${c.company}`} placeholder="Note" value={c.note} onChange={e => setCards(all => all.map(x => (x.id === c.id ? { ...x, note: e.target.value } : x)))} />
              <select aria-label={`Stage for ${c.company}`} value={c.stage} onChange={e => move(c.id, e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</select>
              <div>
                <button onClick={() => practise(c)}>Practise interview</button>
                {c.url && <a href={c.url} target="_blank" rel="noreferrer">Posting</a>}
                <button onClick={() => confirm(`Remove ${c.company} from the pipeline?`) && setCards(all => all.filter(x => x.id !== c.id))}>Remove</button>
              </div>
            </article>)}
          </div>;
        })}
      </div>
    </section>
  );
}
