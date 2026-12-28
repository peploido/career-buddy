export type Company = { name: string; slug: string; careers?: string; scope: "warsaw" | "emea" };
export type Job = { id: string; company: string; title: string; location: string; workType: "Remote" | "Hybrid" | "Not stated"; url: string; published: string; salary: string; fit: number; matched: string[]; text: string };

const w = (name: string, slug: string, careers: string): Company => ({ name, slug, careers, scope: "warsaw" });
const e = (name: string, slug: string): Company => ({ name, slug, scope: "emea" });
export const WARSAW: Company[] = [
  w("Asana", "asana", "https://asana.com/jobs"), w("Box", "boxinc", "https://careers.box.com"),
  w("Netflix", "netflix", "https://explore.jobs.netflix.net/careers"), w("HelloFresh", "hellofresh", "https://careers.hellofresh.com"),
  w("Google", "google", "https://www.google.com/about/careers/applications/jobs/results/?location=Warsaw&q=product%20manager"),
  w("Microsoft", "microsoft", "https://jobs.careers.microsoft.com"), w("Meta", "meta", "https://www.metacareers.com/jobs"),
  w("Nvidia", "nvidia", "https://jobs.nvidia.com"), w("Snowflake", "snowflake", "https://careers.snowflake.com"),
  w("Visa", "visa", "https://corporate.visa.com/en/jobs"), w("Samsung", "samsung", "https://www.samsung.com/pl/aboutsamsung/careers/"),
  w("Allegro", "allegro", "https://allegro.jobs"), w("Docplanner", "docplanner", "https://www.docplanner.com/career"),
  w("Booksy", "booksy", "https://booksy.com/career"),
];
export const EMEA: Company[] = [
  e("GitLab", "gitlab"), e("Figma", "figma"), e("Stripe", "stripe"), e("Datadog", "datadog"), e("Amplitude", "amplitude"),
  e("Airtable", "airtable"), e("Databricks", "databricks"), e("Twilio", "twilio"), e("Elastic", "elastic"), e("Canonical", "canonical"),
  e("Vercel", "vercel"), e("Linear", "linear"), e("Notion", "notion"), e("Deel", "deel"),
];

export const isSeniorProduct = (title: string) =>
  /product (manager|management|lead|owner)|manager,? product\b/i.test(title) &&
  /\b(senior|sr|staff|principal|lead|group)\b/i.test(title) &&
  !/product (marketing|design|operations|support|analyst)/i.test(title);

/** Returns the work type to show, or null when the role should be hidden. */
export function workType(scope: Company["scope"], location: string, description: string, hint = ""): Job["workType"] | null {
  const where = `${location} ${hint}`.toLowerCase();
  const remote = /remote/.test(where);
  const inPoland = /warsaw|warszawa|poland|polska/.test(where);
  const inRegion = inPoland || /emea|europe|\beu\b/.test(where);
  if (/on-?site/.test(hint.toLowerCase())) return null;
  if (remote && inRegion) return "Remote";
  if (scope !== "warsaw" || !inPoland) return null;
  if (/hybrid/.test(where) || /\bhybrid\b/i.test(description)) return "Hybrid";
  return "Not stated";
}

const FIT: [string, number, RegExp][] = [
  ["B2B SaaS", 15, /\bb2b\b|\bsaas\b/i],
  ["Growth and PLG", 15, /product[- ]led|\bplg\b|\bgrowth\b|activation|conversion|onboarding|self[- ]serve/i],
  ["Pricing and packaging", 15, /pricing|packaging|monetization|monetisation/i],
  ["Platform and integrations", 15, /platform|integrations?\b|\bapis?\b|marketplace/i],
  ["AI", 15, /\bai\b|\bllms?\b|machine learning|agentic/i],
  ["UX and design systems", 10, /design system|user experience|\bux\b/i],
  ["Experimentation and data", 10, /a\/b test|experiment|analytics|\bmetrics\b/i],
  ["Mobile", 5, /\bmobile\b|\bios\b|android/i],
];
export function fit(title: string, description: string) {
  const hits = FIT.filter(([, , re]) => re.test(`${title} ${description}`));
  return { fit: hits.reduce((n, h) => n + h[1], 0), matched: hits.map(h => h[0]) };
}

// Same age bands as FreshApply (MIT, github.com/tolaniomitokun/freshapply), without its repost penalty.
export function freshness(published: string, now = Date.now()) {
  const t = Date.parse(published);
  if (Number.isNaN(t)) return null;
  const h = Math.max(0, (now - t) / 36e5);
  const bands: [number, number][] = [[6, 100], [24, 90], [48, 80], [72, 70], [168, 55], [336, 35], [720, 15]];
  return bands.find(([max]) => h <= max)?.[1] ?? 5;
}

export function plain(html = "") {
  const decoded = html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, " ").replace(/&mdash;|&ndash;/g, "-").replace(/&amp;/g, "&");
  return decoded.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function salaryFrom(text: string) {
  const amount = String.raw`(?:[$€£]\s?\d[\d,. ]*\d\s?[kK]?|\d{1,3}(?:[ ,.]\d{3})+\s?(?:PLN|EUR|USD|GBP|zł))`;
  const m = text.match(new RegExp(`${amount}\\s*(?:-|–|—|to)\\s*${amount}(?:\\s?(?:PLN|EUR|USD|GBP))?`));
  return m ? m[0].trim() : "";
}
