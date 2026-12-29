export const SITE_PROFILE = {
  name: "Nicholas Nanda Sulaksana",
  fullName: "Nicholas Nanda Sulaksana",
  role: "Information Technology Business Analyst",
  location: "Jakarta, Indonesia",
  email: "hi@sulaksana.dev",
  linkedin: "https://linkedin.com/in/nicholasnandasulaksana",
  github: "https://github.com/hujikol",
  instagram: "https://www.instagram.com/nicholas_nanda",
  resumeHref: "/Resume_Nicholas_Nanda_Sulaksana_IT_BA_ATS.pdf",
  resumeFileName: "Resume_Nicholas_Nanda_Sulaksana_IT_BA_ATS.pdf",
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
    detail:
      "Enterprise employee super-application, custom content system, and human resources modernization.",
  },
  {
    value: "80%",
    label: "Faster issue resolution",
    detail: "Root-cause triage for new branch opening operational blockers.",
  },
  {
    value: "330 / 330",
    label: "Staging interface tests passed",
    detail: "Multi-role acceptance verification across 107 gateway and service routes.",
  },
  {
    value: "70%+",
    label: "Faster specification turnaround",
    detail:
      "Reduced drafting from 1 week to 1-2 days through automated verification and a 69-screen Figma workflow pipeline.",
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
    title: "Requirements Governance and Traceability",
    detail:
      "Elicitation workshops, executive policy translation, formal statement of work and functional specification authoring, acceptance criteria, and automated cross-document consistency checks.",
    evidence: "Dual human resources and technology statements of work",
  },
  {
    index: "02",
    title: "Process and State Modeling",
    detail:
      "Current-state and future-state workflows, approval state machines, sequence diagrams, root-cause gap analysis, and cloud architecture trade-off studies.",
    evidence: "Business travel state machines and cloud location comparison",
  },
  {
    index: "03",
    title: "Interface Integration Contracts",
    detail:
      "Standardized gateway-service boundaries, cookie session flows, authentication and role matrices, and error-handling specifications verified before release.",
    evidence: "107 version four routes and 178-request automated test suite",
  },
  {
    index: "04",
    title: "Source-to-Target Data Mapping",
    detail:
      "Normalized relational entity diagrams, stored-procedure parity audits with zero schema impact, identifier migration specifications, and fast human resources reporting schemas.",
    evidence: "195 PostgreSQL routines and 199 tables audited",
  },
  {
    index: "05",
    title: "Non-Functional and Security Requirements",
    detail:
      "Web interface security standards, defense-in-depth role access policies, signed request validation, latency budgets, and deterministic proxy-attendance fraud rules.",
    evidence: "10 of 10 security audit findings and 13 test findings resolved",
  },
  {
    index: "06",
    title: "User Acceptance Testing and Release Governance",
    detail:
      "Role-based acceptance verification, multi-cycle web and mobile security remediation triage, stakeholder sign-offs, and measurable rollout readiness.",
    evidence: "330 of 330 multi-role staging passes and 2024 to 2026 security closures",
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
    period: "August 2023 to Present",
    role: "Information Technology Business Analyst",
    organization: "Indomaret Group (PT. Indomarco Prismatama)",
    location: "Jakarta, Indonesia",
    summary:
      "Lead functional specifications, integration contracts, security remediation requirements, and human resources and attendance modernization for an employee super-application serving 23,000+ retail stores.",
  },
  {
    period: "September 2021 to July 2023",
    role: "Freelance Business Analyst and Web Developer",
    organization: "Serangkai.Co",
    location: "Yogyakarta, Indonesia",
    summary:
      "Delivered an end-to-end Notary Management System uniting intake, deed tracking, and accounting, plus a Next.js and Python Flask point-of-sale cashier platform.",
  },
  {
    period: "June 2022 to February 2023",
    role: "Open Source Contributor",
    organization: "Thought Farm Pty Ltd",
    location: "Sydney, Australia (Remote)",
    summary:
      "Delivered five merged React usability improvements and state-clarity interface hierarchy proposals for Sunflower Land.",
  },
] as const;

export interface EducationEntry {
  credential: string;
  institution: string;
  detail: string;
}

