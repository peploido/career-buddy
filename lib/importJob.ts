import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import * as cheerio from "cheerio";
import { BOARDS, Raw, get, toJob } from "./feeds";
import type { Job } from "./jobs";

export type Imported = { job: Job; board?: string };
const LENGTH = 8000;
/* eslint-disable @typescript-eslint/no-explicit-any */
const title = (slug: string) => slug.replace(/[-_.]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());

type Ref = { board: string; slug: string; id: string };
/** Recognises links to the job boards that publish an official feed. */
export function boardRef(u: URL): Ref | null {
  const host = u.hostname.toLowerCase();
  const [a, b, c] = u.pathname.split("/").filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return p; } });
  if (/^(job-)?boards(\.eu)?\.greenhouse\.io$/.test(host)) {
    if (a === "embed") { const slug = u.searchParams.get("for"), id = u.searchParams.get("token"); return slug && id ? { board: "Greenhouse", slug, id } : null; }
    return b === "jobs" && c ? { board: "Greenhouse", slug: a, id: c } : null;
  }
  if (host === "jobs.lever.co" && b) return { board: "Lever", slug: a, id: b };
  if (host === "jobs.eu.lever.co" && b) return { board: "Lever EU", slug: a, id: b };
  if (host === "jobs.ashbyhq.com" && b) return { board: "Ashby", slug: a, id: b };
  if (host === "jobs.smartrecruiters.com" && b) return { board: "SmartRecruiters", slug: a, id: b.split("-")[0] };
  return null;
}

async function fromBoard({ board, slug, id }: Ref): Promise<Imported | null> {
  const s = encodeURIComponent(slug), i = encodeURIComponent(id);
  const url = {
    Greenhouse: `https://boards-api.greenhouse.io/v1/boards/${s}/jobs/${i}`,
    Lever: `https://api.lever.co/v0/postings/${s}/${i}`,
    "Lever EU": `https://api.eu.lever.co/v0/postings/${s}/${i}`,
    Ashby: BOARDS.Ashby.url(s),
    SmartRecruiters: `https://api.smartrecruiters.com/v1/companies/${s}/postings/${i}`,
  }[board]!;
  const d: any = await get(url);
  if (!d) return null;
  let raw: Raw | undefined;
  if (board === "Greenhouse") raw = BOARDS.Greenhouse.read({ jobs: [d] }, slug)[0];
  else if (board === "Ashby") raw = BOARDS.Ashby.read(d, slug).find(j => j.id === id);
  else if (board === "SmartRecruiters") {
    raw = BOARDS.SmartRecruiters.read({ content: [d] }, slug)[0];
    raw.html = Object.values(d.jobAd?.sections || {}).map((x: any) => `${x?.title || ""} ${x?.text || ""}`).join(" ");
  } else {
    raw = BOARDS.Lever.read([d], slug)[0];
    raw.html = [d.descriptionPlain, ...(d.lists || []).map((l: any) => `${l.text}: ${l.content}`), d.additionalPlain].filter(Boolean).join(" ");
  }
  if (!raw?.title) return null;
  const company = d.company_name || d.company?.name || title(slug);
  return { job: toJob(raw, slug, company, board, LENGTH), board: slug };
}

/** Reads the schema.org JobPosting data that many careers pages include for search engines. */
export function fromPage(html: string, url: string): Job | null {
  const $ = cheerio.load(html);
  const found: any[] = [];
  const walk = (n: any) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== "object") return;
    if ([n["@type"]].flat().includes("JobPosting")) found.push(n);
    if (n["@graph"]) walk(n["@graph"]);
  };
  $('script[type="application/ld+json"]').each((_, e) => { try { walk(JSON.parse($(e).text())); } catch {} });
  const p = found.length === 1 ? found[0] : null; // several postings means a list page, not one job
  if (!p?.title) return null;
  const org = typeof p.hiringOrganization === "string" ? p.hiringOrganization : p.hiringOrganization?.name;
  const place = (l: any) => [l?.address?.addressLocality, l?.address?.addressCountry?.name || l?.address?.addressCountry].filter(x => typeof x === "string").join(", ") || (typeof l?.name === "string" ? l.name : "");
  const where = [...[p.jobLocation || []].flat().map(place), ...[p.applicantLocationRequirements || []].flat().map(place)].filter(Boolean);
  const pay = p.baseSalary?.value;
  const salary = pay?.minValue && pay?.maxValue ? `${Number(pay.minValue).toLocaleString("en-US")} - ${Number(pay.maxValue).toLocaleString("en-US")} ${p.baseSalary.currency || ""}`.trim() : "";
  const host = new URL(url).hostname.replace(/^www\./, "");
  return toJob({ id: url, title: String(p.title).trim(), company: org || title(host.split(".").slice(-2)[0]), location: [...new Set(where)].join(", "), hint: p.jobLocationType === "TELECOMMUTE" ? "Remote" : "", url, published: String(p.datePosted || ""), salary, html: String(p.description || "") }, "url", host, host, LENGTH);
}

export function privateAddress(ip: string) {
  const v4 = ip.toLowerCase().replace(/^::ffff:/, "");
  if (isIP(v4) === 4) {
    const [a, b] = v4.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128);
  }
  return !/^[23]/.test(v4); // only global unicast IPv6
}

/** Fetches a public web page. Each redirect is checked, so a link cannot reach internal addresses. */
async function page(start: string): Promise<{ html: string; url: string } | null> {
  let url = new URL(start);
  for (let hop = 0; hop < 5; hop++) {
    if (!/^https?:$/.test(url.protocol) || url.port || isIP(url.hostname.replace(/[[\]]/g, ""))) return null;
    const found = await lookup(url.hostname, { all: true });
    if (!found.length || found.some(a => privateAddress(a.address))) return null;
    const res = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(12000), headers: { "User-Agent": "Mozilla/5.0 (compatible; CareerBuddy/2.0)", Accept: "text/html" } });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) { url = new URL(next, url); continue; }
    if (!res.ok || !/html/.test(res.headers.get("content-type") || "") || !res.body) return null;
    let html = "";
    const decoder = new TextDecoder();
    for await (const chunk of res.body as any) { html += decoder.decode(chunk, { stream: true }); if (html.length > 4e6) break; }
    return { html, url: url.href };
  }
  return null;
}

export async function importJob(link: string): Promise<Imported | null> {
  const u = new URL(link);
  const ref = boardRef(u);
  if (ref) { const found = await fromBoard(ref).catch(() => null); if (found) return found; }
  if (/(^|\.)linkedin\.com$|(^|\.)indeed\.com$/.test(u.hostname)) return null; // these block automated reading
  // Many companies show a Greenhouse job on their own site, marked by gh_jid.
  const gh = u.searchParams.get("gh_jid");
  if (gh) { const found = await fromBoard({ board: "Greenhouse", slug: u.hostname.replace(/^www\./, "").split(".").slice(-2)[0], id: gh }).catch(() => null); if (found) return found; }
  const got = await page(link).catch(() => null);
  if (!got) return null;
  const moved = boardRef(new URL(got.url));
  if (moved && !ref) { const found = await fromBoard(moved).catch(() => null); if (found) return found; }
  const job = fromPage(got.html, got.url);
  return job ? { job } : null;
}
