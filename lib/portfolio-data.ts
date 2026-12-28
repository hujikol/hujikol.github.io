export const SITE_PROFILE = {
  name: "Nicholas Nanda",
  role: "IT Business Analyst",
  location: "Indonesia",
  email: "nikolasnanda@gmail.com",
  github: "https://github.com/hujikol",
  instagram: "https://www.instagram.com/nicholas_nanda",
} as const;

export const PRACTICE_SCOPE = [
  {
    index: "01",
    title: "Discovery & Process Mapping",
    detail:
      "Documenting current workflows, surfacing manual handoffs, and framing problem scope before solutions are built.",
  },
  {
    index: "02",
    title: "Requirements & System Specs",
    detail:
      "Writing functional requirements, user stories, data rules, and edge cases so stakeholders and developers share one contract.",
  },
  {
    index: "03",
    title: "UAT & Release Alignment",
    detail:
      "Coordinating acceptance scenarios, triaging defects, and confirming rollout readiness across business and engineering teams.",
  },
] as const;

export const PROJECT_CATEGORIES = [
  "All",
  "Process & Discovery",
  "Requirements & Systems",
  "UAT & Delivery",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export interface ProjectShowcaseFrame {
  fig: string;
  title: string;
  quote: string;
  context: string;
  dimensions: string;
  layout: "lead-left" | "stagger-right" | "center-solo";
  boxTone: "sun" | "cobalt" | "ice";
  diagramKind:
    | "economy"
    | "rules"
    | "uat"
    | "workflow"
    | "handoff"
    | "roadmap";
  src?: string;
  isPlaceholder: boolean;
}

export interface ProjectSlot {
  id: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  role: string;
  status: string;
  sector: string;
  starCoordLabel: string;
  starTone: "gold" | "cyan" | "violet" | "emerald";
  coverSrc?: string;
  summary: string;
  problemContext: string;
  analysisApproach: string;
  deliverables: string[];
  outcome: string;
  timeframe: string;
  showcaseFrames: ProjectShowcaseFrame[];
}

export const PROJECT_SLOTS: ProjectSlot[] = [
  {
    id: "BA-01",
    category: "Requirements & Systems",
    title: "Sunflower Land",
    role: "UIX Designer & Open-Source Contributor",
    status: "Shipped Case Study",
    sector: "SECTOR 01 / HELIOS",
    starCoordLabel: "RA 06h 18m / +24 deg",
    starTone: "gold",
    coverSrc: "/projects/sunflower-banner.jpg",
    summary:
      "State-visibility analysis and merged React UI/UX improvements for an open-source Web3 farming RPG.",
    problemContext:
      "Players managing crafting queues, NFT items, and live auctions faced ambiguous system states: missing ingredient counts, duplicate avatar states, unbounded achievement counters, and cluttered auction timers.",
    analysisApproach:
      "Audited core player journeys to separate actionable system feedback from visual noise, splitting delivery into merged React pull requests and forward-looking UI hierarchy proposals.",
    deliverables: [
      "Crafting item remnants indicator (PR #1238, merged)",
      "NFT-aware farmer bathing state rule (PR #1396, merged)",
      "Completed achievement state cap (PR #1747, merged)",
      "Building progress bar & ready-state concept (adopted in PR #1759)",
      "Bumpkin XP ring & Auctioneer Live/Upcoming split",
    ],
    outcome:
      "Merged five production PRs (#1238, #1396, #1747, #1755, #1761) and shaped community PRs #1759, #1651, and #1766.",
    timeframe: "Open Source Contributions",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Crafting item remnants & state clarity",
        quote:
          "Showing exact resource remnants inside crafting turns repeated inventory checks into immediate player decisions.",
        context:
          "Merged UI update (#1238) surfacing remaining ingredients inside supply-constrained recipes.",
        dimensions: "197 x 339 PX",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "economy",
        src: "/projects/sunflower-crafting.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Building progress & completion states",
        quote:
          "Subtle opacity cues break down under multitasking; explicit progress bars make idle, active, and ready states unmistakable.",
        context:
          "Defined unified Idle, Crafting, and Items Ready indicators across cooking buildings (adopted in PR #1759).",
        dimensions: "1100 x 332 PX",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "uat",
        src: "/projects/sunflower-building.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "Dynamic Bumpkin profile & level ring",
        quote:
          "Consolidating level progress and unspent skill-point alerts around one focal node removes clutter while keeping cues clear.",
        context:
          "Two-stage redesign aligning NFT avatar states, circular XP progress, and unspent skill alerts (PRs #1651 & #1766).",
        dimensions: "1032 x 322 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        src: "/projects/sunflower-profile.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 04",
        title: "Auctioneer: Live vs Upcoming hierarchy",
        quote:
          "Separating active countdowns from upcoming release dates removes duplicate time and stock signals from urgent flows.",
        context:
          "Proposed Live Auction view keeping only active countdown and remaining supply, paired with Upcoming date ranges.",
        dimensions: "760 x 214 PX",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "roadmap",
        src: "/projects/sunflower-auction-live.jpg",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "BA-02",
    category: "Process & Discovery",
    title: "Serangkai.Co",
    role: "System Analyst, Database Designer & UIX",
    status: "Shipped Case Study",
    sector: "SECTOR 02 / VELA",
    starCoordLabel: "RA 11h 44m / +18 deg",
    starTone: "cyan",
    coverSrc: "/projects/serangkai-banner.jpg",
    summary:
      "End-to-end Notary Management System uniting front-desk order intake, Akta deed tracking, and financial accounting.",
    problemContext:
      "On-site discovery with notary staff surfaced six operational risks: abandoned jobs from missing files, missed deadlines, fragmented handoffs, fake order entries, manual scheduling overload, and stakeholder availability drift.",
    analysisApproach:
      "Bridged System Analysis, relational schema design, and UIX across a 6-person team, converting field notes into functional specs, normalized Draw.io data models, and a Tailwind UI design system in Figma.",
    deliverables: [
      "On-site user research & 6 operational bottleneck findings",
      "Functional requirements & sprint documentation",
      "Normalized relational database schema (Draw.io)",
      "Tailwind UI component system, data-entry modals & Figma prototype",
    ],
    outcome:
      "Delivered across a 6-month build and testing cycle plus 3 months of maintenance, replacing scattered spreadsheets with one auditable operations platform.",
    timeframe: "6 mo build + 3 mo maintenance",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Design system & Tailwind UI foundation",
        quote:
          "Standardizing colors, Rubik typography, and reusable components kept a lean 6-person team aligned from discovery to handoff.",
        context:
          "Tokenized color palette, icon conventions, and modular Tailwind UI component rules accelerating frontend delivery.",
        dimensions: "1100 x 932 PX",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "workflow",
        src: "/projects/serangkai-design-system.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Operational modals & data-entry guards",
        quote:
          "Structured modal guards stop incomplete files from slipping downstream and create an auditable trail against fake orders.",
        context:
          "Modal workflows enforcing required documents, deadlines, and role ownership across front-desk and deed stages.",
        dimensions: "1100 x 574 PX",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "handoff",
        src: "/projects/serangkai-modals.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "Interactive UI prototyping flow",
        quote:
          "Clickable prototypes validated scheduling and handoff logic with busy notary staff before engineering committed sprint capacity.",
        context:
          "End-to-end Figma flow linking front-desk intake, Akta document progress, payment reminders, and ledger reporting.",
        dimensions: "1100 x 600 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        src: "/projects/serangkai-proto.jpg",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 04",
        title: "Final notary operations dashboard",
        quote:
          "Unifying document tracking with cash flow and journals replaced scattered spreadsheets with one shared operational view.",
        context:
          "Production UI covering front-desk job monitoring, Akta fulfillment status, and accounting modules.",
        dimensions: "1100 x 590 PX",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "workflow",
        src: "/projects/serangkai-final-1.jpg",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "BA-03",
    category: "UAT & Delivery",
    title: "[Draft Slot] Release Readiness & UAT Governance",
    role: "IT Business Analyst",
    status: "Template Slot",
    sector: "SECTOR 03 / LYRA",
    starCoordLabel: "RA 18h 36m / -12 deg",
    starTone: "emerald",
    summary:
      "Reusable IT BA slot for scenario-based UAT governance, severity triage, and production rollout readiness.",
    problemContext:
      "Late-stage releases stall when testing relies on ad-hoc checks instead of traceable acceptance criteria linked to operational risk. [Replace with your specific release cycle.]",
    analysisApproach:
      "Mapped scenario-based UAT matrices directly to functional specs with explicit defect severity gates and go/no-go checkpoints.",
    deliverables: [
      "Traceable UAT scenario & regression matrix [template]",
      "Defect severity triage & sign-off register [template]",
      "Go-live readiness & rollback runbook [template]",
    ],
    outcome:
      "[Replace with verified launch readiness note, sign-off record, or post-release stabilization summary.]",
    timeframe: "[Quarter / Year]",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "UAT scenario traceability grid",
        quote:
          "UAT succeeds when every stakeholder knows what pass, fail, and deferred mean before day one.",
        context:
          "Template showcase plate. Replace with an anonymized test matrix or release dashboard screenshot.",
        dimensions: "1200 x 800 PX",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "uat",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 02",
        title: "Severity triage & escalation flow",
        quote:
          "Disciplined triage separates launch blockers from fast-follow enhancements so teams ship cleanly.",
        context:
          "Template showcase plate. Replace with your triage workflow chart or sign-off checklist artifact.",
        dimensions: "960 x 960 PX",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "rules",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 03",
        title: "Go-live & rollback checkpoint",
        quote:
          "A rehearsed rollback path turns high-stakes cutovers into calm, auditable engineering operations.",
        context:
          "Template showcase plate. Replace with rollout timeline or post-release retrospective capture.",
        dimensions: "1200 x 760 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "workflow",
        isPlaceholder: true,
      },
    ],
  },
  {
    id: "BA-04",
    category: "Process & Discovery",
    title: "[Draft Slot] Stakeholder Alignment & Roadmap Scoping",
    role: "IT Business Analyst",
    status: "Template Slot",
    sector: "SECTOR 04 / ORION",
    starCoordLabel: "RA 05h 55m / -08 deg",
    starTone: "violet",
    summary:
      "Reusable IT BA slot for reconciling competing requests, defining MVP boundaries, and sequencing milestones.",
    problemContext:
      "When teams submit parallel requests without a shared intake lens, engineering velocity fragments across low-leverage changes. [Replace with your real program context.]",
    analysisApproach:
      "Structured intake reviews around business impact, dependency chains, and delivery effort into a transparent decision log and quarterly roadmap.",
    deliverables: [
      "Stakeholder map & governance cadence [template]",
      "Scope trade-off & decision log [template]",
      "Sequenced MVP & phase-two roadmap [template]",
    ],
    outcome:
      "[Replace with verified alignment milestone, stakeholder sign-off, or shipped phase summary.]",
    timeframe: "[Quarter / Year]",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Stakeholder dependency constellation",
        quote:
          "A roadmap is durable once every downstream dependency has a named owner and clear trigger.",
        context:
          "Template showcase plate. Replace with stakeholder map or workshop synthesis board.",
        dimensions: "1200 x 800 PX",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "handoff",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 02",
        title: "Prioritization matrix & scope boundaries",
        quote:
          "Saying no with documented criteria preserves trust faster than promising everything into an unshippable backlog.",
        context:
          "Template showcase plate. Replace with effort/impact matrix or scope decision record.",
        dimensions: "960 x 960 PX",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "roadmap",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 03",
        title: "Quarterly milestone sequencing",
        quote:
          "Sequencing builds momentum by shipping small verifiable operational wins ahead of structural change.",
        context:
          "Template showcase plate. Replace with roadmap timeline or steering deck excerpt.",
        dimensions: "1200 x 760 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "economy",
        isPlaceholder: true,
      },
    ],
  },
];

