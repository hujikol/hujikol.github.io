import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildContactBody,
  buildContactSubject,
  buildMailtoHref,
  validateContactForm,
} from "../lib/contact.ts";
import { filterGallery, filterProjects } from "../lib/filters.ts";
import {
  ALIGNMENT_PILLARS,
  CAREER_EDUCATION,
  CAREER_EXPERIENCE,
  CAREER_METRICS,
  CORE_COMPETENCIES,
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  PROJECT_SLOTS,
  SITE_PROFILE,
  SKILL_COMPETENCY_ITEMS,
  TECH_STACK_ITEMS,
  WORK_METHODOLOGY,
} from "../lib/portfolio-data.ts";
import {
  AURORA_EASTER_EGG_CHANCE,
  resolveAuroraMode,
} from "../lib/sky-easter-egg.ts";
import {
  SKY_ALBUM_TILE,
  SKY_WORLD_BOUNDS,
  SPACE_WORLD_BOUNDS,
  clampSkyCamera,
  clampSpaceCamera,
  clampSpaceCameraToProjects,
  computeCloudAltitudeKm,
  computeInfiniteCloudAltitudeKm,
  findNearestAlbumIndex,
  findNearestPhotoIndex,
  findNearestProjectIndex,
  formatSkyCoordinates,
  formatSpaceCoordinates,
  getAlbumCoordinate,
  getPhotoCoordinate,
  getProjectStarCoordinate,
  wrapDelta,
  wrapSkyOffset,
} from "../lib/sky-wander.ts";
import {
  HERO_TAGLINE,
  IMAGINATION_CYCLE_DURATION_SEC,
  IMAGINATION_LETTER_COUNT,
  buildDefaultLetterBounds,
  clientToHeroLocalUv,
  computeHeroBoxRect,
  computeLetterHoverTargets,
  computeWordHoverProximity,
  evaluateImaginationLetterCycle,
  uvBoundsToClientRect,
} from "../lib/hero-wordmark.ts";
import {
  DEFAULT_DASHBOARD_PAGES,
  GROUND_CAM_POS,
  LAND_SEAMLESS_THRESHOLD,
  PAN_START_DELAY_MS,
  PENDING_SKY_PAN_TTL_MS,
  computeContentRevealDelaySec,
  computeFooterLandingCamera,
  computePanEnvelope,
  getRealmCamPages,
  getRealmCamPos,
  parsePendingSkyPan,
  resolveCameraPanPlan,
  resolveRouteRealm,
  serializePendingSkyPan,
} from "../lib/sky-transitions.ts";
import {
  RESUME_GATE_HEADER_NAME,
  RESUME_GATE_HEADER_VALUE,
  RESUME_PASSWORD_MAX_LENGTH,
  SlidingWindowRateLimiter,
  constantTimePasswordEquals,
  isSameOriginHeaders,
  isValidPdfBytes,
  validateResumePasswordInput,
} from "../lib/resume-auth.ts";
import {
  AI_CRAWLER_USER_AGENTS,
  AI_MARKDOWN_PATHS,
  DEFAULT_SITE_URL,
  PUBLIC_SAME_AS_URLS,
  buildCanonicalUrl,
  buildContactJsonLd,
  buildGalleryJsonLd,
  buildHomeJsonLd,
  buildProjectsJsonLd,
  buildRobotsConfig,
  buildRobotsMeta,
  buildSitemapEntries,
  buildVerificationConfig,
  getSiteUrl,
  isProductionIndexingEnabled,
  serializeJsonLd,
} from "../lib/seo.ts";
import {
  AI_MARKDOWN_CONTENT_TYPE,
  buildAiAgentMarkdown,
  createAiMarkdownResponse,
  prefersMarkdownResponse,
  resolveMarkdownAlternatePath,
} from "../lib/ai-markdown.ts";

test("filterProjects narrows 10 verified projects by category and case-insensitive query", () => {
  assert.equal(PROJECT_SLOTS.length, 10);
  assert.equal(filterProjects(PROJECT_SLOTS, "All", "").length, 10);

  const discovery = filterProjects(PROJECT_SLOTS, "Process and Discovery", "");
  assert.equal(discovery.length, 4);
  assert.ok(discovery.every((p) => p.category === "Process and Discovery"));

  const requirements = filterProjects(PROJECT_SLOTS, "Requirements and Systems", "");
  assert.equal(requirements.length, 3);
  assert.ok(requirements.every((p) => p.category === "Requirements and Systems"));

  const delivery = filterProjects(PROJECT_SLOTS, "User Acceptance Testing and Delivery", "");
  assert.equal(delivery.length, 3);
  assert.ok(delivery.every((p) => p.category === "User Acceptance Testing and Delivery"));

  const serangkai = filterProjects(PROJECT_SLOTS, "All", "serangkai");
  assert.deepEqual(
    serangkai.map((p) => p.id),
    ["project-04", "project-05"],
  );

  const vuex = filterProjects(PROJECT_SLOTS, "All", "vuex");
  assert.equal(vuex.length, 1);
  assert.equal(vuex[0].id, "project-03");

  const pratama = filterProjects(PROJECT_SLOTS, "All", "pratama");
  assert.equal(pratama.length, 1);
  assert.equal(pratama[0].id, "project-06");

  const sunflower = filterProjects(PROJECT_SLOTS, "Requirements and Systems", "sunflower");
  assert.equal(sunflower.length, 1);
  assert.equal(sunflower[0].id, "project-07");

  const paroki = filterProjects(PROJECT_SLOTS, "User Acceptance Testing and Delivery", "paroki");
  assert.equal(paroki.length, 1);
  assert.equal(paroki[0].id, "project-08");

  const englishExam = filterProjects(PROJECT_SLOTS, "User Acceptance Testing and Delivery", "english");
  assert.equal(englishExam.length, 1);
  assert.equal(englishExam[0].id, "project-09");

  const videocreator = filterProjects(PROJECT_SLOTS, "All", "videocreator");
  assert.equal(videocreator.length, 1);
  assert.equal(videocreator[0].id, "project-10");

  assert.ok(PROJECT_SLOTS.every((p) => p.showcaseFrames.length >= 3));
  assert.ok(PROJECT_SLOTS.every((p) => !p.id.startsWith("BA-")));
  assert.ok(PROJECT_SLOTS.every((p) => p.displayCode.startsWith("Project ")));
  assert.ok(
    PROJECT_SLOTS.every((p) =>
      p.showcaseFrames.every((frame) => frame.fig.startsWith("Figure ")),
    ),
  );

  const empty = filterProjects(PROJECT_SLOTS, "User Acceptance Testing and Delivery", "nonexistent-xyz");
  assert.equal(empty.length, 0);
});

