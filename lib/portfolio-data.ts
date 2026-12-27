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
  isPlaceholder: boolean;
}

export interface ProjectSlot {
  id: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  role: string;
  status: string;
  sourceUrl?: string;
  sourceNote?: string;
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
    role: "IT Business Analyst",
    status: "Source pending upload",
    sourceUrl: "https://nicholasnanda.super.site/works/sunflower-land",
    sourceNote:
      "Original write-up and visuals could not be fetched automatically (Vercel browser verification gate on nicholasnanda.super.site). Replace bracketed fields once exported.",
    summary:
      "Structured systems analysis dossier for Sunflower Land. Covers functional requirements framing, state/rule mapping, and release acceptance criteria once verified source notes are attached.",
    problemContext:
      "Product initiatives involving interconnected rules, player/user state transitions, and progression loops break down when requirements stay informal. [Add verified Sunflower Land brief: specify the core user problem, system boundary, and stakeholders documented in your Super.site case study.]",
    analysisApproach:
      "Decomposed business rules into explicit state transitions, edge-case tables, and traceable functional specifications linking user intent to technical behavior. [Add verified artifacts, team workflow, and prioritization criteria from the original Sunflower Land write-up.]",
    deliverables: [
      "Functional requirements & rule catalog [attach verified spec summary]",
      "State-transition & edge-case matrix [replace with real scope notes]",
      "Acceptance criteria & verification checklist [add verified test scope]",
    ],
    outcome:
      "[Add verified delivery outcome or shipped milestone from nicholasnanda.super.site/works/sunflower-land. No unverified metrics are published here.]",
    timeframe: "[Quarter / Year]",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "System loop & state boundary plate",
        quote:
          "Clear business rules turn interconnected product mechanics into buildable, testable engineering contracts.",
        context:
          "Template showcase plate. Replace with Sunflower Land architecture screenshot, diagram, or gameplay flow capture from your original page.",
        dimensions: "1200 x 800 PX",
        layout: "lead-left",
        boxTone: "sun",
        diagramKind: "economy",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 02",
        title: "Functional specification & edge-case table",
        quote:
          "Every ambiguity caught inside a decision table is one fewer late defect during sprint delivery.",
        context:
          "Template showcase plate. Replace with an anonymized requirement table, validation rule sheet, or user-flow snapshot.",
        dimensions: "960 x 960 PX",
        layout: "stagger-right",
        boxTone: "cobalt",
        diagramKind: "rules",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 03",
        title: "Verification gate & release readiness",
        quote:
          "Acceptance criteria close the loop between product intent, QA verification, and confident sign-off.",
        context:
          "Template showcase plate. Replace with UAT checklist preview, release note snapshot, or post-launch review capture.",
        dimensions: "1200 x 760 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "uat",
        isPlaceholder: true,
      },
    ],
  },
  {
    id: "BA-02",
    category: "Process & Discovery",
    title: "Serangkai Works",
    role: "IT Business Analyst",
    status: "Source pending upload",
    sourceUrl: "https://nicholasnanda.super.site/serangkai-works",
    sourceNote:
      "Original write-up and visuals could not be fetched automatically (Vercel browser verification gate on nicholasnanda.super.site). Replace bracketed fields once exported.",
    summary:
      "Discovery and process-alignment dossier for Serangkai Works. Frames end-to-end stakeholder handoffs, operational pain points, and structured delivery scoping pending source import.",
    problemContext:
      "Cross-functional projects accumulate friction when intake requests, approvals, and execution handoffs live across disconnected channels. [Add verified Serangkai Works context: describe the client/organization workflow, core bottlenecks, and project objectives from your Super.site page.]",
    analysisApproach:
      "Facilitated structured discovery to separate root operational constraints from requested features, mapping as-is handoffs against a simplified to-be process before committing engineering capacity. [Add verified workshop outputs, roles involved, and solution scope.]",
    deliverables: [
      "As-is & to-be workflow blueprint [attach verified process diagram]",
      "Stakeholder alignment & RACI handoff log [replace with project roles]",
      "Prioritized delivery backlog & scope decisions [add verified milestones]",
    ],
    outcome:
      "[Add verified release note or stakeholder outcome from nicholasnanda.super.site/serangkai-works. No unverified percentages are published here.]",
    timeframe: "[Quarter / Year]",
    showcaseFrames: [
      {
        fig: "FIG. 01",
        title: "End-to-end workflow & handoff map",
        quote:
          "Mapping how work actually moves today exposes manual delays faster than any feature wishlist.",
        context:
          "Template showcase plate. Replace with Serangkai Works process map, service blueprint, or discovery screenshot.",
        dimensions: "1200 x 800 PX",
        layout: "lead-left",
        boxTone: "cobalt",
        diagramKind: "workflow",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 02",
        title: "Stakeholder alignment & decision trail",
        quote:
          "Documented trade-offs keep business expectations and engineering feasibility pointing in the same direction.",
        context:
          "Template showcase plate. Replace with workshop notes, RACI snapshot, or anonymized scoping artifact.",
        dimensions: "960 x 960 PX",
        layout: "stagger-right",
        boxTone: "sun",
        diagramKind: "handoff",
        isPlaceholder: true,
      },
      {
        fig: "FIG. 03",
        title: "Sequenced backlog & delivery milestones",
        quote:
          "Phasing scope around operational risk protects critical launches without stalling long-term value.",
        context:
          "Template showcase plate. Replace with roadmap snapshot, sprint plan, or shipped UI capture.",
        dimensions: "1200 x 760 PX",
        layout: "center-solo",
        boxTone: "ice",
        diagramKind: "roadmap",
        isPlaceholder: true,
      },
    ],
  },
  {
    id: "BA-03",
    category: "UAT & Delivery",
    title: "[Draft Slot] Release Readiness & UAT Governance",
    role: "IT Business Analyst",
    status: "Template slot",
    summary:
      "Reusable IT BA case-study slot for user acceptance testing governance, severity triage, and production rollout readiness across business and engineering squads.",
    problemContext:
      "Late-stage releases stall when test coverage relies on ad-hoc checks instead of traceable acceptance criteria linked to operational risk. [Replace with the specific migration, platform launch, or compliance cycle.]",
    analysisApproach:
      "Established scenario-based UAT matrices mapped directly to functional specs, introduced explicit defect severity gates, and coordinated go/no-go checkpoints with business owners and QA.",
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
          "UAT succeeds when every business stakeholder knows exactly what pass, fail, and deferred mean before day one.",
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
    status: "Template slot",
    summary:
      "Reusable IT BA dossier for reconciling competing stakeholder requests, defining MVP boundaries, and sequencing multi-quarter delivery milestones.",
    problemContext:
      "When operational teams submit parallel requests without a shared intake lens, engineering velocity fragments across low-leverage changes. [Replace with your real program or product context.]",
    analysisApproach:
      "Structured intake reviews around business impact, dependency chains, and delivery effort, translating qualitative stakeholder goals into a sequenced decision log and quarterly milestone plan.",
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
          "A roadmap is only durable once every downstream dependency has a named owner and clear trigger.",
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
