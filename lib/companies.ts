// [name, board slug]. A slug with no public feed is reported in the app, not guessed around.
type C = [string, string];
export const LISTED: (C | [string, string, string])[] = [
  ["Asana", "asana", "https://asana.com/jobs"], ["Box", "boxinc", "https://careers.box.com"], ["Netflix", "netflix", "https://explore.jobs.netflix.net/careers"], ["HelloFresh", "hellofresh", "https://careers.hellofresh.com"],
  ["Google", "google", "https://www.google.com/about/careers/applications/jobs/results/?location=Warsaw&q=product%20manager"], ["Microsoft", "microsoft", "https://jobs.careers.microsoft.com"], ["Meta", "meta", "https://www.metacareers.com/jobs"],
  ["Nvidia", "nvidia", "https://jobs.nvidia.com"], ["Snowflake", "snowflake", "https://careers.snowflake.com"], ["Visa", "Visa", "https://corporate.visa.com/en/jobs"], ["Samsung", "samsung", "https://www.samsung.com/pl/aboutsamsung/careers/"],
  ["Allegro", "Allegro", "https://allegro.jobs"], ["Docplanner", "docplanner", "https://www.docplanner.com/career"], ["Booksy", "booksy", "https://booksy.com/career"],
];
const names = (s: string): C[] => s.split(",").map(x => { const [n, slug] = x.trim().split(":"); return [n, slug || n.toLowerCase().replace(/[^a-z0-9]/g, "")]; });
export const OTHERS = names(`GitLab, Figma, Stripe, Datadog, Amplitude, Airtable, Databricks, Twilio, Elastic, Canonical, Vercel, Linear, Notion, Deel,
Airbnb, Brex, Coinbase, Grammarly, Gong:gongio, OneTrust, Samsara, Scale AI:scaleai, Anthropic, OpenAI, Mistral, Cohere, ElevenLabs, DeepL, Perplexity, Ramp, Replit, Harvey, Zapier, Writer, Sierra,
N26, Monzo, Wise:Wise, GetYourGuide, Adyen, SumUp, Contentful, Celonis, Personio, Delivery Hero:DeliveryHero, Klarna, Spotify, Bolt:boltv2, Vinted, Back Market:backmarket, Doctolib, Qonto, Pleo, Trustpilot, Typeform, Glovo, Cabify,
Skyscanner, Zalando, Tide, GoCardless, Miro:realtimeboardglobal, Intercom, HubSpot:hubspotjobs, MongoDB, Cloudflare, Okta, Dropbox, Pinterest, Reddit, Discord, Duolingo, Remote:remotecom, Oyster, Revolut, Zendesk, Pipedrive, Mollie, Raisin, Sorare, Payfit, Alan, Swile, Aircall, Algolia, Dataiku, Mirakl, Contentsquare,
Flix:flix, SoundCloud, Babbel, Taxfix, Trade Republic:traderepublicbank, Forto, Grover, Scalable Capital:scalablecapital, Lendable, Thought Machine:thoughtmachine, Truelayer, Snyk, Synthesia, Beamery, Multiverse, Zopa, Starling:starlingbank, Vitesse, Wolt, Supercell, Kahoot, Voi:voi, Epidemic Sound:epidemicsound, Lokalise, Printful, Veriff, Nord Security:nordsecurity, Hostinger, Tidio, Brainly, Packhelp, Ramp Network:rampnetwork`);