export const GALLERY_CATEGORIES = [
  "All",
  "Human Interest",
  "Landscape - Nature",
  "Building",
  "Experimental",
  "Phone Photography",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryItem {
  id: string;
  slotLabel: string;
  title: string;
  category: Exclude<GalleryCategory, "All">;
  src: string;
  alt: string;
  width: number;
  height: number;
  aspectClass: "wide" | "landscape" | "portrait";
  caption: string;
  isPlaceholder: boolean;
  meta: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "hi-01",
    slotLabel: "Human Interest 01",
    title: "Flowers",
    category: "Human Interest",
    src: "/gallery/human-flowers.jpg",
    alt: "Flowers portrait study from the Human Interest series",
    width: 760,
    height: 950,
    aspectClass: "portrait",
    caption: "Portrait study from the Human Interest photography series.",
    isPlaceholder: false,
    meta: "JPG / 760x950 / Human Interest",
  },
  {
    id: "hi-02",
    slotLabel: "Human Interest 02",
    title: "Seriously Daydreaming",
    category: "Human Interest",
    src: "/gallery/human-daydreaming.jpg",
    alt: "Seriously Daydreaming candid portrait study",
    width: 760,
    height: 950,
    aspectClass: "portrait",
    caption: "Candid study from the Human Interest series.",
    isPlaceholder: false,
    meta: "JPG / 760x950 / Human Interest",
  },
  {
    id: "hi-03",
    slotLabel: "Human Interest 03",
    title: "The Joyful Boy",
    category: "Human Interest",
    src: "/gallery/human-joyful-boy.jpg",
    alt: "The Joyful Boy street portrait study",
    width: 760,
    height: 950,
    aspectClass: "portrait",
    caption: "Portrait frame from the Human Interest archive.",
    isPlaceholder: false,
    meta: "JPG / 760x950 / Human Interest",
  },
  {
    id: "hi-04",
    slotLabel: "Human Interest 04",
    title: "Mirror-Mirror on the Ground",
    category: "Human Interest",
    src: "/gallery/human-mirror.jpg",
    alt: "Reflection frame from the Mirror-Mirror on the Ground series",
    width: 760,
    height: 505,
    aspectClass: "landscape",
    caption: "Mirror-Mirror on the Ground study.",
    isPlaceholder: false,
    meta: "JPG / 760x505 / Human Interest",
  },
  {
    id: "hi-05",
    slotLabel: "Human Interest 05",
    title: "Bringharjo Series",
    category: "Human Interest",
    src: "/gallery/human-bringharjo.jpg",
    alt: "Documentary street frame from the Bringharjo series",
    width: 760,
    height: 505,
    aspectClass: "landscape",
    caption: "Street documentary frame from the Bringharjo market series.",
    isPlaceholder: false,
    meta: "JPG / 760x505 / Bringharjo Series",
  },
  {
    id: "ln-01",
    slotLabel: "Landscape 01",
    title: "The Waves Study I",
    category: "Landscape - Nature",
    src: "/gallery/land-waves-1.jpg",
    alt: "Coastal wave study frame I",
    width: 760,
    height: 608,
    aspectClass: "landscape",
    caption: "From The Waves Study in Landscape - Nature.",
    isPlaceholder: false,
    meta: "JPG / 760x608 / The Waves Study",
  },
  {
    id: "ln-02",
    slotLabel: "Landscape 02",
    title: "The Waves Study II",
    category: "Landscape - Nature",
    src: "/gallery/land-waves-2.jpg",
    alt: "Coastal wave study frame II",
    width: 760,
    height: 608,
    aspectClass: "landscape",
    caption: "Second frame from The Waves Study.",
    isPlaceholder: false,
    meta: "JPG / 760x608 / The Waves Study",
  },
  {
    id: "ln-03",
    slotLabel: "Landscape 03",
    title: "Sunflowers",
    category: "Landscape - Nature",
    src: "/gallery/land-sunflowers.jpg",
    alt: "Sunflowers close-up landscape frame",
    width: 760,
    height: 507,
    aspectClass: "landscape",
    caption: "From the Sunflowers sub-series in Landscape - Nature.",
    isPlaceholder: false,
    meta: "JPG / 760x507 / Sunflowers",
  },
  {
    id: "ln-04",
    slotLabel: "Landscape 04",
    title: "My Pets",
    category: "Landscape - Nature",
    src: "/gallery/land-pets.jpg",
    alt: "Pet portrait frame from Landscape - Nature",
    width: 760,
    height: 505,
    aspectClass: "landscape",
    caption: "From the My Pets sub-series.",
    isPlaceholder: false,
    meta: "JPG / 760x505 / My Pets",
  },
  {
    id: "bd-01",
    slotLabel: "Building 01",
    title: "Architectural Study I",
    category: "Building",
    src: "/gallery/build-01.jpg",
    alt: "Architectural geometry study frame I",
    width: 760,
    height: 505,
    aspectClass: "landscape",
    caption: "From the Building photography series.",
    isPlaceholder: false,
    meta: "JPG / 760x505 / Building",
  },
  {
    id: "bd-02",
    slotLabel: "Building 02",
    title: "Architectural Study II",
    category: "Building",
    src: "/gallery/build-02.jpg",
    alt: "Vertical architectural composition frame II",
    width: 760,
    height: 1140,
    aspectClass: "portrait",
    caption: "Vertical facade study from the Building series.",
    isPlaceholder: false,
    meta: "JPG / 760x1140 / Building",
  },
  {
    id: "bd-03",
    slotLabel: "Building 03",
    title: "Architectural Study III",
    category: "Building",
    src: "/gallery/build-03.jpg",
    alt: "Tall architectural study frame III",
    width: 760,
    height: 1189,
    aspectClass: "portrait",
    caption: "Perspective lines from the Building series.",
    isPlaceholder: false,
    meta: "JPG / 760x1189 / Building",
  },
  {
    id: "bd-04",
    slotLabel: "Building 04",
    title: "Architectural Study IV",
    category: "Building",
    src: "/gallery/build-04.jpg",
    alt: "Morning architecture frame IV",
    width: 760,
    height: 977,
    aspectClass: "portrait",
    caption: "From the Building archive.",
    isPlaceholder: false,
    meta: "JPG / 760x977 / Building",
  },
  {
    id: "ex-01",
    slotLabel: "Experimental 01",
    title: "Alone in the Crowd",
    category: "Experimental",
    src: "/gallery/exp-alone.jpg",
    alt: "Grayscale Alone in the Crowd experimental frame",
    width: 760,
    height: 571,
    aspectClass: "landscape",
    caption: "Portray of me and my one year story summary.",
    isPlaceholder: false,
    meta: "JPG / 760x571 / Experimental",
  },
  {
    id: "ex-02",
    slotLabel: "Experimental 02",
    title: "End of Year Stress",
    category: "Experimental",
    src: "/gallery/exp-stress.jpg",
    alt: "End of Year Stress experimental visual study",
    width: 760,
    height: 950,
    aspectClass: "portrait",
    caption: "Portray of me and my one year story summary.",
    isPlaceholder: false,
    meta: "JPG / 760x950 / Experimental",
  },
  {
    id: "ex-03",
    slotLabel: "Experimental 03",
    title: "Experimental Study III",
    category: "Experimental",
    src: "/gallery/exp-study.jpg",
    alt: "Experimental visual composition III",
    width: 760,
    height: 507,
    aspectClass: "landscape",
    caption: "From the Experimental archive.",
    isPlaceholder: false,
    meta: "JPG / 760x507 / Experimental",
  },
  {
    id: "ph-01",
    slotLabel: "Phone Photography 01",
    title: "Kampoeng Ketandan I",
    category: "Phone Photography",
    src: "/gallery/phone-ketandan-1.jpg",
    alt: "Kampoeng Ketandan street frame I captured on phone",
    width: 760,
    height: 488,
    aspectClass: "wide",
    caption: "From the Kampoeng Ketandan phone photography series.",
    isPlaceholder: false,
    meta: "JPG / 760x488 / Kampoeng Ketandan",
  },
  {
    id: "ph-02",
    slotLabel: "Phone Photography 02",
    title: "Kampoeng Ketandan II",
    category: "Phone Photography",
    src: "/gallery/phone-ketandan-2.jpg",
    alt: "Kampoeng Ketandan street frame II captured on phone",
    width: 760,
    height: 517,
    aspectClass: "landscape",
    caption: "Kampoeng Ketandan walk series.",
    isPlaceholder: false,
    meta: "JPG / 760x517 / Kampoeng Ketandan",
  },
  {
    id: "ph-03",
    slotLabel: "Phone Photography 03",
    title: "Kampoeng Ketandan III",
    category: "Phone Photography",
    src: "/gallery/phone-ketandan-3.jpg",
    alt: "Kampoeng Ketandan vertical street frame III",
    width: 760,
    height: 951,
    aspectClass: "portrait",
    caption: "Vertical frame from Kampoeng Ketandan.",
    isPlaceholder: false,
    meta: "JPG / 760x951 / Kampoeng Ketandan",
  },
  {
    id: "ph-04",
    slotLabel: "Phone Photography 04",
    title: "Kampoeng Ketandan IV",
    category: "Phone Photography",
    src: "/gallery/phone-ketandan-4.jpg",
    alt: "Kampoeng Ketandan vertical street frame IV",
    width: 760,
    height: 951,
    aspectClass: "portrait",
    caption: "From the Kampoeng Ketandan phone photography series.",
    isPlaceholder: false,
    meta: "JPG / 760x951 / Kampoeng Ketandan",
  },
];

