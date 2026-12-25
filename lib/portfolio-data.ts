export const SITE_PROFILE = {
  name: "Nicholas Nanda",
  role: "IT Business Analyst",
  location: "Indonesia",
  email: "nikolasnanda@gmail.com",
  github: "https://github.com/hujikol",
  instagram: "https://www.instagram.com/nicholas_nanda",
  branch: "quiet-kingfisher",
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

export interface ProjectSlot {
  id: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  status: string;
  summary: string;
  problemContext: string;
  deliverables: string[];
  outcome: string;
  timeframe: string;
}

export const PROJECT_SLOTS: ProjectSlot[] = [
  {
    id: "BA-01",
    category: "Process & Discovery",
    title: "[Draft Slot] Core Workflow Discovery & Bottleneck Audit",
    status: "Template slot",
    summary:
      "Placeholder for a process mapping and bottleneck assessment engagement. Replace with your real project summary.",
    problemContext:
      "[Replace with your project details: which operational workflow had delays, rework, or unclear ownership?]",
    deliverables: [
      "[As-is process flow diagram]",
      "[Pain-point log & root cause notes]",
      "[Prioritized improvement backlog]",
    ],
    outcome:
      "[Replace with verified outcome or delivery note. Do not publish unverified percentages.]",
    timeframe: "[Quarter / Year]",
  },
  {
    id: "BA-02",
    category: "Requirements & Systems",
    title: "[Draft Slot] Functional Specification & API Contract Handoff",
    status: "Template slot",
    summary:
      "Placeholder for a system integration or feature specification written between business teams and engineering.",
    problemContext:
      "[Replace with your project details: what system capability or data exchange needed unambiguous rules?]",
    deliverables: [
      "[Functional specification document]",
      "[Field mapping & validation table]",
      "[Acceptance criteria per user story]",
    ],
    outcome:
      "[Replace with verified launch status or handoff feedback from your team.]",
    timeframe: "[Quarter / Year]",
  },
  {
    id: "BA-03",
    category: "UAT & Delivery",
    title: "[Draft Slot] Release Readiness, UAT Matrix & Rollout Playbook",
    status: "Template slot",
    summary:
      "Placeholder for a user acceptance testing cycle, defect triage workflow, and launch readiness checklist.",
    problemContext:
      "[Replace with your project details: which release or migration required structured business sign-off?]",
    deliverables: [
      "[UAT test script matrix]",
      "[Severity triage & sign-off log]",
      "[Go-live & rollback checklist]",
    ],
    outcome:
      "[Replace with verified release note or post-launch adoption summary.]",
    timeframe: "[Quarter / Year]",
  },
  {
    id: "BA-04",
    category: "Process & Discovery",
    title: "[Draft Slot] Stakeholder Alignment & Backlog Prioritization",
    status: "Template slot",
    summary:
      "Placeholder for cross-team scoping, trade-off workshops, and roadmap sequencing across competing requests.",
    problemContext:
      "[Replace with your project details: how were conflicting stakeholder priorities resolved?]",
    deliverables: [
      "[Stakeholder register & RACI notes]",
      "[Scope decision log]",
      "[Sequenced delivery milestones]",
    ],
    outcome:
      "[Replace with verified alignment outcome or shipped milestone.]",
    timeframe: "[Quarter / Year]",
  },
];

export const GALLERY_CATEGORIES = [
  "All",
  "Sky Studies",
  "Field Notes",
  "Workspace",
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
    id: "sky-01",
    slotLabel: "Live Asset 01",
    title: "Bayer 4x4 Cobalt Cumulus",
    category: "Sky Studies",
    src: "/sky-dither.png",
    alt: "Dithered blue summer sky with sunlit cream cumulus clouds along the bottom corners and wispy upper cirrus streaks",
    width: 480,
    height: 270,
    aspectClass: "wide",
    caption:
      "Original 4x4 Bayer ordered-dither sky asset created for this repository. Serves as the static fallback behind the live WebGL scene.",
    isPlaceholder: false,
    meta: "PNG / 480x270 / Repository asset",
  },
  {
    id: "slot-02",
    slotLabel: "Photo Slot 02",
    title: "[Replace] Cloud Study Frame",
    category: "Sky Studies",
    src: "/gallery/slot-sky-horizon.svg",
    alt: "Placeholder frame for a horizon cloud photograph",
    width: 800,
    height: 600,
    aspectClass: "landscape",
    caption:
      "Replaceable template slot. Swap public/gallery/slot-sky-horizon.svg with your own sky or travel photograph.",
    isPlaceholder: true,
    meta: "Template / 4:3 / Replaceable",
  },
  {
    id: "slot-03",
    slotLabel: "Photo Slot 03",
    title: "[Replace] Vertical Sky Frame",
    category: "Sky Studies",
    src: "/gallery/slot-sky-zenith.svg",
    alt: "Placeholder frame for a vertical sky or architecture photograph",
    width: 600,
    height: 800,
    aspectClass: "portrait",
    caption:
      "Replaceable portrait slot (3:4). Good for tall architectural shots, dusk clouds, or street photography.",
    isPlaceholder: true,
    meta: "Template / 3:4 / Replaceable",
  },
  {
    id: "slot-04",
    slotLabel: "Photo Slot 04",
    title: "[Replace] Workshop Notes",
    category: "Field Notes",
    src: "/gallery/slot-field-notes.svg",
    alt: "Placeholder frame for discovery workshop sketches or process notes",
    width: 800,
    height: 600,
    aspectClass: "landscape",
    caption:
      "Replaceable slot for anonymized whiteboard diagrams, workflow sketches, or event snapshots.",
    isPlaceholder: true,
    meta: "Template / 4:3 / Replaceable",
  },
  {
    id: "slot-05",
    slotLabel: "Photo Slot 05",
    title: "[Replace] Desk & Tools",
    category: "Workspace",
    src: "/gallery/slot-workspace-desk.svg",
    alt: "Placeholder frame for a workspace or hardware photograph",
    width: 960,
    height: 540,
    aspectClass: "wide",
    caption:
      "Replaceable wide slot (16:9). Good for a daily desk setup, notebook, or working environment photo.",
    isPlaceholder: true,
    meta: "Template / 16:9 / Replaceable",
  },
  {
    id: "slot-06",
    slotLabel: "Photo Slot 06",
    title: "[Replace] Reading & Sketches",
    category: "Field Notes",
    src: "/gallery/slot-field-sketch.svg",
    alt: "Placeholder frame for a notebook or diagram photograph",
    width: 600,
    height: 800,
    aspectClass: "portrait",
    caption:
      "Replaceable portrait slot (3:4) for notebook pages, annotated printouts, or conference badge snapshots.",
    isPlaceholder: true,
    meta: "Template / 3:4 / Replaceable",
  },
];

export const CONTACT_TOPICS = [
  "Full-time role",
  "Project consulting",
  "General inquiry",
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];