test("project dossiers and dashboard data satisfy career profile hygiene and contain zero sector/planet labels", () => {
  assert.equal(SITE_PROFILE.name, "Nicholas Nanda Sulaksana");
  assert.equal(SITE_PROFILE.fullName, "Nicholas Nanda Sulaksana");
  assert.equal(SITE_PROFILE.resumeHref, "/api/resume");
  assert.ok(
    fs.existsSync(
      path.join("server-assets", SITE_PROFILE.resumeFileName),
    ),
    "Resume PDF must exist in private server-assets/ directory",
  );
  assert.equal(
    fs.existsSync(path.join("public", SITE_PROFILE.resumeFileName)),
    false,
    "Unencrypted resume PDF must not be exposed in public/",
  );
  assert.ok(
    fs.existsSync(path.join("app", "icon.png")),
    "Custom favicon image must exist at app/icon.png",
  );
  assert.equal(WORK_METHODOLOGY.length, 4);
  for (const step of WORK_METHODOLOGY) {
    assert.ok(step.phase && step.title && step.principle && step.detail);
    assert.ok(step.artifacts.length >= 3);
  }
  const lastMethodText = JSON.stringify(WORK_METHODOLOGY[3]);
  assert.equal(/tableau/i.test(lastMethodText), false);
  assert.ok(lastMethodText.includes("SQL Server"));
  assert.ok(lastMethodText.includes("PostgreSQL"));
  assert.ok(lastMethodText.includes("SOW"));

  assert.equal(CAREER_METRICS.length, 4);
  assert.equal(/branch[- ]opening/i.test(JSON.stringify(CAREER_METRICS)), false);
  assert.equal(/branch[- ]opening/i.test(JSON.stringify(PROJECT_SLOTS)), false);
  assert.equal(CAREER_METRICS[3].value, "70%+");
  assert.ok(CAREER_METRICS[3].detail.includes("1 week to 1-2 days"));
  assert.equal(CORE_COMPETENCIES.length, 6);
  assert.equal(CAREER_EXPERIENCE.length, 3);
  assert.equal(CAREER_EDUCATION.length, 3);
  assert.ok(SITE_PROFILE.linkedin.includes("linkedin.com/in/"));

  const superApp = PROJECT_SLOTS.find((p) => p.id === "project-01");
  assert.ok(superApp);
  const superAppText = JSON.stringify(superApp);
  assert.equal(/80%|branch-opening|Microsoft AX/i.test(superAppText), false);

  const hrms = PROJECT_SLOTS.find((p) => p.id === "project-03");
  assert.ok(hrms);
  const hrmsText = JSON.stringify(hrms);
  assert.ok(/Vue|Vuex/.test(hrmsText));
  assert.ok(/payroll/i.test(hrmsText));
  assert.ok(/exclud|without payroll|non-payroll/i.test(hrmsText));

  const sunflower = PROJECT_SLOTS.find((p) => p.id === "project-07");
  assert.ok(sunflower);
  assert.equal(sunflower.showcaseFrames.length, 3);
  assert.equal(sunflower.showcaseFrames[2].beforeSrc, "/projects/sunflower-profile-before.png");
  assert.equal(sunflower.showcaseFrames[2].src, "/projects/sunflower-profile.jpg");
  assert.equal(/auctioneer/i.test(JSON.stringify(sunflower)), false);

  const paroki = PROJECT_SLOTS.find((p) => p.id === "project-08");
  assert.ok(paroki);
  assert.equal(paroki.coverSrc, "/projects/paroki-hero.jpg");
  for (const rel of [
    "projects/paroki-hero.jpg",
    "projects/paroki-lahan.jpg",
    "projects/paroki-logo.png",
    "projects/paroki-qris.png",
  ]) {
    assert.ok(fs.existsSync(path.join("public", rel)), `Missing Paroki Brayut asset: ${rel}`);
  }

  const englishExam = PROJECT_SLOTS.find((p) => p.id === "project-09");
  assert.ok(englishExam);
  assert.equal(englishExam.status, "Work in Progress");
  assert.ok(/voice-to-text/i.test(JSON.stringify(englishExam)));
  assert.ok(/low-spec/i.test(JSON.stringify(englishExam)));

  const videoCreator = PROJECT_SLOTS.find((p) => p.id === "project-10");
  assert.ok(videoCreator);
  assert.equal(videoCreator.status, "Work in Progress");
  assert.ok(JSON.stringify(videoCreator).includes("https://github.com/hujikol/VideoCreator"));

  const siteShellSource = fs.readFileSync(path.join("components", "SiteShell.tsx"), "utf8");
  assert.ok(siteShellSource.includes('"contextmenu"'));
  assert.ok(siteShellSource.includes("mail@sulaksana.dev"));
  assert.ok(siteShellSource.includes("!notFoundActive"));
  assert.ok(siteShellSource.includes("mobile-menu-anchor"));
  assert.ok(siteShellSource.includes("menu-stair-bar is-top"));
  assert.ok(siteShellSource.includes("menu-stair-bar is-mid"));
  assert.ok(siteShellSource.includes("menu-stair-bar is-bot"));
  assert.ok(
    siteShellSource.includes('<MinimalStageFooter variant="stage" />'),
    "404 page must render MinimalStageFooter (Made with Love) aligned with the play/pause fan",
  );

  const notFoundSource = fs.readFileSync(path.join("components", "NotFoundExperience.tsx"), "utf8");
  assert.ok(notFoundSource.includes("WebGLRenderer"));
  assert.ok(notFoundSource.includes("InstancedMesh"));
  assert.ok(notFoundSource.includes("GLYPH_FRAGMENT_SHADER"));
  assert.ok(notFoundSource.includes("const FRACTURE_RADIUS = 18;"));
  assert.ok(notFoundSource.includes("REASSEMBLE_DELAY_MS"));
  assert.ok(notFoundSource.includes("is-webgl-ready"));
  assert.ok(notFoundSource.includes("setNotFoundActive(true)"));

  const globalsCss = fs.readFileSync(path.join("app", "globals.css"), "utf8");
  const menuBlock = globalsCss.match(/\.menu-toggle\s*\{[\s\S]*?\}/);
  assert.ok(menuBlock && menuBlock[0].includes("border: 0;"), ".menu-toggle must have no border");
  const mobileNavBlock = globalsCss.match(/\.mobile-nav\s*\{[\s\S]*?\}/);
  assert.ok(
    mobileNavBlock &&
      mobileNavBlock[0].includes("background: transparent;") &&
      mobileNavBlock[0].includes("border: 0;"),
    ".mobile-nav must be borderless and unboxed",
  );
  const mobileLinkBlock = globalsCss.match(/\.mobile-nav-link\s*\{[\s\S]*?\}/);
  assert.ok(
    mobileLinkBlock && mobileLinkBlock[0].includes("min-block-size: 42px;"),
    ".mobile-nav-link must have a 42px finger-safe touch height",
  );
  const notFoundWrapBlock = globalsCss.match(/\.not-found-wrap\s*\{[\s\S]*?\}/);
  assert.ok(
    notFoundWrapBlock && notFoundWrapBlock[0].includes("overflow-x: clip;"),
    ".not-found-wrap must clip horizontal overflow",
  );
  assert.ok(
    globalsCss.includes(".site-header .nav-link-cta .nav-cta-brush-canvas {\n    display: none !important;"),
    "Mobile viewport must remove the brush stroke effect from Let's Work Together",
  );
  assert.ok(
    globalsCss.includes("inset-inline-start: 50%;\n    inset-block-start: 50%;\n    transform: translate(-50%, -50%);"),
    "Mobile viewport must center Let's Work Together horizontally in the header",
  );

  for (const project of PROJECT_SLOTS) {
    assert.equal("sourceNote" in project, false);
    assert.equal("sourceUrl" in project, false);
    assert.equal("sector" in project, false);
    assert.equal("starCoordLabel" in project, false);
    assert.equal(project.title.includes("[Draft Slot]"), false);

    for (const imgPath of [
      project.coverSrc,
      ...project.showcaseFrames.flatMap((f) => [f.src, f.beforeSrc]),
    ]) {
      if (!imgPath) continue;
      const diskPath = path.join("public", imgPath.replace(/^\//, ""));
      assert.ok(fs.existsSync(diskPath), `Missing project image asset: ${diskPath}`);
    }
  }
  const serialized =
    JSON.stringify(PROJECT_SLOTS) +
    JSON.stringify(GALLERY_ITEMS) +
    JSON.stringify(CORE_COMPETENCIES) +
    JSON.stringify(CAREER_EXPERIENCE);
  assert.equal(/Imported from Notion/i.test(serialized), false);
  assert.equal(/check_specification\.py|MASTER\.md|PandasClean\.py|ScrapPostal\.py/i.test(serialized), false);
  assert.equal(/\bPortal IRK\b|\bPDDN\b/i.test(serialized), false);
  assert.equal(/SECTOR 0|HELIOS|VELA|LYRA|ORION/.test(serialized), false);
});

test("filterGallery returns matching category frames and GALLERY_ALBUMS groups all 20 photos", () => {
  assert.equal(filterGallery(GALLERY_ITEMS, "All").length, GALLERY_ITEMS.length);

  const human = filterGallery(GALLERY_ITEMS, "Human Interest");
  assert.equal(human.length, 5);
  assert.ok(human.every((item) => item.category === "Human Interest"));

  const building = filterGallery(GALLERY_ITEMS, "Building");
  assert.equal(building.length, 4);
  assert.ok(building.every((item) => item.category === "Building"));

  assert.equal(GALLERY_ALBUMS.length, 5);
  const totalInAlbums = GALLERY_ALBUMS.reduce((sum, album) => sum + album.photos.length, 0);
  assert.equal(totalInAlbums, GALLERY_ITEMS.length);
  for (const album of GALLERY_ALBUMS) {
    assert.ok(album.cover && album.cover.src);
    assert.ok(album.photos.length >= 3);
  }
});

test("validateContactForm catches invalid inputs and passes valid brief", () => {
  const invalid = validateContactForm({
    name: "A",
    email: "not-an-email",
    topic: "Full-time role",
    message: "Too short",
  });
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.message);

  const valid = validateContactForm({
    name: "Rina Pratama",
    email: "rina@example.com",
    topic: "Project consulting",
    message: "We need help documenting requirements for our billing revamp.",
  });
  assert.deepEqual(valid, {});
});

test("buildMailtoHref encodes subject and body for safe mailto launch", () => {
  const values = {
    name: "Budi & Co",
    email: "budi@example.com",
    topic: "General inquiry",
    message: "Checking availability for Q1 workflow review?",
  };
  const href = buildMailtoHref(values);
  assert.equal(SITE_PROFILE.email, "hi@sulaksana.dev");
  assert.ok(href.startsWith("mailto:hi@sulaksana.dev?subject="));
  assert.ok(href.includes(encodeURIComponent(buildContactSubject(values))));
  assert.ok(href.includes(encodeURIComponent(buildContactBody(values))));
});

test("source files contain no em dashes (Anti-Slop R-02)", () => {
  const dirs = ["app", "components", "lib"];
  const emDash = "\u2014";
  const offenders = [];

  for (const dir of dirs) {
    for (const entry of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, entry);
      if (fs.statSync(fullPath).isFile()) {
        const content = fs.readFileSync(fullPath, "utf8");
        if (content.includes(emDash)) {
          offenders.push(fullPath);
        }
      }
      if (fs.statSync(fullPath).isDirectory()) {
        for (const sub of fs.readdirSync(fullPath)) {
          const subPath = path.join(fullPath, sub);
          if (fs.statSync(subPath).isFile()) {
            const content = fs.readFileSync(subPath, "utf8");
            if (content.includes(emDash)) {
              offenders.push(subPath);
            }
          }
        }
      }
    }
  }

  assert.deepEqual(offenders, [], `Found em dash in: ${offenders.join(", ")}`);
});