export interface GalleryAlbum {
  id: string;
  indexLabel: string;
  category: Exclude<GalleryCategory, "All">;
  title: string;
  subtitle: string;
  cover: GalleryItem;
  photos: GalleryItem[];
}

const ALBUM_SPECS: Array<{
  id: string;
  indexLabel: string;
  category: Exclude<GalleryCategory, "All">;
  subtitle: string;
}> = [
  {
    id: "human-interest",
    indexLabel: "ALBUM 01",
    category: "Human Interest",
    subtitle: "Candid street portraits, market life, and quiet human moments.",
  },
  {
    id: "landscape-nature",
    indexLabel: "ALBUM 02",
    category: "Landscape - Nature",
    subtitle: "Coastal tides, golden blooms, and calm outdoor light.",
  },
  {
    id: "building",
    indexLabel: "ALBUM 03",
    category: "Building",
    subtitle: "Architectural geometry, shadows, and clean vertical facades.",
  },
  {
    id: "experimental",
    indexLabel: "ALBUM 04",
    category: "Experimental",
    subtitle: "Visual essays capturing solitude, contrast, and mood.",
  },
  {
    id: "phone-photography",
    indexLabel: "ALBUM 05",
    category: "Phone Photography",
    subtitle: "Kampoeng Ketandan street walks captured on a pocket lens.",
  },
];

export const GALLERY_ALBUMS: GalleryAlbum[] = ALBUM_SPECS.map((spec) => {
  const photos = GALLERY_ITEMS.filter((item) => item.category === spec.category);
  return {
    id: spec.id,
    indexLabel: spec.indexLabel,
    category: spec.category,
    title: spec.category,
    subtitle: spec.subtitle,
    cover: photos[0],
    photos,
  };
}).filter((album) => album.photos.length > 0);

export const CONTACT_TOPICS = [
  "Full-time role",
  "Project consulting",
  "General inquiry",
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];
