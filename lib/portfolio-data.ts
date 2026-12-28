export const SITE_PROFILE = {
  name: "Nicholas Nanda",
  fullName: "Nicholas Nanda Sulaksana",
  role: "IT Business Analyst",
  location: "Jakarta, Indonesia",
  email: "nikolasnanda@gmail.com",
  linkedin: "https://linkedin.com/in/nicholasnandasulaksana",
  github: "https://github.com/hujikol",
  instagram: "https://www.instagram.com/nicholas_nanda",
} as const;

export interface CareerMetric {
  value: string;
  label: string;
  detail: string;
}

export const CAREER_METRICS: readonly CareerMetric[] = [
  {
    value: "23,000+",
    label: "Retail stores served",
    detail: "Enterprise employee super-app, custom CMS, and HR modernization.",
  },
  {
    value: "80%",
    label: "Faster issue resolution",
    detail: "Root-cause triage for new branch opening operational blockers.",
  },
  {
    value: "330 / 330",
    label: "Staging API tests passed",
    detail: "Multi-role acceptance verification across 107 gateway and service routes.",
  },
  {
    value: "1 wk -> 1-2 d",
    label: "SOW & FSD turnaround",
    detail: "Automated specification verification and 69-screen Figma pipeline.",
  },
] as const;

export interface CoreCompetency {
  index: string;
  title: string;
  detail: string;
  evidence: string;
}

export const CORE_COMPETENCIES: readonly CoreCompetency[] = [
  {
    index: "01",
    title: "Requirements Governance & Traceability",
    detail:
      "Elicitation workshops, executive policy translation, formal SOW/FSD/PRD authoring, acceptance criteria, and automated cross-document consistency checks.",
    evidence: "Dual HR & IT SOWs / automated contract parity checks",
  },
  {
    index: "02",
    title: "Process & State Modeling",
    detail:
      "As-Is/To-Be workflows, approval state machines, UML sequence diagrams, Why-Why root-cause gap analysis, and cloud architecture trade-off studies.",
    evidence: "Business travel state machines / AWS vs GCP geofencing",
  },
  {
    index: "03",
    title: "API Integration Contracts",
    detail:
      "Standardized gateway-service boundaries, cookie session flows, auth/role matrices, and error-handling specifications verified before release.",
    evidence: "107 V4 routes / 178-request Bruno & Postman suite",
  },
  {
    index: "04",
    title: "Source-to-Target Data Mapping",
    detail:
      "Normalized relational ERDs, stored-procedure parity audits with zero schema impact, identifier migration specs, and sub-100ms HR reporting schemas.",
    evidence: "195 PostgreSQL routines & 199 tables audited",
  },
  {
    index: "05",
    title: "Non-Functional & Security Requirements",
    detail:
      "OWASP API Top 10 rules, defense-in-depth RBAC policies, HMAC/AES validation, latency budgets, and deterministic proxy-attendance fraud rules.",
    evidence: "10/10 red-team findings & 13 pentest findings reconciled",
  },
  {
    index: "06",
    title: "UAT & Release Governance",
    detail:
      "Role-based acceptance verification, multi-cycle web and mobile pentest remediation triage, stakeholder sign-offs, and measurable rollout readiness.",
    evidence: "330/330 multi-role staging pass / 2024 & 2026 pentest closures",
  },
] as const;

export const PRACTICE_SCOPE = CORE_COMPETENCIES;

export interface CareerEntry {
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
}

