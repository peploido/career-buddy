export type WorkType = "Remote" | "Hybrid" | "On-site" | "Not stated";
export type Job = { id: string; company: string; title: string; location: string; workType: WorkType; url: string; published: string; salary: string; asks: string[]; source: string; text: string };

export const isProduct = (t: string) =>
  /\bproduct (manager|management|lead|owner|director)\b|\b(head|director|vp) of product\b|\bmanager,? product\b|\bprodukt ?manager/i.test(t) &&
  !/product (marketing|design|operations|support|analyst|engineer|data)|\b(intern|internship|werkstudent|working student)\b/i.test(t);
export const isSenior = (t: string) => /\b(senior|sr|staff|principal|lead|group|head|director|vp)\b/i.test(t);

const EUROPE = /\b(europe|european|emea|eu|uk|united kingdom|england|scotland|london|manchester|ireland|dublin|poland|polska|warsaw|warszawa|krak[oó]w|wroc[lł]aw|gda[nń]sk|germany|deutschland|berlin|munich|münchen|hamburg|cologne|köln|frankfurt|france|paris|spain|madrid|barcelona|portugal|lisbon|porto|netherlands|amsterdam|belgium|brussels|luxembourg|switzerland|zurich|zürich|austria|vienna|italy|milan|rome|sweden|stockholm|norway|oslo|denmark|copenhagen|finland|helsinki|estonia|tallinn|latvia|riga|lithuania|vilnius|czech|czechia|prague|slovakia|bratislava|slovenia|croatia|hungary|budapest|romania|bucharest|bulgaria|sofia|greece|athens|serbia|belgrade|ukraine|cyprus|malta|iceland)\b/i;
export const inEurope = (s: string) => EUROPE.test(s);
export const inPoland = (s: string) => /\b(warsaw|warszawa|poland|polska)\b/i.test(s);

export function workType(location: string, description: string, hint = ""): WorkType {
  const where = `${location} ${hint}`;
  if (/on-?site|in.?office/i.test(hint)) return "On-site";
  if (/hybrid/i.test(where)) return "Hybrid";
  if (/remote/i.test(where)) return "Remote";
  return /\bhybrid\b/i.test(description) ? "Hybrid" : "Not stated";
}

/** The owner's list: listed Warsaw companies show every non-junior PM role in Poland or remote in Europe; others show senior remote roles in Europe. */
export function forOwner(j: Pick<Job, "title" | "location" | "workType">, listed: boolean) {
  if (j.workType === "On-site" || /\b(junior|associate)\b/i.test(j.title)) return false;
  if (listed && inPoland(j.location)) return true;
  return j.workType === "Remote" && inEurope(j.location) && (listed || isSenior(j.title));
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
  const d = html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&rsquo;/g, "'").replace(/&nbsp;/g, " ").replace(/&mdash;|&ndash;/g, "-").replace(/&amp;/g, "&");
  return d.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function salaryFrom(text: string) {
  const amount = String.raw`(?:[$€£]\s?\d[\d,. ]*\d\s?[kK]?|\d{1,3}(?:[ ,.]\d{3})+\s?(?:PLN|EUR|USD|GBP|zł))`;
  return text.match(new RegExp(`${amount}\\s*(?:-|–|—|to)\\s*${amount}(?:\\s?(?:PLN|EUR|USD|GBP))?`))?.[0].trim() || "";
}
