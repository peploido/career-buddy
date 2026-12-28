import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/auth";
import { Company, EMEA, Job, WARSAW, fit, isSeniorProduct, plain, salaryFrom, workType } from "@/lib/jobs";

export const runtime = "nodejs";
export const maxDuration = 120;

type Raw = { id: string; title: string; location: string; hint?: string; url: string; published: string; salary?: string; html?: string };
/* eslint-disable @typescript-eslint/no-explicit-any */
const money = (r?: { min?: number; max?: number; currency?: string }) => (r?.min && r?.max ? `${r.min.toLocaleString("en-US")} - ${r.max.toLocaleString("en-US")} ${r.currency || ""}`.trim() : "");

const SOURCES: Record<string, { url: (s: string) => string; read: (d: any, s: string) => Raw[] }> = {
  Greenhouse: {
    url: s => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs?content=true`,
    read: d => (d.jobs || []).map((j: any) => ({ id: String(j.id), title: j.title, location: [j.location?.name, ...(j.offices || []).map((o: any) => o.name)].filter(Boolean).join(", "), url: j.absolute_url, published: j.first_published || j.updated_at, html: j.content })),
  },
  Lever: {
    url: s => `https://api.lever.co/v0/postings/${s}?mode=json`,
    read: d => (Array.isArray(d) ? d : []).map((j: any) => ({ id: j.id, title: j.text, location: (j.categories?.allLocations || [j.categories?.location]).join(", "), hint: j.workplaceType, url: j.hostedUrl, published: new Date(j.createdAt).toISOString(), salary: money(j.salaryRange), html: j.descriptionPlain })),
  },
  Ashby: {
    url: s => `https://api.ashbyhq.com/posting-api/job-board/${s}?includeCompensation=true`,
    read: d => (d.jobs || []).map((j: any) => ({ id: j.id, title: j.title, location: [j.location, ...(j.secondaryLocations || []).map((l: any) => l.location)].join(", "), hint: j.workplaceType || (j.isRemote ? "Remote" : ""), url: j.jobUrl, published: j.publishedAt, salary: j.compensation?.compensationTierSummary || "", html: j.descriptionHtml })),
  },
  SmartRecruiters: {
    url: s => `https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100&q=product`,
    read: (d, s) => (d.content || []).map((j: any) => ({ id: j.id, title: j.name, location: [j.location?.city, j.location?.country === "pl" ? "Poland" : j.location?.country].join(", "), hint: j.location?.remote ? "Remote" : j.location?.hybrid ? "Hybrid" : "", url: `https://jobs.smartrecruiters.com/${s}/${j.id}`, published: j.releasedDate })),
  },
};

async function load(company: Company): Promise<{ source: string; total: number; jobs: Job[] }> {
  for (const [source, api] of Object.entries(SOURCES)) {
    const res = await fetch(api.url(company.slug), { cache: "no-store", signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!res?.ok) continue;
    const raw = api.read(await res.json().catch(() => ({})), company.slug);
    if (!raw.length) continue;
    const jobs = raw.filter(r => isSeniorProduct(r.title)).flatMap(r => {
      const text = plain(r.html);
      const type = workType(company.scope, r.location, text, r.hint);
      return type ? [{ id: `${company.slug}:${r.id}`, company: company.name, title: r.title, location: r.location, workType: type, url: r.url, published: r.published, salary: r.salary || salaryFrom(text), text: text.slice(0, 6000), ...fit(r.title, text) }] : [];
    });
    return { source, total: raw.length, jobs };
  }
  throw new Error("No public feed found"); // thrown so that a failure is not cached for a day
}

const cached = unstable_cache(load, ["jobs-v1"], { revalidate: 60 * 60 * 24 });

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const password = process.env.APP_PASSWORD;
  const owner = !!password && (await cookies()).get(COOKIE)?.value === (await sessionToken(password));
  // Visitors get the standard list only; adding companies is for the owner.
  const extra = ((owner && params.get("add")) || "").split(",").filter(Boolean).slice(0, 15)
    .map(name => ({ name: name.trim().slice(0, 40), slug: name.toLowerCase().replace(/[^a-z0-9-]/g, ""), scope: "warsaw" as const }))
    .filter(c => c.slug);
  const companies: Company[] = [...WARSAW, ...extra, ...EMEA];
  const results = await Promise.all(companies.map(c => cached(c).then(r => ({ c, ...r })).catch(() => ({ c, source: "", total: 0, jobs: [] as Job[] }))));
  return NextResponse.json({
    jobs: params.has("summary") ? [] : results.flatMap(r => r.jobs),
    companies: results.map(r => ({ name: r.c.name, scope: r.c.scope, source: r.source, matches: r.jobs.length, careers: r.c.careers || "" })),
  });
}
