import type { Job } from "./jobs";

// Entirely fictional: invented person, companies and roles.
const ago = (hours: number) => new Date(Date.now() - hours * 36e5).toISOString();
const job = (id: string, company: string, title: string, location: string, workType: Job["workType"], hours: number, fit: number, salary: string, matched: string[]): Job => ({
  id: `demo:${id}`, company, title, location, workType, url: "", published: ago(hours), salary, fit, matched,
  text: `${company} is a fictional company used for this demo. This role owns a product area from discovery to launch.`,
});
export const demoJobs = (): Job[] => [
  job("1", "Northwind Labs", "Senior Product Manager, Growth", "Remote, EMEA", "Remote", 4, 85, "€85,000 - €105,000", ["B2B SaaS", "Growth and PLG", "Experimentation and data"]),
  job("2", "Tidepool", "Staff Product Manager, Platform", "Warsaw, Poland", "Hybrid", 30, 70, "", ["Platform and integrations", "AI"]),
  job("3", "Lanternworks", "Senior Product Manager, Billing", "Remote, Europe", "Remote", 110, 60, "€80,000 - €95,000", ["Pricing and packaging", "B2B SaaS"]),
  job("4", "Quillby", "Group Product Manager", "Warsaw, Poland", "Hybrid", 500, 40, "", ["UX and design systems"]),
];
export const demoCards = () => demoJobs().map((j, i) => ({ id: j.id, company: j.company, title: j.title, url: "", text: j.text, note: i === 1 ? "Recruiter call on Thursday" : "", stage: ["Saved", "Interview", "Applied", "Saved"][i] }));
