import { Job, inEurope, isProduct, plain, salaryFrom, workType } from "./jobs";
import { detect } from "./skills";

export type Raw = { id: string; company?: string; title: string; location: string; hint?: string; url: string; published: string; salary?: string; html?: string };
/* eslint-disable @typescript-eslint/no-explicit-any */
const money = (r?: { min?: number; max?: number; currency?: string }) => (r?.min && r?.max ? `${r.min.toLocaleString("en-US")} - ${r.max.toLocaleString("en-US")} ${r.currency || ""}`.trim() : "");
const iso = (v: number | string) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };
const lever = (d: any): Raw[] => (Array.isArray(d) ? d : []).map((j: any) => ({ id: j.id, title: j.text, location: (j.categories?.allLocations || [j.categories?.location]).join(", "), hint: j.workplaceType, url: j.hostedUrl, published: iso(j.createdAt), salary: money(j.salaryRange), html: j.descriptionPlain }));

type Source = { url: (s: string) => string; read: (d: any, s: string) => Raw[] };
export const BOARDS: Record<string, Source> = {
  Greenhouse: { url: s => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs?content=true`, read: d => (d.jobs || []).map((j: any) => ({ id: String(j.id), title: j.title, location: [j.location?.name, ...(j.offices || []).map((o: any) => o.name)].filter(Boolean).join(", "), url: j.absolute_url, published: j.first_published || j.updated_at, html: j.content })) },
  Lever: { url: s => `https://api.lever.co/v0/postings/${s}?mode=json`, read: lever },
  "Lever EU": { url: s => `https://api.eu.lever.co/v0/postings/${s}?mode=json`, read: lever },
  Ashby: { url: s => `https://api.ashbyhq.com/posting-api/job-board/${s}?includeCompensation=true`, read: d => (d.jobs || []).map((j: any) => ({ id: j.id, title: j.title, location: [j.location, ...(j.secondaryLocations || []).map((l: any) => l.location)].join(", "), hint: j.workplaceType || (j.isRemote ? "Remote" : ""), url: j.jobUrl, published: j.publishedAt, salary: j.compensation?.compensationTierSummary || "", html: j.descriptionHtml })) },
  SmartRecruiters: { url: s => `https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100&q=product`, read: (d, s) => (d.content || []).map((j: any) => ({ id: j.id, title: j.name, location: j.location?.fullLocation || [j.location?.city, j.location?.country].join(", "), hint: j.location?.remote ? "Remote" : j.location?.hybrid ? "Hybrid" : "", url: `https://jobs.smartrecruiters.com/${s}/${j.id}`, published: j.releasedDate })) },
};
// Public job boards covering many companies. Each job links back to the board, as they ask.
export const AGGREGATORS: Record<string, Source> = {
  Remotive: { url: () => "https://remotive.com/api/remote-jobs?category=product", read: d => (d.jobs || []).map((j: any) => ({ id: String(j.id), company: j.company_name, title: j.title, location: j.candidate_required_location || "", hint: "Remote", url: j.url, published: iso(j.publication_date), salary: j.salary || "", html: j.description })) },
  Jobicy: { url: () => "https://jobicy.com/api/v2/remote-jobs?count=100&geo=europe&tag=product%20manager", read: d => (d.jobs || []).map((j: any) => ({ id: String(j.id), company: j.companyName, title: j.jobTitle, location: `${j.jobGeo || ""}, Europe`, hint: "Remote", url: j.url, published: iso(j.pubDate), html: j.jobDescription })) },
  Arbeitnow: { url: p => `https://www.arbeitnow.com/api/job-board-api?page=${p}`, read: d => (d.data || []).map((j: any) => ({ id: j.slug, company: j.company_name, title: j.title, location: `${j.location}, Germany`, hint: j.remote ? "Remote" : "", url: j.url, published: iso(j.created_at * 1000), html: j.description })) },
};

export async function get(url: string) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (res.status >= 500 || res.status === 429) throw new Error(`temporary ${res.status}`);
  return res.ok ? res.json().catch(() => null) : null;
}

export function toJob(r: Raw, key: string, company: string, source: string, length = 1500): Job {
  const text = plain(r.html);
  return { id: `${key}:${r.id}`, company: r.company || company, title: r.title, location: r.location, workType: workType(r.location, text, r.hint), url: r.url, published: r.published || "", salary: r.salary || salaryFrom(text), asks: detect(`${r.title} ${text}`), source, text: text.slice(0, length) };
}
const normalise = (raw: Raw[], key: string, company: string, source: string) =>
  raw.filter(r => isProduct(r.title) && inEurope(r.location)).map(r => toJob(r, key, company, source));

/** One company's board. Network errors throw, so they are retried instead of cached. */
export async function loadBoard(name: string, slug: string): Promise<{ source: string; jobs: Job[] }> {
  let failed = false;
  for (const [source, api] of Object.entries(BOARDS)) {
    try {
      const data = await get(api.url(slug));
      const raw = data ? api.read(data, slug) : [];
      if (raw.length) return { source, jobs: normalise(raw, slug, name, source) };
    } catch { failed = true; }
  }
  if (failed) throw new Error("feed unavailable");
  return { source: "", jobs: [] };
}

export async function loadAggregator(source: string): Promise<{ source: string; jobs: Job[] }> {
  const api = AGGREGATORS[source];
  const pages = source === "Arbeitnow" ? ["1", "2", "3", "4", "5"] : [""];
  const all = await Promise.all(pages.map(p => get(api.url(p)).then(d => (d ? api.read(d, p) : []))));
  return { source, jobs: normalise(all.flat(), source.toLowerCase(), source, source) };
}