test("resolveAuroraMode respects query overrides and random probability threshold", () => {
  assert.equal(resolveAuroraMode("?aurora=1", 0.99), true);
  assert.equal(resolveAuroraMode("?aurora=true", 0.99), true);
  assert.equal(resolveAuroraMode("?aurora=0", 0.01), false);
  assert.equal(resolveAuroraMode("?aurora=false", 0.01), false);
  assert.equal(resolveAuroraMode("", AURORA_EASTER_EGG_CHANCE - 0.01), true);
  assert.equal(resolveAuroraMode("", AURORA_EASTER_EGG_CHANCE + 0.01), false);
});

test("sky-wander helpers support infinite album wrap and 6 deep-space project coordinates", () => {
  assert.deepEqual(clampSkyCamera(-5000, -5000), {
    x: SKY_WORLD_BOUNDS.minX,
    y: SKY_WORLD_BOUNDS.minY,
  });
  assert.deepEqual(clampSkyCamera(5000, 5000), {
    x: SKY_WORLD_BOUNDS.maxX,
    y: SKY_WORLD_BOUNDS.maxY,
  });

  assert.equal(findNearestPhotoIndex([], 0, 0), -1);
  assert.equal(findNearestPhotoIndex(GALLERY_ITEMS, 0, 0), 0);
  const hi02Index = GALLERY_ITEMS.findIndex((item) => item.id === "hi-02");
  assert.equal(findNearestPhotoIndex(GALLERY_ITEMS, 480, -220), hi02Index);

  assert.equal(formatSkyCoordinates(0, 0), "ORIGIN / 000");
  assert.equal(formatSkyCoordinates(680, -190), "E 680 / N 190");
  assert.equal(formatSkyCoordinates(-540, 410), "W 540 / S 410");

  assert.ok(
    computeCloudAltitudeKm(SKY_WORLD_BOUNDS.minY) >
      computeCloudAltitudeKm(SKY_WORLD_BOUNDS.maxY),
  );

  const fallback = getPhotoCoordinate("unknown-slot", 7);
  assert.ok(Number.isFinite(fallback.x));
  assert.ok(Number.isFinite(fallback.y));
  assert.ok(fallback.x >= SKY_WORLD_BOUNDS.minX && fallback.x <= SKY_WORLD_BOUNDS.maxX);
  assert.ok(fallback.y >= SKY_WORLD_BOUNDS.minY && fallback.y <= SKY_WORLD_BOUNDS.maxY);

  // Infinite repeating album torus math
  assert.equal(wrapDelta(SKY_ALBUM_TILE.width + 120, SKY_ALBUM_TILE.width), 120);
  assert.equal(wrapDelta(-SKY_ALBUM_TILE.width - 95, SKY_ALBUM_TILE.width), -95);
  const wrapped = wrapSkyOffset(0, 0, SKY_ALBUM_TILE.width * 3, -SKY_ALBUM_TILE.height * 2);
  assert.equal(wrapped.dx, 0);
  assert.equal(wrapped.dy, 0);
  assert.equal(findNearestAlbumIndex(GALLERY_ALBUMS, SKY_ALBUM_TILE.width * 4, 0), 0);
  const lnCoord = getAlbumCoordinate("landscape-nature", 1);
  assert.equal(
    findNearestAlbumIndex(
      GALLERY_ALBUMS,
      lnCoord.x + SKY_ALBUM_TILE.width * 2,
      lnCoord.y - SKY_ALBUM_TILE.height * 3,
    ),
    1,
  );
  assert.ok(computeInfiniteCloudAltitudeKm(0) >= 6 && computeInfiniteCloudAltitudeKm(0) <= 15);

  // Deep-space project map helpers
  assert.deepEqual(clampSpaceCamera(-9999, 9999), {
    x: SPACE_WORLD_BOUNDS.minX,
    y: SPACE_WORLD_BOUNDS.maxY,
  });
  const proj10 = getProjectStarCoordinate("project-10", 9);
  assert.equal(findNearestProjectIndex(PROJECT_SLOTS, proj10.x, proj10.y), 9);
  for (let i = 0; i < PROJECT_SLOTS.length; i++) {
    const a = getProjectStarCoordinate(PROJECT_SLOTS[i].id, i);
    assert.ok(a.x >= SPACE_WORLD_BOUNDS.minX && a.x <= SPACE_WORLD_BOUNDS.maxX);
    assert.ok(a.y >= SPACE_WORLD_BOUNDS.minY && a.y <= SPACE_WORLD_BOUNDS.maxY);
    for (let j = i + 1; j < PROJECT_SLOTS.length; j++) {
      const b = getProjectStarCoordinate(PROJECT_SLOTS[j].id, j);
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      assert.ok(dx >= 200 || dy >= 150, `Projects ${i} and ${j} too close`);
      assert.ok(Math.hypot(dx, dy) >= 300, `Projects ${i} and ${j} Euclidean distance < 300`);
    }
  }
  // Project viewport clamping guarantees at least one project stays clearly visible
  for (const [rawX, rawY] of [
    [-9999, 9999],
    [9999, -9999],
    [-2400, -1800],
    [1600, 1400],
  ]) {
    const clamped = clampSpaceCameraToProjects(rawX, rawY, PROJECT_SLOTS, 1280, 800);
    const hasVisible = PROJECT_SLOTS.some((project, idx) => {
      const c = getProjectStarCoordinate(project.id, idx);
      const sx = (c.x - clamped.x) * c.depth;
      const sy = (c.y - clamped.y) * c.depth;
      return Math.abs(sx) <= 520 && Math.abs(sy) <= 320;
    });
    assert.equal(hasVisible, true, `Expected at least 1 visible project for (${rawX}, ${rawY})`);
  }

  assert.equal(formatSpaceCoordinates(0, 0), "CENTER / 0, 0");
  assert.equal(formatSpaceCoordinates(120, -45), "DRIFT +120, +45");
});

