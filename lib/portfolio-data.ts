export const SITE_PROFILE = {
  name: "Nicholas Nanda Sulaksana",
  fullName: "Nicholas Nanda Sulaksana",
  role: "Information Technology Business Analyst",
  location: "Jakarta, Indonesia",
  email: "hi@sulaksana.dev",
  linkedin: "https://linkedin.com/in/nicholasnandasulaksana",
  github: "https://github.com/hujikol",
  instagram: "https://www.instagram.com/nicholas_nanda",
  resumeHref: "/api/resume",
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
      "Employee social and presence super-application and modernized Vue/Vuex HRMS web migration.",
  },
  {
    value: "195",
    label: "SQL routines audited",
    detail:
      "Audited 195 PostgreSQL routines and 199 tables across staging databases with zero schema disruption.",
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
      "Lead functional specifications, integration contracts, security remediation requirements, a social and presence employee super-application, and a modernized Vue/Vuex HRMS web migration across 23,000+ retail stores.",
  },
  {
    period: "September 2021 to July 2023",
    role: "Freelance Business Analyst and Web Developer",
    organization: "Serangkai.Co",
    location: "Yogyakarta, Indonesia",
    summary:
      "Delivered an end-to-end Notary Management System uniting intake, deed tracking, and accounting, plus UI/UX design and frontend engineering for an Electron-installed multipurpose UMKM management desktop app (car wash, laundry, carpet wash, refill water gallon, and employee/customer operations).",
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
    | "simulator"
    | "hierarchy"
    | "hrms"
    | "paroki-mock"
    | "studio";
  src?: string;
  beforeSrc?: string;
  beforeLabel?: string;
  afterLabel?: string;
  mockKind?: "paroki-brayut";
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
  thumbKind:
    | "api"
    | "cloud"
    | "workflow"
    | "economy"
    | "architecture"
    | "simulator"
    | "hierarchy"
    | "hrms"
    | "paroki-mock"
    | "studio";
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
    title: "Enterprise Employee Super-Application: Social, Presence, Contracts and Security",
    role: "Information Technology Business Analyst",
    status: "Live and Verified",
    starTone: "gold",
    thumbKind: "api",
    summary:
      "Functional governance, version four gateway-service interface contracts, database parity audits, and security remediation for an employee social media and presence super-application serving 23,000+ retail stores.",
    problemContext:
      "Operating an internal social media and presence super-application across 23,000+ retail stores required strict gateway-service boundaries, auditable PostgreSQL behavior, and closure of multi-cycle web, mobile, and interface security findings.",
    analysisApproach:
      "Authored formal statements of work, functional specifications, and role-based access policies across Flutter, Laravel, Firebase, Redis, PostgreSQL, and a scoped Go Hexagonal backend migration, backing every contract with automated role-based staging verification and static red-team reconciliation.",
    deliverables: [
      "Standardized 107 version four interface routes (57 Gateway, 50 Service) with authentication and role matrices for social and presence features",
      "Built a 178-request Bruno and Postman suite with automated signed request verification",
      "Audited 195 PostgreSQL routines and 199 tables (21 stored procedures, 38 functions) with zero schema mutations",
      "Reconciled 13 Cybershield security test findings and led static audit across 5 repositories",
      "Authored Go (Echo version four) backend migration specifications for core social and presence endpoints",
    ],
    outcome:
      "Passed 330 of 330 multi-role staging interface tests across 110 endpoint variants, audited 195 PostgreSQL routines with zero schema disruption, and resolved 10 of 10 red-team security findings alongside 2024 and 2026 compliance closures.",
    timeframe: "Indomaret Group · August 2023 to Present",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Gateway-service contract boundary (107 version four routes)",
        quote:
          "Enforcing clean boundaries between 57 Gateway routes and 50 Service routes turns tangled social and presence calls into verifiable contracts.",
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
      "End-to-end specifications for remote, office, and multi-store geofencing, Bluetooth floor detection, offline attendance synchronization, business travel approvals, and a one-time presence-data visualization.",
    problemContext:
      "Field and head-office employees operate across diverse connectivity, floor layouts, and approval chains. Policy memos, attendance anomalies, and offline edge cases needed unambiguous state machines and cost-security trade-off studies.",
    analysisApproach:
      "Combined stakeholder elicitation, cloud provider trade-off analysis, deterministic fraud rule design, automated specification verification, and an accessible Figma workflow to align human resources, mobile, and backend teams rapidly.",
    deliverables: [
      "Specified remote, office, and multi-store geofencing trade-offs and Bluetooth beacon floor logic",
      "Architected offline attendance synchronization plan using queued messaging, outbox storage, and background workers",
      "Authored business travel statements of work, functional specifications, and state machines with automated consistency checks",
      "Designed deterministic proxy-attendance fraud rules and employee identifier migration specifications",
      "Built a 69-screen accessible Figma pipeline and extracted 2.5 years of SQL Server attendance records in Python for a one-time Tableau presence-deviation visualization prototype",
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
        title: "Accessible design pipeline and one-time presence visualization",
        quote:
          "Pairing reusable accessible components with cleansed attendance records shortens discovery from weeks to days.",
        context:
          "Automated 69 mobile screens in Figma and cleansed 2.5 years of SQL Server presence records in Python for a one-time Tableau deviation visualization prototype.",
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
    shortTitle: "HRMS Web Modernization",
    category: "Requirements and Systems",
    title: "Enterprise HRMS Lifecycle Modernization (Microsoft AX to Vue/Vuex)",
    role: "Information Technology Business Analyst",
    status: "Enterprise Modernization",
    starTone: "violet",
    thumbKind: "hrms",
    summary:
      "Modernizing legacy Microsoft AX human resources modules into a standalone Vue.js and Vuex web application covering the complete HRMS employee lifecycle, excluding payroll scope.",
    problemContext:
      "Separate from the mobile social and presence super-application, core enterprise HR operations still depended on aging Microsoft AX workflows that slowed employee lifecycle updates, policy rollouts, and cross-module data traceability.",
    analysisApproach:
      "Translated executive HR policy memoranda and legacy Microsoft AX behaviors into BRD/FSD specifications, normalized relational ERDs, approval state machines, RBAC matrices, and Vuex modular state flows spanning the full employee lifecycle without payroll.",
    deliverables: [
      "End-to-end HRMS lifecycle BRD and FSD specifications (onboarding, master data, mutations, transfers, leave and travel governance, offboarding; payroll excluded)",
      "Microsoft AX to modern relational schema source-to-target data mapping",
      "Role-based access control matrices and approval state machines for Vue/Vuex web modules",
      "Direct SQL Server and PostgreSQL verification queries validating migration rules against SOW targets",
    ],
    outcome:
      "Established structured functional governance and clean domain boundaries to migrate the full non-payroll HRMS lifecycle off legacy Microsoft AX onto a maintainable Vue/Vuex web platform.",
    timeframe: "Indomaret Group · August 2023 to Present",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Legacy Microsoft AX to Vue/Vuex web migration architecture",
        quote:
          "Separating the web HRMS migration from the mobile super-app keeps complex lifecycle rules clear and independently testable.",
        context:
          "Mapped legacy AX forms and business logic into modular Vue/Vuex state stores and clean REST endpoints, strictly excluding payroll.",
        dimensions: "Migration Architecture Plate",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "hrms",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Complete non-payroll HRMS employee lifecycle flows",
        quote:
          "Modeling onboarding, transfers, approvals, and offboarding as explicit state transitions eliminates inconsistent HR records.",
        context:
          "Standardized cross-department handoffs and policy rules across every stage of the employee journey outside payroll.",
        dimensions: "Lifecycle Workflow Plate",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "workflow",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "RBAC policies and source-to-target data parity",
        quote:
          "Clear field-level lineage and access rules protect sensitive employee records throughout the platform cutover.",
        context:
          "Documented authorization gates and SQL Server to PostgreSQL data mapping checks prior to release sign-off.",
        dimensions: "Governance Matrix Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-04",
    displayCode: "Project 04",
    shortTitle: "Serangkai Notary",
    category: "Process and Discovery",
    title: "Serangkai.Co: Notary Management System Digitization",
    role: "Business Analyst, Database Designer and Web Developer",
    status: "Shipped Platform",
    starTone: "emerald",
    thumbKind: "workflow",
    coverSrc: "/projects/serangkai-banner.jpg",
    summary:
      "End-to-end Notary Management System uniting client intake, Akta deed tracking, deadline scheduling, and accounting on a normalized relational database.",
    problemContext:
      "On-site interviews with notary staff surfaced manual bottlenecks: abandoned jobs from missing files, missed deed deadlines, fragmented handoffs, unlogged changes, and paper-based billing.",
    analysisApproach:
      "Conducted user interviews to map current-state bottlenecks into future-state digital workflows, normalized relational schemas, Tailwind component systems, and clickable Figma prototypes across a lean 6-person team.",
    deliverables: [
      "On-site user research and 6 operational bottleneck findings",
      "Functional requirements, current-state and future-state workflows, and sprint documentation",
      "Normalized relational database schema and operational validation modals",
      "Tailwind component system and interactive Figma prototype for deed intake and accounting",
    ],
    outcome:
      "Delivered across a 6-month build and testing cycle plus 3 months of maintenance, replacing scattered spreadsheets and paper registers with auditable digital operations.",
    timeframe: "Serangkai.Co · September 2021 to June 2022",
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
          "Structured modal guards stop incomplete files from slipping downstream and create an auditable trail against missing records.",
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
    id: "project-05",
    displayCode: "Project 05",
    shortTitle: "UMKM Desktop Suite",
    category: "Process and Discovery",
    title: "Serangkai.Co: Multipurpose UMKM Management Desktop App (Electron)",
    role: "UI/UX Designer and Frontend Developer",
    status: "Shipped Desktop App",
    starTone: "cyan",
    thumbKind: "workflow",
    coverSrc: "/projects/umkm-dashboard.jpg",
    summary:
      "UI/UX design and frontend engineering for an Electron-installed desktop management platform (E-Kharisma Abadi) unifying car wash, laundry, carpet wash, refill water gallon, employee, and customer operations.",
    problemContext:
      "Multi-service UMKM operators running car wash, laundry, carpet wash, and refill water gallon counters on paper logs struggled with gross-versus-net revenue tracking, per-employee commission tallying, and high daily order volume.",
    analysisApproach:
      "Designed the complete desktop UI/UX in Figma and developed the frontend in Next.js packaged inside Electron backed by a Python Flask REST API, optimizing fast cashier order entry, searchable 8,000+ row tables, receipt printing, and employee earnings visibility.",
    deliverables: [
      "Complete UI/UX design system and multi-service sidebar navigation for car wash, laundry, carpet wash, and refill water gallon units",
      "Electron-installed Next.js desktop frontend integrated with a Python Flask REST API",
      "Daily, monthly, and annual gross-versus-net revenue dashboards with one-click order launchers",
      "Employee earnings ledger, dated service history, and refill water gallon customer directory",
    ],
    outcome:
      "Shipped into daily shop operations handling 8,200+ tracked service orders across four UMKM business units with real-time gross/net dashboards, receipt printing, and transparent employee payout tracking.",
    timeframe: "Serangkai.Co · March to July 2023",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Multi-service revenue dashboard and quick order launcher",
        quote:
          "Bringing car wash, laundry, carpet wash, and refill water gallon revenue onto one desktop view gives owners instant daily clarity.",
        context:
          "Electron desktop dashboard showing period toggles, gross-versus-net cards, four quick-order buttons, and annual revenue charts.",
        dimensions: "1400 by 734 pixels",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "workflow",
        src: "/projects/umkm-dashboard.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "High-volume car wash order ledger (8,227+ records)",
        quote:
          "Fast filtering, pagination, and one-click receipt printing keep cashier queues moving through peak weekend volume.",
        context:
          "Searchable order table displaying vehicle plates, job tiers, assigned workers, dates, pricing, and instant print triggers.",
        dimensions: "1400 by 735 pixels",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "uat",
        src: "/projects/umkm-orders.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Employee directory with daily and monthly earnings",
        quote:
          "Tracking live daily and monthly totals per staff member eliminates end-of-month payout disputes.",
        context:
          "Staff management view summarizing contact info and real-time accrued income alongside customer management settings.",
        dimensions: "1400 by 735 pixels",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        src: "/projects/umkm-employees.jpg",
        isPlaceholder: false,
      },
      {
        fig: "Figure 04",
        title: "Employee detail view and dated service history",
        quote:
          "Drilling straight into a staff member's dated job log makes commissions and vehicle counts auditable at a glance.",
        context:
          "Per-employee detail view with date-range filters, completed vehicle counts, earnings summary, and full job history table.",
        dimensions: "1400 by 724 pixels",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "handoff",
        src: "/projects/umkm-employee-detail.jpg",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-06",
    displayCode: "Project 06",
    shortTitle: "Pratama Jaya Group",
    category: "Process and Discovery",
    title: "Pratama Jaya Group: B2B Garment Manufacturer Web UI",
    role: "UI Designer",
    status: "Live Production",
    starTone: "gold",
    thumbKind: "workflow",
    coverSrc: "/projects/pratama-cover.jpg",
    summary:
      "Web UI design for an Indonesian B2B OEM, ODM, and private-label garment manufacturer, spanning the landing page, filterable product catalog, and technical garment detail view (live at https://ptpratamajayagroup.com/).",
    problemContext:
      "International apparel brands, retailers, and distributors evaluating factory-direct garment partners need immediate clarity on minimum order quantities (MOQ), fabric GSM weights, customization options, and fast quote pathways.",
    analysisApproach:
      "Crafted a crisp, industrial-modern visual hierarchy pairing factory photography with structured manufacturing specs, clear MOQ and Best Seller badges, multi-facet category and color filters, and persistent WhatsApp and email quote calls to action.",
    deliverables: [
      "Full-page B2B brand landing page highlighting capacity metrics (1,000+ orders served, 5+ years in production), category cards, and buyer FAQ accordion",
      "Filterable product catalog UI with category navigation, color swatch filters, MOQ tags, and direct quote buttons",
      "Technical product detail specification layout covering fabric composition, GSM weight, knit construction, lead time, GOTS certification, and customization options",
      "Consistent light-surface visual design language deployed live at https://ptpratamajayagroup.com/",
    ],
    outcome:
      "Shipped live at https://ptpratamajayagroup.com/ with clear B2B quote conversion paths across landing, catalog, and technical product specification views.",
    timeframe: "Client Web UI · https://ptpratamajayagroup.com/",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Factory-direct landing page, capabilities and buyer FAQ",
        quote:
          "Putting production scale, MOQ flexibility, and direct quote buttons above the fold builds instant trust with overseas buyers.",
        context:
          "Full-page landing UI combining factory hero imagery, category discovery cards, capability highlights, and expandable FAQ items.",
        dimensions: "825 by 2000 pixels",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "workflow",
        src: "/projects/pratama-home.jpg",
        maxWidthPx: 540,
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Multi-facet product catalog with category, color and MOQ filters",
        quote:
          "Pairing clean swatch filters with visible GSM specs and MOQ tags lets procurement teams shortlist styles rapidly.",
        context:
          "Structured B2B catalog grid with sidebar category and color filters, OEM/ODM tags, and dual Request Quote / See Detail actions.",
        dimensions: "1280 by 1579 pixels",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "rules",
        src: "/projects/pratama-catalog.jpg",
        maxWidthPx: 760,
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Technical garment detail and quote conversion view",
        quote:
          "Organizing fabric weight, knit construction, certifications, and lead times beside the MOQ callout reduces back-and-forth sales inquiries.",
        context:
          "Product detail UI with thumbnail gallery, color variant selector, technical specification table, and related garment cards.",
        dimensions: "1280 by 1521 pixels",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        src: "/projects/pratama-detail.jpg",
        maxWidthPx: 760,
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-07",
    displayCode: "Project 07",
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
      "Players managing crafting queues, digital collectible items, and character progression faced ambiguous system states: missing ingredient counts, duplicate avatar states, unbounded achievement counters, and oversized HUD skill-point banners.",
    analysisApproach:
      "Audited core player journeys with remote maintainers to separate actionable system feedback from visual noise, shipping focused React pull requests alongside structured before-and-after interface hierarchy studies.",
    deliverables: [
      "Crafting item remnants indicator (pull request #1238, merged)",
      "Collectible-aware farmer bathing state rule (pull request #1396, merged)",
      "Completed achievement state cap (pull request #1747, merged)",
      "Building progress bar and ready-state concept (adopted in pull request #1759)",
      "Bumpkin experience ring and compact unspent skill-point alert redesign (pull requests #1651 and #1766)",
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
        title: "Dynamic Bumpkin profile and level ring (Before and After)",
        quote:
          "Replacing the wide red skill-point banner with a unified circular experience ring and compact alert badge reclaims screen space while keeping cues clear.",
        context:
          "Before-and-after redesign consolidating avatar states, circular experience progress, and unspent skill alerts around one focal node (pull requests #1651 and #1766).",
        dimensions: "Before: 848 by 546 px · After: 1032 by 322 px",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "rules",
        beforeSrc: "/projects/sunflower-profile-before.png",
        beforeLabel: "Before",
        src: "/projects/sunflower-profile.jpg",
        afterLabel: "After",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-08",
    displayCode: "Project 08",
    shortTitle: "Paroki Brayut",
    category: "User Acceptance Testing and Delivery",
    title: "Web Paroki Brayut: Parish UI/UX, Next.js Build and Zero-Cost Architecture",
    role: "UI/UX Designer, Next.js Developer and Solutions Architect",
    status: "Live Production",
    starTone: "violet",
    thumbKind: "paroki-mock",
    coverSrc: "/projects/paroki-hero.jpg",
    summary:
      "End-to-end UI/UX design, layouting, Next.js 15 development, full deployment setup, and zero-cost split-storage architecture for Paroki Brayut Santo Yohanes Paulus II (parokibrayut.org, https://github.com/hujikol/web-paroki-md).",
    problemContext:
      "A non-profit parish community needed a welcoming editorial identity, Mass schedules, news publishing, room scheduling without double-bookings, asset inventory tracking, and multi-role administration on a strict zero-dollar monthly infrastructure budget.",
    analysisApproach:
      "Owned the entire lifecycle from UI/UX design and responsive page layouting (Rubik and Libre Baskerville typography with a warm dark-navy and gold editorial system) through Next.js 15 development, Vercel/GitHub/Firebase deployment setup, and free-tier storage trade-offs.",
    deliverables: [
      "Complete UI/UX design and responsive layouting across hero, parish identity, Mass schedule, community news, gallery, and QRIS donation flows",
      "Full Next.js 15 App Router development with Framer Motion, Lenis smooth scrolling, and GitHub Markdown CMS",
      "End-to-end production deployment setup on Vercel Hobby, GitHub App content repository, Google Drive media proxy, and Firebase Spark",
      "Six defense-in-depth access roles, room-booking conflict guards, and strict security headers",
    ],
    outcome:
      "Designed, built in Next.js, and deployed live at parokibrayut.org at zero recurring hosting cost with full editorial publishing, Mass scheduling, and parish administration.",
    timeframe: "Live Production · parokibrayut.org",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Authentic full-page website showcase (parokibrayut.org)",
        quote:
          "Pairing real church photography with warm editorial storytelling, clear Mass schedules, and QRIS donation flows turns a parish portal into a welcoming home online.",
        context:
          "Built directly from the production parokibrayut.org assets and sections (ImmersiveHero, IdentitySection, WorshipInvitation, CommunityStories, ImpactDonation, and Footer). Scroll inside the frame or jump between sections; parokibrayut.org enforces X-Frame-Options: DENY against third-party iframes.",
        dimensions: "Authentic Full-Page Showcase · parokibrayut.org",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "paroki-mock",
        mockKind: "paroki-brayut",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "Zero-cost split-storage composable topology",
        quote:
          "Matching each data type to the right free-tier primitive eliminates recurring software bills without sacrificing editorial speed.",
        context:
          "Combines GitHub content commits, 7-day cached Google Drive media proxying, and Firestore for live scheduling state.",
        dimensions: "Frugal Topology Plate",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "architecture",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Six-role defense-in-depth access and deployment setup",
        quote:
          "Enforcing six granular roles directly inside Server Actions alongside automated Vercel deployments keeps community publishing safe as volunteers rotate.",
        context:
          "Separates super administrator, parish administrator, regional administrator, news administrator, news reporter, and data administrator permissions with full environment and security header setup.",
        dimensions: "Role Access and Deploy Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "handoff",
        isPlaceholder: false,
      },
    ],
  },
  {
    id: "project-09",
    displayCode: "Project 09",
    shortTitle: "English Exam Studio",
    category: "User Acceptance Testing and Delivery",
    title: "English Exam Studio: Offline-First AI Simulator (WIP)",
    role: "Application Engineer and System Designer",
    status: "Work in Progress",
    starTone: "cyan",
    thumbKind: "simulator",
    summary:
      "Work-in-progress zero-backend React 19 and TypeScript exam simulator pairing local Kokoro neural speech, quote-verified rubric grading, and 494 automated tests, while researching accurate lightweight browser voice-to-text models for low-spec laptops.",
    problemContext:
      "Self-study English learners need realistic timed exam practice without recurring server fees. The simulator is actively being refined because finding a voice-to-text model that stays accurate yet lightweight enough to run in the browser on low-spec laptops remains an open challenge.",
    analysisApproach:
      "Separated deterministic objective scoring from quote-verified language model rubric evaluation and local Kokoro WebAssembly text-to-speech, while actively benchmarking native Web Speech API against quantized ONNX and WebAssembly speech-to-text models on memory-constrained laptops.",
    deliverables: [
      "React 19 and TypeScript zero-backend exam simulator with IndexedDB and Web Audio recording",
      "Local Kokoro WebAssembly neural speech synthesis with silence detection and ongoing browser voice-to-text model evaluation",
      "80+ Speaking Part 1 topics, 64 cue cards, and 14 Reading question types with deterministic scoring",
      "Quote-verified rubric evaluation for Writing and Speaking plus calibration harness and 494 automated tests",
    ],
    outcome:
      "Active Work in Progress (494 passing unit and integration tests on core reading, listening, writing, and speaking flows); currently focused on selecting an accurate, low-memory browser voice-to-text model that runs reliably on low-spec laptops.",
    timeframe: "Independent Engineering (WIP) · https://github.com/hujikol/IELTS-Practice",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Local WebAssembly speech and voice-to-text evaluation loop",
        quote:
          "Balancing transcription accuracy against CPU and RAM budgets on low-spec laptops is the central engineering trade-off still in active development.",
        context:
          "Integrates quantized Kokoro speech synthesis with Web Audio recording while benchmarking lightweight browser voice-to-text options.",
        dimensions: "WIP Speech Pipeline Plate",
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
          "Treating prompt rubrics and scoring parsers like deterministic software makes automated assessment repeatable while speech recognition matures.",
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
  {
    id: "project-10",
    displayCode: "Project 10",
    shortTitle: "YouTube Music Studio",
    category: "User Acceptance Testing and Delivery",
    title: "VideoCreator: Local AI Music Composition and YouTube Video Studio (WIP)",
    role: "Creator and Full-Stack Systems Engineer",
    status: "Work in Progress",
    starTone: "violet",
    thumbKind: "studio",
    summary:
      "Work-in-progress 100% local Go, React 19, and Python studio (https://github.com/hujikol/VideoCreator) for full AI instrumental music generation, ONNX audio-to-MIDI/ABC transcription, browser DAW mixing, 1080p video rendering, and automated YouTube publishing.",
    problemContext:
      "Producing long-form ambient music channels normally requires juggling disconnected DAWs, sample libraries, video editors, thumbnail tools, and manual YouTube uploads. Building one unified local workstation removes recurring cloud rendering fees while preserving full creative control.",
    analysisApproach:
      "Architected a Go 1.26 REST and SSE orchestrator embedding a React 19 + TypeScript + StyleX Studio UI alongside a local Python FastAPI ABC 2.1 Ambient Synth sidecar (sfizz_render SFZ banks, FluidSynth, pedalboard, ONNX htdemucs 4-stem separation, and Basic Pitch transcription) and a 48 kHz Web Audio multi-track DAW mixer.",
    deliverables: [
      "Local ABC 2.1 ambient music composition and ONNX 4-stem / Basic Pitch audio-to-MIDI and ABC transcription workbench",
      "Browser-based 48 kHz Web Audio multi-track DAW mixer with EQ, compression, reverb, LUFS normalization, and FFmpeg bounce",
      "Crossfaded album mastering, 1080p H.264 hardware-accelerated FFmpeg video rendering, and AI art-directed dynamic thumbnails",
      "Persistent background schedule queue, YouTube channel analyzer presets, and YouTube Data API v3 / Studio automation",
    ],
    outcome:
      "Active Work in Progress at https://github.com/hujikol/VideoCreator, integrating full local instrumental music synthesis, DAW mixing, and 1080p YouTube video production into one self-hosted workstation.",
    timeframe: "Independent Engineering (WIP) · https://github.com/hujikol/VideoCreator",
    showcaseFrames: [
      {
        fig: "Figure 01",
        title: "Full musical generation, ONNX transcription and SFZ synthesis",
        quote:
          "Combining structured ABC 2.1 composition with local SFZ and FluidSynth stems brings instrumental album generation fully offline.",
        context:
          "Supports audio-to-MIDI/ABC transcription via htdemucs and Basic Pitch ONNX models plus instant instrument replacement.",
        dimensions: "Music Synthesis Plate",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "studio",
        isPlaceholder: false,
      },
      {
        fig: "Figure 02",
        title: "48 kHz browser DAW mixer and 1080p video pipeline",
        quote:
          "Mixing stems in Web Audio and rendering straight to 1080p H.264 via FFmpeg collapses music mastering and video creation into one queue.",
        context:
          "Adds per-track EQ, compression, reverb, LUFS mastering, dynamic thumbnails, and chapter timestamp generation.",
        dimensions: "DAW and Video Pipeline Plate",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "workflow",
        isPlaceholder: false,
      },
      {
        fig: "Figure 03",
        title: "Go, React and Python FastAPI local sidecar topology",
        quote:
          "Embedding the React Studio SPA inside a Go binary supervising a Python synth sidecar keeps deployment single-machine and predictable.",
        context:
          "Uses SSE live logs, persistent schedule queues, Google Drive sync, and YouTube Data API / Studio automation.",
        dimensions: "Workstation Topology Plate",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "architecture",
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

export interface MethodologyStep {
  id: string;
  index: string;
  phase: string;
  title: string;
  principle: string;
  detail: string;
  artifacts: readonly string[];
}

export const WORK_METHODOLOGY: readonly MethodologyStep[] = [
  {
    id: "method-01",
    index: "01",
    phase: "Discover and Align",
    title: "Find the real bottleneck before writing a ticket.",
    principle: "Operational clarity comes before feature requests.",
    detail:
      "I run stakeholder elicitation sessions, map current and target workflows in BPMN 2.0, and turn executive policy into clear gap and root-cause analyses.",
    artifacts: [
      "Requirements Elicitation",
      "BPMN 2.0 Workflows",
      "Root-Cause Analysis",
    ],
  },
  {
    id: "method-02",
    index: "02",
    phase: "Specify and Prototype",
    title: "Turn ambiguity into clear contracts and UX flows.",
    principle: "Specs, designs, and APIs should speak the same language.",
    detail:
      "I write BRD, FSD, and SOW specifications paired with UX-first Figma flows, state machines, ERDs, and REST API contracts so engineering can build without guesswork.",
    artifacts: [
      "BRD / FSD / SOW",
      "UX-First Figma Flows",
      "REST API Contracts & RBAC",
    ],
  },
  {
    id: "method-03",
    index: "03",
    phase: "Validate and Harden",
    title: "Verify data parity and security before release.",
    principle: "Catch edge cases in staging, not in production.",
    detail:
      "I audit SQL routines and data mappings without disrupting schemas, run multi-role Postman and Bruno suites, and triage OWASP findings into clear engineering fixes.",
    artifacts: [
      "SQL Parity Audits",
      "Postman & Bruno Suites",
      "OWASP Triage & UAT",
    ],
  },
  {
    id: "method-04",
    index: "04",
    phase: "Deliver and Iterate",
    title: "Keep business and engineering moving together.",
    principle: "Alignment continues from backlog through rollout.",
    detail:
      "I groom prioritized Jira backlogs across Agile sprints, weigh cloud and architecture trade-offs with engineers, and verify outcomes by querying SQL Server and PostgreSQL directly, running independent research, and comparing results against targeted SOW outcomes.",
    artifacts: [
      "Agile Backlog Grooming",
      "SQL Server & PostgreSQL Checks",
      "SOW Outcome Verification",
    ],
  },
] as const;



