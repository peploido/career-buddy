import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { LISTED, OTHERS, WATCHED, careersSearch } from "@/lib/companies";
import { AGGREGATORS, loadAggregator, loadBoard } from "@/lib/feeds";
import { Job, forOwner } from "@/lib/jobs";

export const runtime = "nodejs";
export const maxDuration = 120;

const board = unstable_cache(loadBoard, ["board-v2"], { revalidate: 60 * 60 * 24 });
const aggregator = unstable_cache(loadAggregator, ["aggregator-v2"], { revalidate: 60 * 60 * 12 });

async function pool<T, R>(items: T[], size: number, run: (t: T) => Promise<R>) {
  const out: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (next < items.length) { const i = next++; out[i] = await run(items[i]); } }));
  return out;
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const mine = params.get("view") === "mine";
  const owner = await isOwner();
  if (mine && !owner) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const extra = ((mine && params.get("add")) || "").split(",").filter(Boolean).slice(0, 60)
    .map(entry => { const [n, slug] = entry.split(":"); return [n.trim().slice(0, 40), slug ? slug.replace(/[^\w.-]/g, "") : n.toLowerCase().replace(/[^a-z0-9-]/g, "")] as [string, string]; }).filter(c => c[1]);
  const listed = [...LISTED, ...WATCHED.map(([n, s]) => [n, s, careersSearch(n)] as [string, string, string]), ...extra];
  const boards = [...listed.map(c => ({ name: c[0], slug: c[1], careers: c[2] || "", listed: true })), ...OTHERS.map(c => ({ name: c[0], slug: c[1], careers: "", listed: false }))];

  const none = { source: "", jobs: [] as Job[] };
  const [companies, boardsElse] = await Promise.all([
    pool(boards, 30, c => board(c.name, c.slug).catch(() => none).then(r => ({ ...c, ...r }))),
    Promise.all(Object.keys(AGGREGATORS).map(s => aggregator(s).catch(() => ({ ...none, source: s })))),
  ]);
  const keep = (jobs: Job[], isListed: boolean) => (mine ? jobs.filter(j => forOwner(j, isListed)) : jobs);
  const jobs = [...companies.flatMap(c => keep(c.jobs, c.listed)), ...boardsElse.flatMap(a => keep(a.jobs, false))];
  const seen = new Set<string>();
  const unique = jobs.filter(j => { const k = `${j.company}|${j.title}|${j.location}`.toLowerCase(); return !seen.has(k) && !!seen.add(k); })
    .sort((a, b) => (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0));

  return NextResponse.json({
    total: unique.length,
    companies: [
      ...companies.filter(c => c.listed || c.source).map(c => ({ name: c.name, source: c.source, matches: keep(c.jobs, c.listed).length, careers: c.careers })),
      ...boardsElse.map(a => ({ name: a.source, source: a.jobs.length ? "public job board" : "", matches: keep(a.jobs, false).length, careers: "" })),
    ],
    jobs: params.has("summary") ? [] : unique.slice(0, 900),
  });
}