test("hero-wordmark helpers compute responsive rect, UV mapping, per-letter hover targets, and 3-stage aurora cycle", () => {
  assert.equal(HERO_TAGLINE, "The sky isn't the limit, your imagination is.");

  // 3-stage cycle: dissolve -> aurora fades out -> crisp letter fades back in
  const idle0 = evaluateImaginationLetterCycle(0);
  assert.deepEqual(idle0, { dissolve: 0, aurora: 0, opacity: 1, active: false });

  const stage1 = evaluateImaginationLetterCycle(0.25);
  assert.equal(stage1.active, true);
  assert.ok(stage1.dissolve > 0.2 && stage1.dissolve < 1);
  assert.ok(stage1.aurora > 0.2);

  const stage2 = evaluateImaginationLetterCycle(0.88);
  assert.equal(stage2.active, true);
  assert.equal(stage2.dissolve, 1);
  assert.equal(stage2.opacity, 0);
  assert.ok(stage2.aurora > 0 && stage2.aurora < 0.85);

  const stage3 = evaluateImaginationLetterCycle(1.45);
  assert.equal(stage3.active, true);
  assert.equal(stage3.dissolve, 0);
  assert.equal(stage3.aurora, 0);
  assert.ok(stage3.opacity > 0.1 && stage3.opacity < 1);

  const done = evaluateImaginationLetterCycle(IMAGINATION_CYCLE_DURATION_SEC + 0.1);
  assert.deepEqual(done, { dissolve: 0, aurora: 0, opacity: 1, active: false });

  const desktop = computeHeroBoxRect(1440, 900, 0);
  assert.equal(desktop.width, 1080);
  assert.equal(desktop.height, Math.round(1080 * 0.34));
  assert.equal(desktop.left, 180);

  const scrolled = computeHeroBoxRect(1440, 900, 200);
  assert.equal(scrolled.top, desktop.top - 200);

  const mobile = computeHeroBoxRect(375, 812, 0);
  assert.equal(mobile.width, Math.round(375 * 0.9));
  assert.ok(mobile.height > mobile.width * 0.65);

  const uvTopLeft = clientToHeroLocalUv(desktop.left, desktop.top, desktop);
  assert.equal(uvTopLeft.x, 0);
  assert.equal(uvTopLeft.y, 1);

  const bounds = { minX: 0.25, minY: 0.2, maxX: 0.75, maxY: 0.45 };
  assert.equal(computeWordHoverProximity(0.5, 0.32, bounds).inside, true);
  assert.equal(computeWordHoverProximity(0.5, 0.32, bounds).proximity, 1);
  assert.deepEqual(computeWordHoverProximity(0.20, 0.32, bounds), { inside: false, proximity: 0 });
  assert.deepEqual(computeWordHoverProximity(0.80, 0.32, bounds), { inside: false, proximity: 0 });
  assert.deepEqual(computeWordHoverProximity(0.35, 0.65, bounds), { inside: false, proximity: 0 });

  // Per-letter isolation on "imagination" (11 letters)
  const letters = buildDefaultLetterBounds(bounds);
  assert.equal(letters.length, IMAGINATION_LETTER_COUNT);
  const midLetter = letters[5];
  const hitMid = computeLetterHoverTargets(
    (midLetter.minX + midLetter.maxX) * 0.5,
    0.32,
    letters,
    bounds,
  );
  assert.equal(hitMid.inside, true);
  assert.equal(hitMid.activeIndex, 5);
  assert.equal(hitMid.targets[5], 1);
  assert.equal(hitMid.targets[0], 0);
  assert.equal(hitMid.targets[10], 0);

  const miss = computeLetterHoverTargets(0.10, 0.32, letters, bounds);
  assert.equal(miss.inside, false);
  assert.equal(miss.activeIndex, -1);
  assert.ok(miss.targets.every((v) => v === 0));

  const clientRect = uvBoundsToClientRect(bounds, desktop);
  assert.equal(clientRect.left, desktop.left + 0.25 * desktop.width);
  assert.equal(clientRect.width, 0.5 * desktop.width);
  assert.equal(clientRect.height, 0.25 * desktop.height);
});

