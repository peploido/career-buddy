// [name, board slug]. A slug with no public feed is reported in the app, not guessed around.
type C = [string, string];
export const LISTED: (C | [string, string, string])[] = [
  ["Asana", "asana", "https://asana.com/jobs"], ["Box", "boxinc", "https://careers.box.com"], ["Netflix", "netflix", "https://explore.jobs.netflix.net/careers"], ["HelloFresh", "hellofresh", "https://careers.hellofresh.com"],
  ["Google", "google", "https://www.google.com/about/careers/applications/jobs/results/?location=Warsaw&q=product%20manager"], ["Microsoft", "microsoft", "https://jobs.careers.microsoft.com"], ["Meta", "meta", "https://www.metacareers.com/jobs"],
  ["Nvidia", "nvidia", "https://jobs.nvidia.com"], ["Snowflake", "snowflake", "https://careers.snowflake.com"], ["Visa", "Visa", "https://corporate.visa.com/en/jobs"], ["Samsung", "samsung", "https://www.samsung.com/pl/aboutsamsung/careers/"],
  ["Allegro", "Allegro", "https://allegro.jobs"], ["Docplanner", "docplanner", "https://www.docplanner.com/career"], ["Booksy", "booksy", "https://booksy.com/career"],
];
const names = (s: string): C[] => s.split(",").map(x => { const [n, slug] = x.trim().split(":"); return [n, slug || n.toLowerCase().replace(/[^a-z0-9]/g, "")]; });
export const OTHERS = names(`Brex, Coinbase, Grammarly, Gong:gongio, OneTrust, Samsara, Scale AI:scaleai, DeepL, Perplexity, Ramp, Replit, Sierra, N26, Monzo,
Contentful, Doctolib, Trustpilot, Glovo, Cabify, Skyscanner, Zalando, Tide, Pinterest, Reddit, Discord, Duolingo, Oyster, Raisin,
Sorare, Payfit, Swile, Aircall, Dataiku, Mirakl, SoundCloud, Babbel, Taxfix, Trade Republic:traderepublicbank, Forto, Grover, Scalable Capital:scalablecapital, Lendable,
Thought Machine:thoughtmachine, Beamery, Multiverse, Zopa, Starling:starlingbank, Vitesse, Supercell, Kahoot, Voi:voi, Epidemic Sound:epidemicsound, Lokalise, Printful, Veriff, Nord Security:nordsecurity,
Hostinger, Packhelp`);
// Companies the owner follows. Shown by the same rules as LISTED, with a search link when there is no public feed.
export const WATCHED = names(`GitLab, n8n, Grafana Labs:grafanalabs, Supabase, ClickHouse, Wrike, Hostaway, JetBrains, Kraken:kraken.com, Airalo, PostHog, Attio, Tealium, Zyte,
Personio, Miro:realtimeboardglobal, Deel, Remote:remotecom, Contentsquare, Sentry, OLX Group:olx, Brainly, LiveChat, Text:textcom, Synerise, Comarch, CD Projekt:cdprojektred, Netguru,
Ramp Network:rampnetwork, Tidio, Displate, XTB, G2A, Brainhub, OpenAI, Anthropic, Mistral AI:mistral, Hugging Face:huggingface, ElevenLabs, Synthesia, Stability AI:stabilityai, Runway:runwayml,
LangChain, Pinecone, Weaviate, Cohere, Writer, Glean:gleanwork, Harvey, Dust, Sana, Poolside, Baseten, Vercel, Cloudflare, Datadog,
Elastic, MongoDB, Redis, Confluent, HashiCorp, Docker, CircleCI, LaunchDarkly, Amplitude, Mixpanel, Segment, RudderStack, Fivetran, Airbyte,
dbt Labs:dbtlabsinc, Databricks, Cockroach Labs:cockroachlabs, Atlassian, monday.com:mondaycom, ClickUp, Notion, Airtable, Smartsheet, Salesforce, HubSpot:hubspotjobs, Pipedrive, Intercom, Zendesk,
Freshworks, Gainsight, ChurnZero, Planhat, Chargebee, Paddle, Productboard, Aha!:aha, Wise:Wise, Revolut, SumUp, Adyen, Mollie, Klarna,
Checkout.com:checkoutcom, Stripe, PayU, PayPal, Tink, TrueLayer, GoCardless, Marqeta, Solaris:solarisbank, Banking Circle:bankingcircle, Pleo, Spendesk, Airwallex, Rapyd,
Mambu, Celonis, Typeform, Factorial, TravelPerk, Qonto, Alan, Back Market:backmarket, Vinted, Bolt:boltv2, Wolt, Delivery Hero:DeliveryHero, GetYourGuide, Omio,
Flix, Mews, Klaviyo, Bloomreach, commercetools, Storyblok, Algolia, Optimizely, Dynamic Yield:dynamicyield, Insider:useinsider, Yotpo, Gorgias, Recharge, Shopify,
BigCommerce, AB Tasty:abtasty, Snyk, Wiz:wizinc, 1Password:1password, Okta, Auth0, CrowdStrike, Palo Alto Networks:PaloAltoNetworks2, Check Point:checkpoint, Darktrace, Aiven, OVHcloud, Scaleway,
SUSE, Canonical, Red Hat:redhat, Amazon, Adobe, SAP, Oracle, IBM, Spotify, Booking.com:bookingcom, Uber, Airbnb, eBay, Tripadvisor,
Bending Spoons:bendingspoons, Automattic, Zapier, Buffer, Figma, Dropbox, DocuSign, Twilio, Semrush, RTB House:rtbhouse, Snowplow, Payhawk, Onfido, Sumo Logic:sumologic,
New Relic:newrelic, PagerDuty, Fastly, DigitalOcean:digitalocean98, Heroku, Prisma, Temporal:temporaltechnologies, Retool, Linear`);
export const careersSearch = (name: string) => `https://www.google.com/search?q=${encodeURIComponent(`${name} careers product manager`)}`;
