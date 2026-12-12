// Central content for the RV park funnel (rebuilt 2026-12-02).
//
// Sources: Falcon Ridge Digital's own published wording on falconridgedigital.com
// (home, /strategy-proposal/, /conversion-launchpad-rv/, /fundamentals/middleman-tax/,
// fetched 2026-10-12/13) and the client's offer sheet. No guarantee, no
// testimonials, no invented results. No prices on the page (user rule 2026-10-13).
//
// Copy rule from Bryce (call, 2026-12): no em dashes anywhere in visible copy.
// He writes his own copy and does not want it to read as AI-written.

export const site = {
  name: "Falcon Ridge Digital",
  legalName: "Falcon Ridge Digital",
  eyebrow: "For RV park and campground owners",
  headline: "Get more direct bookings and stop paying commission on your own guests.",
  headlineHighlights: ["direct", "bookings"],
  sub: "We build the system that brings campers straight to your website, keeps their contact info in your hands, and shows you exactly which marketing filled your sites. You keep your reservation software. You keep the commission.",
  trustLine: "Free strategy audit. No contract to talk. Works with the reservation software you already use.",
  description:
    "Falcon Ridge Digital helps RV parks and campgrounds get more direct bookings, cut OTA commissions and own their guest data. Book a free consultation.",
  email: "help@falconridgedigital.com",
  phone: "(801) 900-6025",
  phoneHref: "tel:+18019006025",
  // Single source of truth for robots, sitemap, canonical, OG, and JSON-LD.
  // NEXT_PUBLIC_SITE_URL may override (e.g. local); production needs no env var.
  url:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://book.falconridgedigital.com",
  mainSite: "https://falconridgedigital.com",
  founder: "Bryce MacCabe",
  sisterCompany: { name: "Falcon Ridge Real Estate", url: "https://falconridgerealestate.com" },
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/falconridgedigital" },
    { label: "Facebook", href: "https://www.facebook.com/falconridgedigital/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/falcon-ridge-digital/" },
  ],
  legal: [
    { label: "Privacy Policy", href: "https://falconridgedigital.com/privacy-policy/" },
    { label: "Terms & Conditions", href: "https://falconridgedigital.com/terms-conditions/" },
  ],
} as const;

// The one button on the page. Every instance scrolls to the on-page calendar.
export const CTA_LABEL = "Book Your Consultation";

// The problem: Falcon Ridge's "middleman tax", said the way an RV park owner feels it.
export const problem = {
  eyebrow: "The middleman tax",
  title: "Every booking that comes through a booking site costs you twice.",
  body: "First you pay the commission. Then you lose the camper, because the site keeps their details and lists your park right next to the cheapest one down the road. Next season you pay again to win back a guest who already stayed with you.",
  points: [
    {
      title: "Commission on every stay",
      body: "Booking sites can take 10% to 15% of each reservation they send you. Over a busy season that adds up fast.",
    },
    {
      title: "Guest data you never see",
      body: "The platform owns the relationship. You can't email or text those campers to bring them back next year.",
    },
    {
      title: "Spend you can't trace",
      body: "Your ads, listings and website aren't connected, so you can't tell which dollar actually filled a site.",
    },
  ],
};

// What Falcon Ridge Digital offers, in four plain pieces (their modules).
export const offer = {
  eyebrow: "What we build for your park",
  title: "A direct booking engine you own.",
  body: "Four pieces, set up and run by our team, so more campers find you and book with you directly.",
  pieces: [
    {
      title: "Tracking and a guest CRM",
      body: "Every call, form and booking lands in one place you own, tagged with the channel that brought it in.",
    },
    {
      title: "Google Maps and local listings",
      body: "Your park shows up when campers search nearby, with listings that send them to your own booking page.",
    },
    {
      title: "Paid ads that book sites",
      body: "Google, Meta and Microsoft ads aimed at campers ready to book, measured by reservations, not clicks.",
    },
    {
      title: "Email and text that bring guests back",
      body: "Automatic messages to past guests before peak season, so repeat stays come to you and not the booking sites.",
    },
  ],
};

// How it works: the three steps from their home page, shortened.
export const steps = [
  {
    label: "Free strategy audit",
    body: "We look at your website, tracking, listings and ads and show you exactly where bookings and money are leaking.",
  },
  {
    label: "We build your engine",
    body: "Our team sets up the tracking, CRM, listings and campaigns and handles the technical work. You keep running your park.",
  },
  {
    label: "We keep tuning it",
    body: "Every month we use your own booking data to improve results and keep you ahead of the parks around you.",
  },
];

// Credibility: Falcon Ridge Digital's own published numbers.
export const proof = {
  eyebrow: "Why Falcon Ridge",
  title: "Built by people who own property too.",
  body: "We own real estate through our sister company, Falcon Ridge Real Estate. We built this engine to fill our own properties, so we know what an empty site costs.",
  stats: [
    { value: "1,500+", label: "Real estate assets marketed" },
    { value: "$850M", label: "In ad spend managed" },
    { value: "15+", label: "Years in real estate marketing" },
    { value: "100%", label: "Of your guest data stays yours" },
  ],
};

// The owner's math, from their /strategy-proposal/ page.
export const ownersMath = {
  title: "The owner's math",
  body: "Cut $10,000 a year in booking site commissions and, at an 8% cap rate, your park is worth about $125,000 more.",
};

export const faqs: { q: string; a: string }[] = [
  {
    q: "Do I have to switch my reservation software?",
    a: "No. Everything we build works alongside the system you already use. Your team keeps working the way it does today.",
  },
  {
    q: "How soon will I see results?",
    a: "Most owners see more direct bookings and a lower cost per booking within the first 60 to 90 days, once clean data starts coming in. It keeps improving from there.",
  },
  {
    q: "Who owns the guest data?",
    a: "You do. All of it. We set everything up so guest details go into your own system, not ours and not a booking site's.",
  },
  {
    q: "What happens on the consultation?",
    a: "We talk through your park, your goals and where your bookings come from today. Then we share what we found and the plan we'd recommend. No pressure.",
  },
];

// Shown on the gated /confirmation page. Set a Vimeo ID to show a video.
export const confirmationVideo: { vimeoId: string | null; title: string } = {
  vimeoId: null,
  title: "Watch this before we talk",
};

// Booking form qualifiers. Labels map to GHL contact custom fields of the same name.
export const ASSET_TYPES = [
  "RV Park or Campground",
  "RV Resort",
  "Multiple parks (portfolio or management company)",
  "Glamping",
  "Other rentable property",
] as const;
export const SITE_COUNTS = ["Under 50 sites", "50 to 150 sites", "150 to 300 sites", "300+ sites"] as const;
export const OBJECTIVES = [
  "More direct bookings",
  "Fewer booking site commissions",
  "Fill the off season",
  "Launch or fill a new park",
  "Track what my marketing is doing",
] as const;