export const CAREER_EDUCATION: readonly EducationEntry[] = [
  {
    credential: "Bachelor of Science in Informatics Technology",
    institution: "Universitas Pembangunan Nasional Veteran Yogyakarta",
    detail: "Grade point average 3.77 of 4.00 with published undergraduate thesis",
  },
  {
    credential: "Machine Learning Cohort (6 Months)",
    institution: "Bangkit Academy Led by Google",
    detail: "Completed machine learning curriculum with end-to-end hackathon capstone",
  },
  {
    credential: "Google Information Technology Automation with Python",
    institution: "Professional Certificate",
    detail: "Scripting, specification verification, and data cleansing",
  },
] as const;

export const PROJECT_CATEGORIES = [
  "All",
  "Process and Discovery",
  "Requirements and Systems",
  "User Acceptance Testing and Delivery",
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
  maxWidthPx?: number;
  isPlaceholder: boolean;
}

export interface ProjectSlot {
  id: string;
  displayCode: string;
  shortTitle: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  role: string;
  status: string;
  starTone: "gold" | "cyan" | "violet" | "emerald";
  thumbKind: "api" | "cloud" | "workflow" | "economy" | "architecture" | "simulator";
  coverSrc?: string;
  prRepoUrl?: string;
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
    id: "project-01",
    displayCode: "Project 01",
    shortTitle: "Employee Super-Application",
    category: "Requirements and Systems",
    title: "Enterprise Employee Super-Application, Integration Contracts and Security",
    role: "Information Technology Business Analyst",
    status: "Live and Verified",
    starTone: "gold",
    thumbKind: "api",
    summary:
      "Functional governance, version four gateway-service interface contracts, database parity audits, and security remediation across 23,000+ retail stores.",
    problemContext:
      "Modernizing legacy Microsoft AX human resources modules and an internal social super-application serving 23,000+ stores required strict gateway-service boundaries, auditable database behavior, and closure of multi-cycle web, mobile, and interface security findings.",
    analysisApproach:
      "Authored formal statements of work, functional specifications, and role-based access policies across Flutter, Laravel, Firebase, and a scoped Go Hexagonal migration, backing every contract with automated role-based staging verification and static red-team reconciliation.",
    deliverables: [
      "Standardized 107 version four interface routes (57 Gateway, 50 Service) with authentication and role matrices",
      "Built a 178-request Bruno and Postman suite with automated signed request verification",
      "Audited 195 PostgreSQL routines and 199 tables (21 stored procedures, 38 functions) with zero schema mutations",
      "Reconciled 13 Cybershield security test findings and led static audit across 5 repositories",
      "Authored Go (Echo version four) backend migration specifications and fast human resources reporting schemas",
    ],
    outcome:
      "Reduced new branch-opening issue resolution time by 80%, passed 330 of 330 multi-role staging interface tests across 110 variants, and resolved 10 of 10 red-team findings alongside 2024 and 2026 security closures.",
    timeframe: "Indomaret Group · August 2023 to Present",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Gateway-service contract boundary (107 version four routes)",
        quote:
          "Enforcing clean boundaries between 57 Gateway routes and 50 Service routes turns tangled backend calls into verifiable contracts.",
        context:
          "Documented request boundaries, cookie session flows, and downstream dependencies across Laravel, PostgreSQL, Redis, and Firebase.",
        dimensions: "System Contract Plate",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "api",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Multi-role staging verification (330 of 330 passing)",
        quote:
          "Automated role-based acceptance across 110 endpoint variants catches authorization drift before staging ever reaches production.",
        context:
          "Verified bounded record lifecycles across three user roles and 195 staging PostgreSQL routines with zero residual test rows.",
        dimensions: "Acceptance Matrix Plate",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "uat",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Security remediation requirements (10 of 10 resolved)",
        quote:
          "Translating security test findings directly into non-functional requirements aligns engineering fixes with real exploit risk.",
        context:
          "Removed legacy unsigned bypasses, unsafe vector uploads, and path injection risks while enforcing request signing before payload decryption.",
        dimensions: "Security Governance Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-02",
    displayCode: "Project 02",
    shortTitle: "Offline Attendance",
    category: "Process and Discovery",
    title: "Multi-Mode Presence, Offline Attendance and Travel Specifications",
    role: "Business Analyst and Systems Analyst",
    status: "Enterprise Specifications",
    starTone: "cyan",
    thumbKind: "cloud",
    summary:
      "End-to-end specifications for remote, office, and multi-store geofencing, Bluetooth floor detection, offline attendance synchronization, business travel approvals, and analytics.",
    problemContext:
      "Field and head-office employees operate across diverse connectivity, floor layouts, and approval chains. Policy memos, attendance anomalies, and offline edge cases needed unambiguous state machines and cost-security trade-off studies.",
    analysisApproach:
      "Combined stakeholder elicitation, cloud provider trade-off analysis, deterministic fraud rule design, automated specification verification, and an accessible Figma workflow to align human resources, mobile, and backend teams rapidly.",
    deliverables: [
      "Specified remote, office, and multi-store geofencing trade-offs and Bluetooth beacon floor logic",
      "Architected offline attendance synchronization plan using queued messaging, outbox storage, and background workers",
      "Authored business travel statements of work, functional specifications, and state machines with automated consistency checks",
      "Designed deterministic proxy-attendance fraud rules and employee identifier migration specifications",
      "Built a 69-screen accessible Figma pipeline and a 2.5-year Tableau attendance-deviation prototype",
    ],
    outcome:
      "Cut formal specification drafting turnaround from one week to 1 to 2 days, accelerated Figma prototype exploration across 69 screens, and delivered a 5-step human resources attendance verification workflow.",
    timeframe: "Indomaret Group · 2024 to 2026",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Offline attendance and cloud trade-off architecture",
        quote:
          "Evaluating client-side cloud geofencing against signed server coordinates prevents lock-in while protecting attendance integrity.",
        context:
          "Architected offline Flutter local database fallback with signed events, ordered queue intake, outbox persistence, and bounded background workers.",
        dimensions: "Cloud Architecture Plate",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "cloud",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Business travel state machine and specification verification",
        quote:
          "Automated consistency checks across statements of work, functional specifications, and sequence diagrams stop rule drift before sprint engineering begins.",
        context:
          "Specified Draft, Pending, Approved, and Rejected transitions, automatic approval boundaries, and deterministic proxy-attendance review rules.",
        dimensions: "State Model Plate",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "workflow",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Accessible design pipeline and 2.5-year analytics prototype",
        quote:
          "Pairing reusable accessible components with cleansed attendance data shortens discovery from weeks to days.",
        context:
          "Automated 69 mobile screens in Figma and cleansed 2.5 years of database attendance records in Python for a Tableau deviation prototype.",
        dimensions: "Workflow Velocity Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-03",
    displayCode: "Project 03",
    shortTitle: "Serangkai Notary",
    category: "Process and Discovery",
    title: "Serangkai.Co: Notary Management and Point-of-Sale Digitization",
    role: "Business Analyst, Database Designer and Web Developer",
    status: "Shipped Platform",
    starTone: "emerald",
    thumbKind: "workflow",
    coverSrc: "/projects/serangkai-banner.jpg",
    summary:
      "End-to-end Notary Management System uniting intake, Akta deed tracking, and accounting, alongside a Next.js and Flask car-wash point-of-sale system.",
    problemContext:
      "On-site interviews with notary staff and retail service owners surfaced manual bottlenecks: abandoned jobs from missing files, missed deadlines, fragmented handoffs, fake order entries, and paper-based billing.",
    analysisApproach:
      "Conducted user interviews to map current-state bottlenecks into future-state digital workflows, normalized relational schemas, Tailwind component systems, and full-stack point-of-sale delivery across a lean 6-person team.",
    deliverables: [
      "On-site user research and 6 operational bottleneck findings",
      "Functional requirements, current-state and future-state workflows, and sprint documentation",
      "Normalized relational database schema and operational validation modals",
      "Tailwind component system, interactive Figma prototype, and Next.js with Flask point-of-sale platform",
    ],
    outcome:
      "Delivered across a 6-month build and testing cycle plus 3 months of maintenance, replacing scattered spreadsheets and paper registers with auditable digital operations.",
    timeframe: "Serangkai.Co · September 2021 to July 2023",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Design system and Tailwind component foundation",
        quote:
          "Standardizing colors, Rubik typography, and reusable components kept a lean 6-person team aligned from discovery to handoff.",
        context:
          "Tokenized color palette, icon conventions, and modular Tailwind component rules accelerating frontend delivery.",
        dimensions: "1100 by 932 pixels",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "workflow",
        src: "/projects/serangkai-design-system.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Operational modals and data-entry guards",
        quote:
          "Structured modal guards stop incomplete files from slipping downstream and create an auditable trail against fake orders.",
        context:
          "Modal workflows enforcing required documents, deadlines, and role ownership across front-desk and deed stages.",
        dimensions: "1100 by 574 pixels",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "handoff",
        src: "/projects/serangkai-modals.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Interactive interface prototyping flow",
        quote:
          "Clickable prototypes validated scheduling and handoff logic with busy notary staff before engineering committed sprint capacity.",
        context:
          "End-to-end Figma flow linking front-desk intake, Akta document progress, payment reminders, and ledger reporting.",
        dimensions: "1100 by 600 pixels",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        src: "/projects/serangkai-proto.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 04",
        title: "Final notary operations dashboard",
        quote:
          "Unifying document tracking with cash flow and journals replaced scattered spreadsheets with one shared operational view.",
        context:
          "Production interface covering front-desk job monitoring, Akta fulfillment status, and accounting modules.",
        dimensions: "1100 by 590 pixels",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "workflow",
        src: "/projects/serangkai-final-1.jpg",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-04",
    displayCode: "Project 04",
    shortTitle: "Sunflower Land",
    category: "Requirements and Systems",
    title: "Sunflower Land: Open-Source Product Analysis and Interface Design",
    role: "Open-Source Contributor and Experience Analyst",
    status: "Merged Open Source",
    starTone: "gold",
    thumbKind: "economy",
    coverSrc: "/projects/sunflower-banner.jpg",
    prRepoUrl: "https://github.com/sunflower-land/sunflower-land/pull",
    summary:
      "State-visibility analysis and five merged React interface improvements for Thought Farm's open-source farming role-playing game.",
    problemContext:
      "Players managing crafting queues, digital collectible items, and live auctions faced ambiguous system states: missing ingredient counts, duplicate avatar states, unbounded achievement counters, and cluttered auction timers.",
    analysisApproach:
      "Audited core player journeys with remote maintainers to separate actionable system feedback from visual noise, shipping focused React pull requests alongside structured interface hierarchy studies.",
    deliverables: [
      "Crafting item remnants indicator (pull request #1238, merged)",
      "Collectible-aware farmer bathing state rule (pull request #1396, merged)",
      "Completed achievement state cap (pull request #1747, merged)",
      "Building progress bar and ready-state concept (adopted in pull request #1759)",
      "Bumpkin experience ring and Auctioneer Live versus Upcoming split",
    ],
    outcome:
      "Merged five production pull requests (#1238, #1396, #1747, #1755, #1761) and shaped community pull requests #1759, #1651, and #1766.",
    timeframe: "Thought Farm Pty Ltd · June 2022 to February 2023",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Crafting item remnants and state clarity",
        quote:
          "Showing exact resource remnants inside crafting turns repeated inventory checks into immediate player decisions.",
        context:
          "Merged interface update (#1238) surfacing remaining ingredients inside supply-constrained recipes.",
        dimensions: "197 by 339 pixels",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "economy",
        src: "/projects/sunflower-crafting.jpg",
        maxWidthPx: 220,
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Building progress and completion states",
        quote:
          "Subtle opacity cues break down under multitasking; explicit progress bars make idle, active, and ready states unmistakable.",
        context:
          "Defined unified Idle, Crafting, and Items Ready indicators across cooking buildings (adopted in pull request #1759).",
        dimensions: "1100 by 332 pixels",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "uat",
        src: "/projects/sunflower-building.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Dynamic Bumpkin profile and level ring",
        quote:
          "Consolidating level progress and unspent skill-point alerts around one focal node removes clutter while keeping cues clear.",
        context:
          "Two-stage redesign aligning avatar states, circular experience progress, and unspent skill alerts (pull requests #1651 and #1766).",
        dimensions: "1032 by 322 pixels",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        src: "/projects/sunflower-profile.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 04",
        title: "Auctioneer: Live versus Upcoming hierarchy",
        quote:
          "Separating active countdowns from upcoming release dates removes duplicate time and stock signals from urgent flows.",
        context:
          "Proposed Live Auction view keeping only active countdown and remaining supply, paired with Upcoming date ranges.",
        dimensions: "760 by 214 pixels",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "roadmap",
        src: "/projects/sunflower-auction-live.jpg",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-05",
    displayCode: "Project 05",
    shortTitle: "Paroki Brayut",
    category: "User Acceptance Testing and Delivery",
    title: "Web Paroki Brayut: Zero-Cost Composable Platform",
    role: "Solutions Architect and Full-Stack Engineer",
    status: "Live Production",
    starTone: "violet",
    thumbKind: "architecture",
    summary:
      "Frugal split-storage parish platform (Next.js 15, GitHub content store, Firebase role access) running at zero hosting cost with 6 governance roles.",
    problemContext:
      "A non-profit parish community needed news publishing, room scheduling without double-bookings, asset inventory tracking, and multi-role administration on a strict zero-dollar monthly infrastructure budget.",
    analysisApproach:
      "Evaluated free-tier storage, compute, and caching trade-offs to split structured editorial content, compressed media delivery, and transactional room-booking state across four zero-cost cloud services.",
    deliverables: [
      "Zero-cost split-storage stack (Vercel Hobby, GitHub content repository, cached Google Drive media proxy, Firebase Spark)",
      "Six defense-in-depth access roles across Next.js 15 Server Actions and 5-day Firebase session cookies",
      "Firestore room-booking overlap prevention, waiting lists, and parish inventory tracking",
      "Strict content security headers, WebP image compression, and automated Vitest production deploy gate",
    ],
    outcome:
      "Running live in production at parokibrayut.org with zero recurring infrastructure cost, automated test gating on every deploy, and a documented scaling path.",
    timeframe: "Live Production · parokibrayut.org",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Zero-cost split-storage composable topology",
        quote:
          "Matching each data type to the right free-tier primitive eliminates recurring software bills without sacrificing editorial speed.",
        context:
          "Combines GitHub content commits, 7-day cached Google Drive media proxying, and Firestore for live scheduling state.",
        dimensions: "Frugal Topology Plate",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "architecture",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Six-role defense-in-depth access matrix",
        quote:
          "Enforcing six granular roles directly inside Server Actions protects community operations even when editors rotate.",
        context:
          "Separates super administrator, parish administrator, regional administrator, news administrator, news reporter, and data administrator permissions with strict content security headers.",
        dimensions: "Role Access Policy Plate",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "handoff",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Booking conflict guard and Vitest deploy gate",
        quote:
          "Deterministic overlap guards and automated Vitest gates turn volunteer-run releases into reliable operations.",
        context:
          "Prevents room double-booking with automatic waiting-list promotion and blocks regressions before production rollout.",
        dimensions: "Release Gate Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "uat",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-06",
    displayCode: "Project 06",
    shortTitle: "English Exam Studio",
    category: "User Acceptance Testing and Delivery",
    title: "English Exam Studio: Offline-First Artificial Intelligence Simulator",
    role: "Application Engineer and System Designer",
    status: "Verified Build",
    starTone: "cyan",
    thumbKind: "simulator",
    summary:
      "Zero-backend React 19 and TypeScript exam simulator pairing local Kokoro neural speech, quote-verified language model grading, and 494 automated tests.",
    problemContext:
      "Self-study international English learners lacked realistic timed exam practice with natural examiner audio, transparent scoring rules, and private offline persistence without paying recurring server fees.",
    analysisApproach:
      "Separated deterministic objective scoring from quote-verified language model rubric evaluation, running neural text-to-speech locally in WebAssembly and verifying grading consistency with a benchmark calibration harness.",
    deliverables: [
      "React 19 and TypeScript zero-backend exam simulator with IndexedDB and Web Audio recording",
      "Local Kokoro WebAssembly neural speech synthesis with browser speech transcription and silence detection",
      "80+ Speaking Part 1 topics, 64 cue cards, and 14 Reading question types with deterministic scoring",
      "Quote-verified rubric evaluation for Writing and Speaking plus calibration harness and 494 automated tests",
    ],
    outcome:
      "Delivered a complete offline-first exam simulator backed by 494 passing automated unit and integration tests and calibrated human-benchmark rubric checks.",
    timeframe: "Independent Engineering · Open Source",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Local WebAssembly speech and audio loop",
        quote:
          "Running neural voices and voice-activity silence detection directly in the browser delivers low-latency examiner realism offline.",
        context:
          "Integrates quantized Kokoro speech models alongside Web Audio recording and local IndexedDB sessions.",
        dimensions: "Local Speech Pipeline Plate",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "simulator",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Deterministic scoring and quote-verified grading",
        quote:
          "Requiring quoted candidate evidence inside every rubric critique eliminates hallucinated feedback during Writing and Speaking reviews.",
        context:
          "Combines exact code-evaluated Listening and Reading scores with calibrated rubric evaluation verified against human-marked samples.",
        dimensions: "Evaluation Guard Plate",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "rules",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "494-test verification and benchmark calibration",
        quote:
          "Treating prompt rubrics and scoring parsers like deterministic software makes automated assessment repeatable and trustworthy.",
        context:
          "Covers 80+ Speaking topics, 64 cue cards, and 14 Reading types under 494 automated unit and integration checks.",
        dimensions: "Test Harness Plate",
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
    meta: "760 by 950 pixels · Human Interest",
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
    meta: "760 by 950 pixels · Human Interest",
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
    meta: "760 by 950 pixels · Human Interest",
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
    meta: "760 by 505 pixels · Human Interest",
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
    meta: "760 by 505 pixels · Bringharjo Series",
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
    meta: "760 by 608 pixels · The Waves Study",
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
    meta: "760 by 608 pixels · The Waves Study",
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
    meta: "760 by 507 pixels · Sunflowers",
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
    meta: "760 by 505 pixels · My Pets",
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
    meta: "760 by 505 pixels · Building",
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
    meta: "760 by 1140 pixels · Building",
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
    meta: "760 by 1189 pixels · Building",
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
    meta: "760 by 977 pixels · Building",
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
    meta: "760 by 571 pixels · Experimental",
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
    meta: "760 by 950 pixels · Experimental",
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
    meta: "760 by 507 pixels · Experimental",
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
    meta: "760 by 488 pixels · Kampoeng Ketandan",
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
    meta: "760 by 517 pixels · Kampoeng Ketandan",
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
    meta: "760 by 951 pixels · Kampoeng Ketandan",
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
    meta: "760 by 951 pixels · Kampoeng Ketandan",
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

export interface TechStackItem {
  id: string;
  name: string;
  iconSrc: string;
}

export const TECH_STACK_ITEMS: readonly TechStackItem[] = [
  { id: "postgresql", name: "PostgreSQL", iconSrc: "/icons/tech/postgresql.svg" },
  { id: "laravel", name: "Laravel", iconSrc: "/icons/tech/laravel.svg" },
  { id: "go", name: "Go", iconSrc: "/icons/tech/go.svg" },
  { id: "flutter", name: "Flutter", iconSrc: "/icons/tech/flutter.svg" },
  { id: "react", name: "React", iconSrc: "/icons/tech/react.svg" },
  { id: "nextjs", name: "Next.js", iconSrc: "/icons/tech/nextjs.svg" },
  { id: "typescript", name: "TypeScript", iconSrc: "/icons/tech/typescript.svg" },
  { id: "python", name: "Python", iconSrc: "/icons/tech/python.svg" },
  { id: "flask", name: "Flask", iconSrc: "/icons/tech/flask.svg" },
  { id: "vuejs", name: "Vue.js", iconSrc: "/icons/tech/vuejs.svg" },
  { id: "php", name: "PHP", iconSrc: "/icons/tech/php.svg" },
  { id: "nodejs", name: "Node.js", iconSrc: "/icons/tech/nodejs.svg" },
  { id: "firebase", name: "Firebase", iconSrc: "/icons/tech/firebase.svg" },
  { id: "aws", name: "Amazon Web Services", iconSrc: "/icons/tech/aws.svg" },
  { id: "gcp", name: "Google Cloud", iconSrc: "/icons/tech/gcp.svg" },
  { id: "redis", name: "Redis", iconSrc: "/icons/tech/redis.svg" },
  { id: "sqlserver", name: "SQL Server", iconSrc: "/icons/tech/sqlserver.svg" },
  { id: "figma", name: "Figma", iconSrc: "/icons/tech/figma.svg" },
  { id: "postman", name: "Postman", iconSrc: "/icons/tech/postman.svg" },
  { id: "bruno", name: "Bruno", iconSrc: "/icons/tech/bruno.svg" },
  { id: "tableau", name: "Tableau", iconSrc: "/icons/tech/tableau.svg" },
  { id: "pandas", name: "Pandas", iconSrc: "/icons/tech/pandas.svg" },
  { id: "selenium", name: "Selenium", iconSrc: "/icons/tech/selenium.svg" },
  { id: "latex", name: "LaTeX", iconSrc: "/icons/tech/latex.svg" },
  { id: "github", name: "GitHub", iconSrc: "/icons/tech/github.svg" },
  { id: "vercel", name: "Vercel", iconSrc: "/icons/tech/vercel.svg" },
  { id: "vitest", name: "Vitest", iconSrc: "/icons/tech/vitest.svg" },
  { id: "onnx", name: "ONNX", iconSrc: "/icons/tech/onnx.svg" },
  { id: "webassembly", name: "WebAssembly", iconSrc: "/icons/tech/webassembly.svg" },
  { id: "jira", name: "Jira", iconSrc: "/icons/tech/jira.svg" },
] as const;

export const SKILL_COMPETENCY_ITEMS: readonly string[] = [
  "Requirements Elicitation",
  "Statement of Work",
  "Functional Specifications",
  "Systems Analysis",
  "Process Modeling",
  "Approval State Machines",
  "Interface Integration Contracts",
  "Source-to-Target Data Mapping",
  "Database Parity Audits",
  "Entity Relationship Diagrams",
  "Sequence Diagrams",
  "User Acceptance Testing",
  "Role-Based Access Control",
  "Security Remediation",
  "Root-Cause Triage",
  "Gap Analysis",
  "Product Discovery",
  "Design Systems",
  "Wireframing and Prototyping",
  "Release Governance",
  "Data Cleansing",
  "Anomaly Detection Rules",
  "Stakeholder Alignment",
  "Automated Specification Checks",
] as const;

export interface AlignmentPillar {
  id: string;
  index: string;
  domain: string;
  title: string;
  summary: string;
  highlights: readonly string[];
}

export const ALIGNMENT_PILLARS: readonly AlignmentPillar[] = [
  {
    id: "pillar-01",
    index: "01",
    domain: "Specifications and Data Lineage",
    title: "Requirements and Systems",
    summary:
      "Clear specifications, integration contracts, and PostgreSQL data mapping across enterprise retail operations.",
    highlights: [
      "Statements of work and functional specifications",
      "Gateway and service contracts",
      "PostgreSQL schema parity",
    ],
  },
  {
    id: "pillar-02",
    index: "02",
    domain: "Workflows and Product Clarity",
    title: "Process and Product Design",
    summary:
      "Workflow discovery, approval state modeling, and accessible Figma prototypes aligned with business goals.",
    highlights: [
      "Current-state to future-state workflows",
      "Approval state machines",
      "Accessible Figma prototypes",
    ],
  },
  {
    id: "pillar-03",
    index: "03",
    domain: "Verification and Release Readiness",
    title: "Quality and Security Governance",
    summary:
      "Multi-role staging verification, security remediation requirements, and confident release sign-off.",
    highlights: [
      "Multi-role acceptance verification",
      "Security remediation triage",
      "Stakeholder release sign-off",
    ],
  },
] as const;