export const CAREER_EXPERIENCE: readonly CareerEntry[] = [
  {
    period: "Aug 2023 - Present",
    role: "IT Business Analyst",
    organization: "Indomaret Group (PT. Indomarco Prismatama)",
    location: "Jakarta, Indonesia",
    summary:
      "Lead functional specs, API contracts, OWASP remediation specs, and HR/attendance modernization for an employee super-app serving 23,000+ retail stores.",
  },
  {
    period: "Sep 2021 - Jul 2023",
    role: "Freelance IT Business Analyst & Web Developer",
    organization: "Serangkai.Co",
    location: "Yogyakarta, Indonesia",
    summary:
      "Delivered an end-to-end Notary Management System uniting intake, deed tracking, and accounting, plus a Next.js and Python Flask POS cashier platform.",
  },
  {
    period: "Jun 2022 - Feb 2023",
    role: "Open Source Contributor",
    organization: "Thought Farm Pty Ltd",
    location: "Sydney, Australia (Remote)",
    summary:
      "Delivered five merged React usability improvements and state-clarity UI hierarchy proposals for Sunflower Land.",
  },
] as const;

export interface EducationEntry {
  credential: string;
  institution: string;
  detail: string;
}

export const CAREER_EDUCATION: readonly EducationEntry[] = [
  {
    credential: "B.Sc. Informatics Technology",
    institution: "Universitas Pembangunan Nasional Veteran Yogyakarta",
    detail: "GPA 3.77 / 4.00 with published undergraduate thesis",
  },
  {
    credential: "Machine Learning Cohort (6 Months)",
    institution: "Bangkit Academy Led by Google",
    detail: "Completed ML curriculum with end-to-end hackathon capstone",
  },
  {
    credential: "Google IT Automation with Python",
    institution: "Professional Certificate",
    detail: "Scripting, specification verification, and data cleansing",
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
    | "roadmap"
    | "api"
    | "cloud"
    | "architecture"
    | "simulator";
  src?: string;
  isPlaceholder: boolean;
}

export interface ProjectSlot {
  id: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  role: string;
  status: string;
  starTone: "gold" | "cyan" | "violet" | "emerald";
  thumbKind: "api" | "cloud" | "workflow" | "economy" | "architecture" | "simulator";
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
    title: "Enterprise Employee Super-App, API Contracts & Security",
    role: "IT Business Analyst",
    status: "Live & Verified",
    starTone: "gold",
    thumbKind: "api",
    summary:
      "Functional governance, V4 gateway-service API contracts, database parity audits, and security remediation across 23,000+ retail stores.",
    problemContext:
      "Modernizing legacy Microsoft AX HR modules and an internal social super-app serving 23,000+ stores required strict gateway-service boundaries, auditable database behavior, and closure of multi-cycle web, mobile, and API security findings.",
    analysisApproach:
      "Authored formal SOWs, FSDs, and RBAC specifications across Flutter, Laravel, Firebase, and a scoped Go Hexagonal migration, backing every contract with automated role-based staging verification and static red-team reconciliation.",
    deliverables: [
      "Standardized 107 V4 API routes (57 Gateway, 50 Service) with auth/role matrices",
      "Built 178-request Bruno & Postman suite with automated HMAC-SHA256 signing",
      "Audited 195 PostgreSQL routines & 199 tables (21 SPs, 38 functions) with zero DDL mutations",
      "Reconciled 13 Cybershield pentest findings & led static audit across 5 repositories",
      "Authored Go (Echo v4) backend migration PRD/SOW and sub-100ms HR reporting schemas",
    ],
    outcome:
      "Reduced new branch-opening issue resolution time by 80%, passed 330/330 multi-role staging API tests across 110 variants, and resolved 10/10 red-team findings alongside 2024 and 2026 pentest closures.",
    timeframe: "Indomaret Group · Aug 2023 - Present",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Gateway-service contract boundary (107 V4 routes)",
        quote:
          "Enforcing clean boundaries between 57 Gateway routes and 50 Service routes turns tangled backend calls into verifiable contracts.",
        context:
          "Documented request boundaries, cookie session flows, and downstream dependencies across Laravel, PostgreSQL, Redis, and Firebase.",
        dimensions: "SYSTEM CONTRACT PLATE",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "api",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Multi-role staging verification (330 / 330 pass)",
        quote:
          "Automated role-based acceptance across 110 endpoint variants catches authorization drift before staging ever reaches production.",
        context:
          "Verified bounded CRUD lifecycles across three user roles and 195 staging PostgreSQL routines with zero residual test rows.",
        dimensions: "ACCEPTANCE MATRIX PLATE",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "uat",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "OWASP API remediation & security NFRs (10 / 10 resolved)",
        quote:
          "Translating pentest findings directly into non-functional requirements aligns engineering fixes with real exploit risk.",
        context:
          "Removed legacy unsigned bypasses, SVG XSS uploads, and path injection risks while enforcing HMAC verification before AES-256-CBC decryption.",
        dimensions: "SECURITY GOVERNANCE PLATE",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "BA-02",
    category: "Process & Discovery",
    title: "Multi-Mode Presence, Offline Attendance & Travel Specs",
    role: "IT Business Analyst & Systems Analyst",
    status: "Enterprise Specifications",
    starTone: "cyan",
    thumbKind: "cloud",
    summary:
      "End-to-end specs for WFH/WFO/multi-store geofencing, BLE floor detection, offline attendance sync, business travel approvals, and HR analytics.",
    problemContext:
      "Field and head-office employees operate across diverse connectivity, floor layouts, and approval chains. Policy memos, attendance anomalies, and offline edge cases needed unambiguous state machines and cost-security trade-off studies.",
    analysisApproach:
      "Combined stakeholder elicitation, AWS vs GCP trade-off analysis, deterministic fraud rule design, automated specification verification, and a WCAG 2.1 Figma workflow to align HR, mobile, and backend teams rapidly.",
    deliverables: [
      "Specified WFH/WFO/multi-store geofencing trade-offs and ongoing BLE beacon floor logic",
      "Architected offline attendance sync plan (AWS SQS FIFO, DynamoDB outbox, Go Lambda, ECS)",
      "Authored business travel SOW/FSD/ERD state machines & automated spec consistency checks",
      "Designed deterministic proxy-attendance fraud rules and NIK-to-UUID migration SOWs",
      "Built 69-screen WCAG 2.1 Figma pipeline and 2.5-year Tableau attendance-deviation prototype",
    ],
    outcome:
      "Cut formal SOW and FSD drafting turnaround from one week to 1-2 days, accelerated Figma MVP exploration across 69 screens, and delivered a 5-step HR attendance verification workflow.",
    timeframe: "Indomaret Group · 2024 - 2026",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Offline attendance & cloud trade-off architecture",
        quote:
          "Evaluating client-side cloud geofencing against signed server coordinates prevents lock-in while protecting attendance integrity.",
        context:
          "Architected offline Flutter SQLite fallback with signed events, AWS SQS FIFO intake, DynamoDB outbox, and bounded ECS Fargate workers.",
        dimensions: "CLOUD ARCHITECTURE PLATE",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "cloud",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Business travel state machine & spec verification",
        quote:
          "Automated consistency checks across SOWs, FSDs, and sequence diagrams stop rule drift before sprint engineering begins.",
        context:
          "Specified Draft, Pending, Approved, and Rejected transitions, auto-approval boundaries, and deterministic proxy-attendance review rules.",
        dimensions: "STATE MODEL PLATE",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "workflow",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "WCAG 2.1 design pipeline & 2.5-year HR analytics",
        quote:
          "Pairing reusable WCAG 2.1 components with cleansed attendance data shortens discovery from weeks to days.",
        context:
          "Automated 69 mobile screens in Figma and cleansed 2.5 years of SQL Server attendance records in Python for a Tableau deviation prototype.",
        dimensions: "WORKFLOW VELOCITY PLATE",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "BA-03",
    category: "Process & Discovery",
    title: "Serangkai.Co: Notary Management & POS Digitization",
    role: "IT Business Analyst, Database Designer & Web Developer",
    status: "Shipped Platform",
    starTone: "emerald",
    thumbKind: "workflow",
    coverSrc: "/projects/serangkai-banner.jpg",
    summary:
      "End-to-end Notary Management System uniting intake, Akta deed tracking, and accounting, alongside a Next.js and Flask car-wash POS system.",
    problemContext:
      "On-site interviews with notary staff and retail service owners surfaced manual bottlenecks: abandoned jobs from missing files, missed deadlines, fragmented handoffs, fake order entries, and paper-based billing.",
    analysisApproach:
      "Conducted user interviews to map As-Is bottlenecks into To-Be digital workflows, normalized relational schemas, Tailwind UI component systems, and full-stack POS delivery across a lean 6-person team.",
    deliverables: [
      "On-site user research & 6 operational bottleneck findings",
      "Functional requirements, As-Is/To-Be workflows & sprint documentation",
      "Normalized relational database schema and operational validation modals",
      "Tailwind UI component system, interactive Figma prototype & Next.js/Flask POS",
    ],
    outcome:
      "Delivered across a 6-month build and testing cycle plus 3 months of maintenance, replacing scattered spreadsheets and paper registers with auditable digital operations.",
    timeframe: "Serangkai.Co · Sep 2021 - Jul 2023",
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
    id: "BA-04",
    category: "Requirements & Systems",
    title: "Sunflower Land: Open-Source Product Analysis & UI/UX",
    role: "Open-Source Contributor & UI/UX Analyst",
    status: "Merged Open Source",
    starTone: "gold",
    thumbKind: "economy",
    coverSrc: "/projects/sunflower-banner.jpg",
    summary:
      "State-visibility analysis and five merged React UI/UX improvements for Thought Farm's open-source Web3 farming RPG.",
    problemContext:
      "Players managing crafting queues, NFT items, and live auctions faced ambiguous system states: missing ingredient counts, duplicate avatar states, unbounded achievement counters, and cluttered auction timers.",
    analysisApproach:
      "Audited core player journeys with remote maintainers to separate actionable system feedback from visual noise, shipping focused React pull requests alongside structured UI hierarchy studies.",
    deliverables: [
      "Crafting item remnants indicator (PR #1238, merged)",
      "NFT-aware farmer bathing state rule (PR #1396, merged)",
      "Completed achievement state cap (PR #1747, merged)",
      "Building progress bar & ready-state concept (adopted in PR #1759)",
      "Bumpkin XP ring & Auctioneer Live/Upcoming split",
    ],
    outcome:
      "Merged five production PRs (#1238, #1396, #1747, #1755, #1761) and shaped community PRs #1759, #1651, and #1766.",
    timeframe: "Thought Farm Pty Ltd · Jun 2022 - Feb 2023",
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
    id: "BA-05",
    category: "UAT & Delivery",
    title: "Web Paroki Brayut: Zero-Cost Composable Platform",
    role: "Solutions Architect & Full-Stack Engineer",
    status: "Live Production",
    starTone: "violet",
    thumbKind: "architecture",
    summary:
      "Frugal split-storage parish platform (Next.js 15, GitHub App CMS, Firebase RBAC) running at zero hosting cost with 6 governance roles.",
    problemContext:
      "A non-profit parish community needed news publishing, room scheduling without double-bookings, asset inventory tracking, and multi-role administration on a strict zero-dollar monthly infrastructure budget.",
    analysisApproach:
      "Evaluated free-tier storage, compute, and caching trade-offs to split structured editorial JSON, compressed media delivery, and transactional room-booking state across four zero-cost cloud services.",
    deliverables: [
      "Zero-cost split-storage stack (Vercel Hobby, GitHub App JSON CMS, edge-cached Drive proxy, Firebase Spark)",
      "6 defense-in-depth RBAC roles across Next.js 15 Server Actions and 5-day Firebase session cookies",
      "Firestore room-booking overlap prevention, waiting lists, and parish inventory tracking",
      "Nonce CSP security headers, WebP image compression, and automated Vitest production deploy gate",
    ],
    outcome:
      "Running live in production at parokibrayut.org with zero recurring infrastructure cost, automated test gating on every deploy, and a documented scaling path to R2 and Upstash Redis.",
    timeframe: "Live Production · parokibrayut.org",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Zero-cost split-storage composable topology",
        quote:
          "Matching each data type to the right free-tier primitive eliminates recurring SaaS bills without sacrificing editorial speed.",
        context:
          "Combines GitHub App JSON commits for content, 7-day edge-cached Drive media proxying, and Firestore for live scheduling state.",
        dimensions: "FRUGAL TOPOLOGY PLATE",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "architecture",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Six-role defense-in-depth RBAC matrix",
        quote:
          "Enforcing six granular roles directly inside Server Actions protects community operations even when editors rotate.",
        context:
          "Separates super_admin, admin_paroki, admin_wilayah, news_admin, news_reporter, and data_admin permissions with nonce CSP protection.",
        dimensions: "RBAC POLICY PLATE",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "handoff",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "Booking conflict guard & Vitest deploy gate",
        quote:
          "Deterministic overlap guards and automated Vitest gates turn volunteer-run releases into reliable operations.",
        context:
          "Prevents room double-booking with automatic waiting-list promotion and blocks regressions before production rollout.",
        dimensions: "RELEASE GATE PLATE",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "uat",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "BA-06",
    category: "UAT & Delivery",
    title: "IELTS Studio: Offline-First AI Exam Simulator",
    role: "AI Application Engineer & System Designer",
    status: "Verified Build",
    starTone: "cyan",
    thumbKind: "simulator",
    summary:
      "Zero-backend React 19 + TypeScript exam simulator pairing local Kokoro ONNX neural speech, quote-verified LLM grading, and 494 tests.",
    problemContext:
      "Self-study IELTS learners lacked realistic timed exam practice with natural examiner audio, transparent scoring rules, and private offline persistence without paying recurring server fees.",
    analysisApproach:
      "Separated deterministic objective scoring from quote-verified LLM rubric evaluation, running neural text-to-speech locally in WebAssembly and verifying grading consistency with a benchmark calibration harness.",
    deliverables: [
      "React 19 + TypeScript zero-backend exam simulator with IndexedDB & Web Audio recording",
      "Kokoro ONNX WebAssembly neural TTS (FP32/FP16/Q4F16) with Web Speech STT & silence detection",
      "80+ Speaking Part 1 topics, 64 cue cards, and 14 Reading question types with deterministic scoring",
      "Quote-verified LLM evaluation for Writing/Speaking + calibration harness & 494 automated tests",
    ],
    outcome:
      "Delivered a complete offline-first AI exam simulator backed by 494 passing automated unit and integration tests (node:test) and calibrated human-benchmark rubric checks.",
    timeframe: "Independent Engineering · Open Source",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "Local ONNX WebAssembly speech & audio loop",
        quote:
          "Running neural voices and voice-activity silence detection directly in the browser delivers low-latency examiner realism offline.",
        context:
          "Integrates Kokoro ONNX quantized models (FP32, FP16, Q4F16) alongside Web Audio recording and local IndexedDB sessions.",
        dimensions: "LOCAL AI PIPELINE PLATE",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "simulator",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 02",
        title: "Deterministic scoring & quote-verified LLM grading",
        quote:
          "Requiring quoted candidate evidence inside every rubric critique eliminates hallucinated feedback during Writing and Speaking reviews.",
        context:
          "Combines exact code-evaluated Listening/Reading scores with calibrated LLM evaluation verified against human-marked samples.",
        dimensions: "EVALUATION GUARD PLATE",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "rules",
        isPlaceholder: false,
      },
      {
        fig: "FIG. 03",
        title: "494-test verification & benchmark calibration",
        quote:
          "Treating prompt rubrics and scoring parsers like deterministic software makes AI assessment repeatable and trustworthy.",
        context:
          "Covers 80+ Speaking topics, 64 cue cards, and 14 Reading types under 494 automated unit and integration checks.",
        dimensions: "TEST HARNESS PLATE",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "uat",
        isPlaceholder: false,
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