test("sky-transitions helpers synchronize camera pan arrival and content reveal delay", () => {
  assert.equal(resolveRouteRealm("/"), "dashboard");
  assert.equal(resolveRouteRealm("/projects/"), "space");
  assert.equal(resolveRouteRealm("/gallery.html"), "horizon");
  assert.equal(resolveRouteRealm("/contact"), "ground");
  assert.equal(resolveRouteRealm("/unknown"), "atmosphere");

  assert.ok(PAN_START_DELAY_MS >= 100);
  assert.equal(computeContentRevealDelaySec(0), 0);
  assert.ok(computeContentRevealDelaySec(800) >= 0.8);
  assert.ok(computeContentRevealDelaySec(1640) > 1.55);
  assert.ok(computeContentRevealDelaySec(1640) < (PAN_START_DELAY_MS + 1640) / 1000);

  assert.equal(getRealmCamPos("space"), -0.38);
  assert.equal(getRealmCamPos("atmosphere"), -0.38);
  assert.equal(getRealmCamPos("dashboard"), 0.0);
  assert.equal(getRealmCamPos("horizon"), 1.0);
  assert.equal(getRealmCamPos("ground"), 1.62);
  assert.equal(getRealmCamPages("space"), -0.95);
  assert.equal(getRealmCamPages("atmosphere"), -0.95);
  assert.equal(getRealmCamPages("horizon", DEFAULT_DASHBOARD_PAGES), DEFAULT_DASHBOARD_PAGES);
  assert.ok(getRealmCamPages("ground", DEFAULT_DASHBOARD_PAGES) > DEFAULT_DASHBOARD_PAGES);

  // 404 spawns in outer space (-0.38) and pans smoothly downward to Dashboard/Gallery/Contact.
  const notFoundToDashboard = resolveCameraPanPlan("/unknown", "/", -0.38);
  const notFoundToContact = resolveCameraPanPlan("/unknown", "/contact", -0.38);
  assert.equal(notFoundToDashboard.direction, -1);
  assert.ok(notFoundToDashboard.durationMs > 0);
  assert.equal(notFoundToContact.direction, -1);
  assert.ok(notFoundToContact.durationMs > notFoundToDashboard.durationMs);

  // Starting from Hero (0.0): Projects is short UP, Gallery is longer DOWN, Contact (ground) is farthest DOWN.
  const heroToProjects = resolveCameraPanPlan("/", "/projects", 0.0);
  const heroToGallery = resolveCameraPanPlan("/", "/gallery", 0.0);
  const heroToContact = resolveCameraPanPlan("/", "/contact", 0.0);
  assert.equal(heroToProjects.direction, 1);
  assert.equal(heroToGallery.direction, -1);
  assert.equal(heroToContact.direction, -1);
  assert.ok(heroToProjects.distance < heroToGallery.distance);
  assert.ok(heroToGallery.distance < heroToContact.distance);
  assert.ok(heroToProjects.durationMs < heroToGallery.durationMs);
  assert.ok(heroToGallery.durationMs < heroToContact.durationMs);

  // Gallery (1.0) -> Contact (1.62) is a short downward pan onto Earth's green hills.
  const galleryToContact = resolveCameraPanPlan("/gallery", "/contact", 1.0);
  assert.equal(galleryToContact.direction, -1);
  assert.ok(Math.abs(galleryToContact.distance - 0.62) < 1e-6);
  assert.ok(galleryToContact.durationMs < heroToContact.durationMs);

  // Contact (1.62) -> Projects (-0.38) spans the full column UP from Earth to deep space.
  const contactToProjects = resolveCameraPanPlan("/contact", "/projects", 1.62);
  assert.equal(contactToProjects.direction, 1);
  assert.ok(Math.abs(contactToProjects.distance - 2.0) < 1e-6);
  assert.ok(
    computeContentRevealDelaySec(contactToProjects.durationMs) >=
      (PAN_START_DELAY_MS + contactToProjects.durationMs * 0.88) / 1000,
  );

  // Starting from Dashboard footer (1.0): Gallery needs no pan; Projects needs a full upward pan.
  const footerToGallery = resolveCameraPanPlan("/", "/gallery", 1.0);
  const footerToProjects = resolveCameraPanPlan("/", "/projects", 1.0);
  assert.equal(footerToGallery.direction, 0);
  assert.equal(footerToGallery.distance, 0);
  assert.equal(footerToGallery.durationMs, 0);
  assert.equal(footerToProjects.direction, 1);
  assert.ok(footerToProjects.distance > heroToGallery.distance);
  assert.ok(footerToProjects.durationMs > heroToGallery.durationMs);

  // Projects <-> Gallery span the column.
  const projectsToGallery = resolveCameraPanPlan("/projects", "/gallery");
  assert.equal(projectsToGallery.direction, -1);
  assert.ok(Math.abs(projectsToGallery.distance - 1.38) < 1e-6);

  const same = resolveCameraPanPlan("/projects/", "/projects");
  assert.equal(same.direction, 0);
  assert.equal(same.durationMs, 0);

  const env0 = computePanEnvelope(0);
  const envMid = computePanEnvelope(0.5);
  const env1 = computePanEnvelope(1);
  assert.equal(env0.eased, 0);
  assert.equal(env0.velocity, 0);
  assert.ok(Math.abs(envMid.eased - 0.5) < 1e-6);
  assert.ok(Math.abs(envMid.velocity - 1) < 1e-6);
  assert.equal(env1.eased, 1);
  assert.ok(env1.velocity < 1e-6);

  // Land footer camera descent and seamless /contact navigation
  const topCam = computeFooterLandingCamera(0, 3600, 900, 0.0, 1.0);
  assert.equal(topCam.camPos, 0.0);
  assert.equal(topCam.landProgress, 0);

  const midCam = computeFooterLandingCamera(1300, 3600, 900, 0.0, 1.0);
  assert.ok(midCam.camPos > 0 && midCam.camPos < 1);
  assert.equal(midCam.landProgress, 0);

  const footCam = computeFooterLandingCamera(3550, 3600, 900, 0.0, 1.0);
  assert.equal(footCam.camPos, GROUND_CAM_POS);
  assert.equal(footCam.landProgress, 1);

  const fromLandFull = resolveCameraPanPlan("/", "/contact", GROUND_CAM_POS);
  assert.equal(fromLandFull.direction, 0);
  assert.equal(fromLandFull.distance, 0);
  assert.equal(fromLandFull.durationMs, 0);

  const fromLandThreshold = resolveCameraPanPlan("/", "/contact", LAND_SEAMLESS_THRESHOLD + 0.04);
  assert.equal(fromLandThreshold.direction, 0);
  assert.equal(fromLandThreshold.distance, 0);
  assert.equal(fromLandThreshold.durationMs, 0);

  const fromMidSky = resolveCameraPanPlan("/", "/contact", 0.5);
  assert.equal(fromMidSky.direction, -1);
  assert.ok(fromMidSky.durationMs > 0);
});

