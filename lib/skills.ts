export type Skill = { name: string; re: RegExp; course?: [string, string] };

export const SKILLS: Skill[] = [
  { name: "B2B SaaS", re: /\bb2b\b|\bsaas\b/i },
  { name: "Product-led growth", re: /product[- ]led|\bplg\b|self[- ]serve|\bactivation\b|\bgrowth (team|loop|product|strategy)/i, course: ["ProductLed: PLG fundamentals", "https://productled.com/plg-fundamentals"] },
  { name: "Pricing and monetisation", re: /\bpricing\b|packaging|moneti[sz]ation/i, course: ["Coursera: pricing psychology lecture", "https://www.coursera.org/lecture/pricing-strategy/pricing-psychology-TjL8x"] },
  { name: "A/B testing", re: /a\/b[- ]test|experimentation|split test/i, course: ["Udacity: A/B Testing", "https://www.udacity.com/course/ab-testing--ud257"] },
  { name: "Product analytics", re: /analytics|amplitude|mixpanel|data[- ]driven|\bkpis?\b|\bmetrics\b/i, course: ["Pendo: product-led certification", "https://www.pendo.io/product-led/certification-course/"] },
  { name: "SQL", re: /\bsql\b|snowflake|bigquery/i, course: ["Mode: SQL tutorial", "https://mode.com/sql-tutorial"] },
  { name: "AI and LLMs", re: /\bai\b|\bllms?\b|machine learning|generative|agentic/i, course: ["Coursera: Generative AI for Everyone", "https://www.coursera.org/learn/generative-ai-for-everyone"] },
  { name: "APIs and integrations", re: /\bapis?\b|integrations?\b|webhooks?/i },
  { name: "Platform products", re: /platform (product|team|capabilit)|developer (platform|experience)|infrastructure/i },
  { name: "Design systems", re: /design system|component library|design tokens/i, course: ["Gymnasium: Design Systems for PMs", "https://thegymnasium.com/courses/course-v1:GYM+020+0/about"] },
  { name: "UX and user research", re: /user research|\bux\b|usability|customer (discovery|interviews?)|product discovery/i },
  { name: "Mobile", re: /\bmobile\b|\bios\b|\bandroid\b/i },
  { name: "Go-to-market", re: /go[- ]to[- ]market|\bgtm\b|product launch/i },
  { name: "Roadmapping and prioritisation", re: /road[- ]?map|prioriti[sz]/i },
  { name: "Stakeholder management", re: /stakeholder|cross[- ]functional/i },
  { name: "Payments and fintech", re: /payments?\b|fintech|\bbilling\b|banking/i },
  { name: "Marketplace", re: /marketplace|two[- ]sided/i },
  { name: "People leadership", re: /(manag|mentor|coach|lead)\w* (a team of )?(product managers|pms)\b|people management|direct reports/i },
];

export const detect = (text: string) => SKILLS.filter(s => s.re.test(text)).map(s => s.name);

/** Share of the skills a posting mentions that the CV also shows. Short lists are damped so 1 of 1 is not 100. */
export function match(asks: string[], cv: string) {
  const have = new Set(detect(cv));
  const matched = asks.filter(a => have.has(a));
  return { score: asks.length && cv.trim() ? Math.round((100 * matched.length) / Math.max(asks.length, 4)) : null, matched, missing: asks.filter(a => !have.has(a)) };
}
