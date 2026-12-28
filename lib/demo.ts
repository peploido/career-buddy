// Entirely fictional: invented person, employers, schools and applications.
export const DEMO_CV = `Alex Nowak (fictional demo candidate)
Senior Product Manager, Warsaw, Poland

Key results
Raised trial-to-paid conversion from 8% to 11% through onboarding A/B tests.
Launched a usage-based add-on that reached EUR 1.2M annual recurring revenue.
Cut integration setup time from 9 days to 2.

Experience
Senior Product Manager
Bluefern Software
Mar 2022 - Present
Own activation, pricing and packaging for a B2B SaaS scheduling platform.
Run product-led growth experiments with Amplitude; set the roadmap with cross-functional stakeholders.
Mentor two product managers.

Product Manager
Harbourline Pay
Jun 2019 - Feb 2022
Built payments and billing APIs used by 300 marketplace sellers.
Led user research and the go-to-market for the mobile app on iOS and Android.

UX Designer
Studio Kestrel
Sep 2017 - May 2019
Designed web products and ran usability tests.

Education
MSc Computer Science, Vistula Institute of Technology, 2017
Postgraduate diploma in Product Design, Northgate School of Design, 2018

Skills
Product analytics, A/B testing, user research, roadmapping, pricing, APIs`;

const card = (id: string, company: string, title: string, stage: string, note: string, text: string) => ({ id: `demo:${id}`, company, title, url: "", text, note, stage });
export const demoCards = () => [
  card("1", "Northwind Labs", "Senior Product Manager, Growth", "Saved", "", "Product-led growth, A/B testing, pricing, product analytics, SQL, stakeholders."),
  card("2", "Tidepool", "Staff Product Manager, Platform", "Interview", "Recruiter call on Thursday", "Developer platform, APIs, integrations, AI, roadmap, SQL."),
  card("3", "Lanternworks", "Senior Product Manager, Billing", "Applied", "", "Billing and payments, pricing, B2B SaaS, stakeholders."),
  card("4", "Quillby", "Group Product Manager", "Saved", "", "Design system, UX, people management, roadmap."),
];