test("tokenizeProjectText linkifies URLs and Sunflower Land PR numbers without false positives", async () => {
  const { tokenizeProjectText } = await import("../lib/project-links.ts");

  const sunflower = PROJECT_SLOTS.find((p) => p.id === "project-07");
  assert.ok(sunflower);
  assert.equal(
    sunflower.prRepoUrl,
    "https://github.com/sunflower-land/sunflower-land/pull",
  );
  assert.ok(
    sunflower.showcaseFrames[0].maxWidthPx &&
      sunflower.showcaseFrames[0].maxWidthPx <= 240,
    "Sunflower Land Figure 01 should stay compact",
  );

  const prTokens = tokenizeProjectText(
    "Merged (#1238, #1759) and visited https://example.com/docs.",
    { prRepoUrl: sunflower.prRepoUrl },
  );
  const links = prTokens.filter((s) => s.kind === "link");
  assert.deepEqual(links, [
    {
      kind: "link",
      text: "#1238",
      href: "https://github.com/sunflower-land/sunflower-land/pull/1238",
    },
    {
      kind: "link",
      text: "#1759",
      href: "https://github.com/sunflower-land/sunflower-land/pull/1759",
    },
    {
      kind: "link",
      text: "https://example.com/docs",
      href: "https://example.com/docs",
    },
  ]);

  const domainTokens = tokenizeProjectText(
    "Live at parokibrayut.org built with Next.js for Serangkai.Co.",
  );
  assert.deepEqual(
    domainTokens.filter((s) => s.kind === "link"),
    [{ kind: "link", text: "parokibrayut.org", href: "https://parokibrayut.org" }],
  );

  const projectUrlTokens = tokenizeProjectText(
    "Sites: https://ptpratamajayagroup.com/ and https://github.com/hujikol/VideoCreator.",
  );
  assert.deepEqual(
    projectUrlTokens.filter((s) => s.kind === "link"),
    [
      {
        kind: "link",
        text: "https://ptpratamajayagroup.com/",
        href: "https://ptpratamajayagroup.com/",
      },
      {
        kind: "link",
        text: "https://github.com/hujikol/VideoCreator",
        href: "https://github.com/hujikol/VideoCreator",
      },
    ],
  );
});

test("TECH_STACK_ITEMS lists verified technologies with valid SVG logo assets", () => {
  assert.ok(TECH_STACK_ITEMS.length >= 25);
  const seen = new Set();
  for (const item of TECH_STACK_ITEMS) {
    assert.ok(item.id && !seen.has(item.id), `Duplicate tech id: ${item.id}`);
    seen.add(item.id);
    assert.ok(item.name.length > 0);
    assert.ok(item.iconSrc.startsWith("/icons/tech/") && item.iconSrc.endsWith(".svg"));
    const diskPath = path.join("public", item.iconSrc.replace(/^\//, ""));
    assert.ok(fs.existsSync(diskPath), `Missing SVG icon file: ${diskPath}`);
    const svgText = fs.readFileSync(diskPath, "utf8");
    assert.ok(svgText.includes("<svg"), `Invalid SVG markup in ${diskPath}`);
  }
  assert.ok(SKILL_COMPETENCY_ITEMS.length >= 20);
  assert.equal(new Set(SKILL_COMPETENCY_ITEMS).size, SKILL_COMPETENCY_ITEMS.length);
  assert.equal(ALIGNMENT_PILLARS.length, 3);
  for (const pillar of ALIGNMENT_PILLARS) {
    assert.ok(pillar.title && pillar.summary && pillar.highlights.length >= 3);
  }
});

test("OWASP resume auth validates input strictly, compares in constant time, enforces CSRF headers and rate limiting", () => {
  // 1. Strict schema & mass-assignment rejection
  assert.equal(validateResumePasswordInput(null).ok, false);
  assert.equal(validateResumePasswordInput([]).ok, false);
  assert.equal(validateResumePasswordInput({ password: "ok", extra: 1 }).ok, false);
  assert.equal(validateResumePasswordInput({ password: 12345 }).ok, false);
  assert.equal(validateResumePasswordInput({ password: "" }).ok, false);
  assert.equal(
    validateResumePasswordInput({ password: "a".repeat(RESUME_PASSWORD_MAX_LENGTH + 1) }).ok,
    false,
  );
  // Control chars & null bytes rejected
  assert.equal(validateResumePasswordInput({ password: "abc\u0000def" }).ok, false);
  assert.equal(validateResumePasswordInput({ password: "abc\ndef" }).ok, false);

  // Valid passphrase normalized to NFC
  const valid = validateResumePasswordInput({ password: "caf\u0065\u0301-2026!" });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.password, "caf\u00e9-2026!");
  }

  // 2. Constant-time comparison with NFC equivalence
  assert.equal(constantTimePasswordEquals("caf\u0065\u0301-2026!", "caf\u00e9-2026!"), true);
  assert.equal(constantTimePasswordEquals("wrong", "expected-secret"), false);
  assert.equal(constantTimePasswordEquals("", "expected-secret"), false);

  // 3. Same-origin + custom header CSRF protection
  const okHeaders = new Headers({
    host: "sulaksana.dev",
    origin: "https://sulaksana.dev",
    "sec-fetch-site": "same-origin",
    [RESUME_GATE_HEADER_NAME]: RESUME_GATE_HEADER_VALUE,
  });
  assert.equal(isSameOriginHeaders(okHeaders), true);

  const missingCustom = new Headers({
    host: "sulaksana.dev",
    origin: "https://sulaksana.dev",
  });
  assert.equal(isSameOriginHeaders(missingCustom), false);

  const crossOrigin = new Headers({
    host: "sulaksana.dev",
    origin: "https://evil.example",
    [RESUME_GATE_HEADER_NAME]: RESUME_GATE_HEADER_VALUE,
  });
  assert.equal(isSameOriginHeaders(crossOrigin), false);

  // 4. Sliding-window brute-force rate limiter
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  const t0 = 1_000_000;
  assert.equal(limiter.check("1.2.3.4", t0).allowed, true);
  limiter.recordFailure("1.2.3.4", t0);
  limiter.recordFailure("1.2.3.4", t0 + 100);
  assert.equal(limiter.check("1.2.3.4", t0 + 200).allowed, true);
  const blocked = limiter.recordFailure("1.2.3.4", t0 + 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);
  limiter.reset("1.2.3.4");
  assert.equal(limiter.check("1.2.3.4", t0 + 400).allowed, true);

  // 5. Private server-assets resume PDF integrity check
  const pdfBytes = fs.readFileSync(
    path.join("server-assets", SITE_PROFILE.resumeFileName),
  );
  assert.equal(isValidPdfBytes(pdfBytes), true);

  // 6. Hero tagline centered at 35% from top of viewport
  const heroRect = computeHeroBoxRect(1440, 900, 0);
  const visualCenterY = heroRect.top + heroRect.height * 0.48;
  assert.ok(Math.abs(visualCenterY - 900 * 0.35) < 1.5);
});

test("404 styling/scroll-lock, contoured cloud rework, and cross-reload 404 pan handoff work as expected", () => {
  const now = 1_700_000_000_000;
  const serialized = serializePendingSkyPan({
    fromPath: "/__404__",
    toPath: "/contact/",
    fromCamPos: -0.38,
    fromCamPages: -0.95,
    dashboardSpanPages: 2.8,
    sceneTime: 12.5,
    auroraActive: true,
    ts: now,
  });

  // Matches normalized target path within TTL
  const parsed = parsePendingSkyPan(serialized, "/contact", now + 450);
  assert.ok(parsed);
  assert.equal(parsed.fromPath, "/__404__");
  assert.equal(parsed.toPath, "/contact");
  assert.equal(parsed.fromCamPos, -0.38);
  assert.equal(parsed.fromCamPages, -0.95);
  assert.equal(parsed.auroraActive, true);

  // Rejects mismatched target route or expired payload
  assert.equal(parsePendingSkyPan(serialized, "/", now + 450), null);
  assert.equal(
    parsePendingSkyPan(serialized, "/contact", now + PENDING_SKY_PAN_TTL_MS + 100),
    null,
  );
  assert.equal(parsePendingSkyPan("not-json", "/contact", now), null);

  // Verify 404 white sans-serif typography, smooth brush sprite, and vertical scroll lock
  const globalsCss = fs.readFileSync(path.join("app", "globals.css"), "utf8");
  const notFoundCodeBlock = globalsCss.match(/\.not-found-code\s*\{[\s\S]*?\}/);
  assert.ok(
    notFoundCodeBlock &&
      notFoundCodeBlock[0].includes("font-family: var(--font-display);") &&
      notFoundCodeBlock[0].includes("color: #ffffff;"),
    ".not-found-code must use sans-serif display font and pure white color",
  );
  assert.ok(
    globalsCss.includes("html.not-found-scroll-locked") &&
      globalsCss.includes("overflow: hidden;"),
    "404 page must enforce viewport vertical scroll lock",
  );
  assert.ok(
    globalsCss.includes("html.is-pan-handoff-space"),
    "404 pan handoff pre-paint CSS guard must exist",
  );
  const skyBackdropBlock = globalsCss.match(/\.sky-backdrop\s*\{[\s\S]*?\}/);
  assert.ok(
    skyBackdropBlock && !skyBackdropBlock[0].includes("sky-dither.png"),
    ".sky-backdrop must not paint static sky-dither.png before WebGL mounts",
  );
  const skyFallbackBlock = globalsCss.match(/\.sky-backdrop\.is-webgl-fallback\s*\{[\s\S]*?\}/);
  assert.ok(
    skyFallbackBlock && skyFallbackBlock[0].includes("sky-dither.png"),
    "static sky-dither.png fallback must be scoped to .sky-backdrop.is-webgl-fallback",
  );

  const notFoundSrc = fs.readFileSync(
    path.join("components", "NotFoundExperience.tsx"),
    "utf8",
  );
  assert.ok(notFoundSrc.includes("createErosionBrushCanvas"));
  assert.ok(notFoundSrc.includes('gctx.fillStyle = "#ffffff"'));
  assert.ok(notFoundSrc.includes("not-found-scroll-locked"));

  // Verify reworked realistic contoured clouds & premultiplied compositing in DitherSkyCanvas
  const skyCanvasSrc = fs.readFileSync(
    path.join("components", "DitherSkyCanvas.tsx"),
    "utf8",
  );
  assert.ok(skyCanvasSrc.includes("billowFbm"));
  assert.ok(skyCanvasSrc.includes("shadeRealisticCloud"));
  assert.ok(skyCanvasSrc.includes("meadowCumulusFormation"));
  assert.ok(skyCanvasSrc.includes("consumeInitialSkyPan"));
  assert.ok(skyCanvasSrc.includes("is-webgl-fallback"));
});

test("SEO helpers resolve canonical URLs, preview noindex protection, verification hooks, robots.txt, and sitemap.xml", () => {
  assert.equal(getSiteUrl({}), DEFAULT_SITE_URL);
  assert.equal(
    getSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://sulaksana.dev/" }),
    "https://sulaksana.dev",
  );
  assert.equal(
    getSiteUrl({ NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" }),
    DEFAULT_SITE_URL,
  );
  assert.equal(buildCanonicalUrl("/", {}), "https://sulaksana.dev");
  assert.equal(buildCanonicalUrl("/projects/", {}), "https://sulaksana.dev/projects");

  assert.equal(isProductionIndexingEnabled({}), true);
  assert.equal(isProductionIndexingEnabled({ VERCEL_ENV: "production" }), true);
  assert.equal(isProductionIndexingEnabled({ VERCEL_ENV: "preview" }), false);
  assert.equal(isProductionIndexingEnabled({ VERCEL_ENV: "development" }), false);
  assert.equal(isProductionIndexingEnabled({ SEO_NOINDEX: "true" }), false);

  assert.equal(buildVerificationConfig({}), undefined);
  assert.deepEqual(
    buildVerificationConfig({
      GOOGLE_SITE_VERIFICATION: "google-token-123",
      BING_SITE_VERIFICATION: "bing-token-456",
    }),
    {
      google: "google-token-123",
      other: { "msvalidate.01": "bing-token-456" },
    },
  );

  const prodRobotsMeta = buildRobotsMeta({ VERCEL_ENV: "production" });
  assert.ok(prodRobotsMeta && typeof prodRobotsMeta === "object");
  assert.equal(prodRobotsMeta.index, true);
  assert.equal(prodRobotsMeta.follow, true);

  const previewRobotsMeta = buildRobotsMeta({ VERCEL_ENV: "preview" });
  assert.ok(previewRobotsMeta && typeof previewRobotsMeta === "object");
  assert.equal(previewRobotsMeta.index, false);
  assert.equal(previewRobotsMeta.follow, false);

  // robots.txt: production allows traditional search engines and restricts AI bots to contact-only Markdown paths
  const prodRobots = buildRobotsConfig({ VERCEL_ENV: "production" });
  assert.equal(prodRobots.sitemap, "https://sulaksana.dev/sitemap.xml");
  assert.ok(Array.isArray(prodRobots.rules));
  assert.equal(prodRobots.rules.length, 2);
  assert.equal(prodRobots.rules[0].userAgent, "*");
  assert.equal(prodRobots.rules[0].allow, "/");
  assert.deepEqual(prodRobots.rules[0].disallow, ["/api/", "/_vercel/"]);

  const aiRule = prodRobots.rules[1];
  assert.ok(Array.isArray(aiRule.userAgent));
  for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot", "Google-Extended", "CCBot"]) {
    assert.ok(aiRule.userAgent.includes(bot), `Missing AI bot rule for ${bot}`);
  }
  assert.ok(!aiRule.userAgent.includes("Googlebot"));
  assert.ok(!aiRule.userAgent.includes("Bingbot"));
  assert.deepEqual(aiRule.allow, [...AI_MARKDOWN_PATHS]);
  assert.deepEqual(aiRule.disallow, ["/", "/api/", "/_vercel/"]);
  assert.ok(AI_CRAWLER_USER_AGENTS.length >= 25);

  // robots.txt on preview blocks everything and omits sitemap
  const previewRobots = buildRobotsConfig({ VERCEL_ENV: "preview" });
  assert.equal(previewRobots.sitemap, undefined);
  assert.ok(Array.isArray(previewRobots.rules));
  assert.deepEqual(previewRobots.rules, [{ userAgent: "*", disallow: "/" }]);

  // sitemap.xml: covers all 4 canonical routes with images and never exposes /api/resume
  const sitemapEntries = buildSitemapEntries({ VERCEL_ENV: "production" });
  assert.deepEqual(
    sitemapEntries.map((entry) => entry.url),
    [
      "https://sulaksana.dev",
      "https://sulaksana.dev/projects",
      "https://sulaksana.dev/gallery",
      "https://sulaksana.dev/contact",
    ],
  );
  assert.equal(sitemapEntries[0].priority, 1.0);
  assert.equal(sitemapEntries[1].priority, 0.9);
  assert.equal(sitemapEntries[2].priority, 0.9);
  assert.ok(Array.isArray(sitemapEntries[1].images) && sitemapEntries[1].images.length >= 10);
  assert.ok(Array.isArray(sitemapEntries[2].images) && sitemapEntries[2].images.length === GALLERY_ITEMS.length);
  assert.equal(JSON.stringify(sitemapEntries).includes("/api/resume"), false);
  assert.deepEqual(buildSitemapEntries({ VERCEL_ENV: "preview" }), []);
});

test("JSON-LD structured data enforces professional privacy boundaries and covers sitelinks, projects, and gallery", () => {
  const homeLd = buildHomeJsonLd({ VERCEL_ENV: "production" });
  const graph = homeLd["@graph"];
  assert.ok(Array.isArray(graph));

  const person = graph.find((node) => node["@type"] === "Person");
  assert.ok(person);
  assert.equal(person.name, "Nicholas Nanda Sulaksana");
  assert.ok(person.alternateName.includes("Nicholas Nanda"));
  assert.ok(person.alternateName.includes("hujikol"));
  assert.deepEqual(person.sameAs, [...PUBLIC_SAME_AS_URLS]);
  assert.equal(person.sameAs.length, 2);
  assert.equal(JSON.stringify(person).includes("instagram.com"), false);
  assert.equal(JSON.stringify(person).includes("hi@sulaksana.dev"), false);
  assert.equal(JSON.stringify(person).includes("/api/resume"), false);

  const nav = graph.find((node) => node["@id"] === "https://sulaksana.dev/#navigation");
  assert.ok(nav);
  assert.deepEqual(
    nav.itemListElement.map((item) => item.name),
    ["Projects", "Gallery", "Contact"],
  );

  const projectsLd = buildProjectsJsonLd({ VERCEL_ENV: "production" });
  const projectsList = projectsLd["@graph"].find((node) => node["@type"] === "ItemList");
  assert.ok(projectsList);
  assert.equal(projectsList.numberOfItems, PROJECT_SLOTS.length);
  assert.equal(projectsList.itemListElement.length, PROJECT_SLOTS.length);

  const galleryLd = buildGalleryJsonLd({ VERCEL_ENV: "production" });
  const galleryNode = galleryLd["@graph"].find(
    (node) => Array.isArray(node["@type"]) && node["@type"].includes("ImageGallery"),
  );
  assert.ok(galleryNode);
  assert.equal(galleryNode.hasPart.length, GALLERY_ALBUMS.length);
  const totalPhotos = galleryNode.hasPart.reduce(
    (sum, album) => sum + album.image.length,
    0,
  );
  assert.equal(totalPhotos, GALLERY_ITEMS.length);

  const contactLd = buildContactJsonLd({ VERCEL_ENV: "production" });
  assert.ok(contactLd["@graph"].some((node) => node["@type"] === "ContactPage"));

  // XSS sanitization escapes '<' to '\u003c'
  const escaped = serializeJsonLd({ note: "</script><script>alert(1)</script>" });
  assert.equal(escaped.includes("<"), false);
  assert.ok(escaped.includes("\\u003c/script>"));
});

test("AI-agent Markdown stays strictly contact-only, excludes personal data, and negotiates Accept headers safely", async () => {
  const md = buildAiAgentMarkdown({ VERCEL_ENV: "production" });
  assert.ok(md.includes("# Nicholas Nanda Sulaksana"));
  assert.ok(md.includes("https://sulaksana.dev"));
  assert.ok(md.includes("hi@sulaksana.dev"));
  assert.ok(/Do not scrape/i.test(md));

  // Must not leak employers, education, location, socials, projects, or resume details
  for (const forbidden of [
    "Indomaret",
    "Serangkai",
    "Thought Farm",
    "Universitas",
    "Bangkit",
    "Jakarta",
    "linkedin.com",
    "github.com",
    "instagram.com",
    "resume",
    "Paroki",
    "Sunflower",
  ]) {
    assert.equal(
      md.toLowerCase().includes(forbidden.toLowerCase()),
      false,
      `AI Markdown must not contain ${forbidden}`,
    );
  }

  // Content negotiation checks
  assert.equal(prefersMarkdownResponse("text/markdown"), true);
  assert.equal(prefersMarkdownResponse("text/x-markdown"), true);
  assert.equal(prefersMarkdownResponse("text/markdown, text/html;q=0.8"), true);
  assert.equal(
    prefersMarkdownResponse(
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    ),
    false,
  );
  assert.equal(prefersMarkdownResponse("*/*"), false);
  assert.equal(prefersMarkdownResponse("text/markdown;q=0"), false);
  assert.equal(prefersMarkdownResponse("text/html;q=1.0, text/markdown;q=0.5"), false);
  assert.equal(prefersMarkdownResponse(null), false);

  assert.equal(resolveMarkdownAlternatePath("/"), "/index.md");
  assert.equal(resolveMarkdownAlternatePath("/projects/"), "/projects.md");
  assert.equal(resolveMarkdownAlternatePath("/gallery"), "/gallery.md");
  assert.equal(resolveMarkdownAlternatePath("/contact"), "/contact.md");
  assert.equal(resolveMarkdownAlternatePath("/unknown"), "/llms.txt");

  const res = createAiMarkdownResponse({ VERCEL_ENV: "production" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), AI_MARKDOWN_CONTENT_TYPE);
  assert.equal(res.headers.get("Vary"), "Accept");
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow, noai, noimageai");
  assert.equal(await res.text(), md);

  // Static route & Speed Insights wiring assertions
  for (const requiredFile of [
    "proxy.ts",
    "app/robots.ts",
    "app/sitemap.ts",
    "app/manifest.ts",
    "app/opengraph-image.tsx",
    "app/projects/opengraph-image.tsx",
    "app/gallery/opengraph-image.tsx",
    "app/contact/opengraph-image.tsx",
    "app/llms.txt/route.ts",
    "app/index.md/route.ts",
    "app/projects.md/route.ts",
    "app/gallery.md/route.ts",
    "app/contact.md/route.ts",
  ]) {
    assert.ok(fs.existsSync(requiredFile), `Missing SEO/AI route file: ${requiredFile}`);
  }

  const layoutSrc = fs.readFileSync(path.join("app", "layout.tsx"), "utf8");
  assert.ok(layoutSrc.includes("@vercel/speed-insights/next"));
  assert.ok(layoutSrc.includes("<SpeedInsights />"));
  assert.ok(layoutSrc.includes("metadataBase"));

  const homeSrc = fs.readFileSync(path.join("app", "page.tsx"), "utf8");
  assert.ok(homeSrc.includes('<h1 id="intro-heading"'));
  const heroSrc = fs.readFileSync(path.join("components", "DashboardHero.tsx"), "utf8");
  assert.ok(heroSrc.includes('<p id="hero-title"'));
});

