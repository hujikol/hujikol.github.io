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
  computeContentRevealDelaySec,
  computeFooterLandingCamera,
  computePanEnvelope,
  getRealmCamPages,
  getRealmCamPos,
  resolveCameraPanPlan,
  resolveRouteRealm,
} from "../lib/sky-transitions.ts";

test("filterProjects narrows 6 verified projects by category and case-insensitive query", () => {
  assert.equal(PROJECT_SLOTS.length, 6);
  assert.equal(filterProjects(PROJECT_SLOTS, "All", "").length, 6);

  const discovery = filterProjects(PROJECT_SLOTS, "Process and Discovery", "");
  assert.equal(discovery.length, 2);
  assert.ok(discovery.every((p) => p.category === "Process and Discovery"));

  const serangkai = filterProjects(PROJECT_SLOTS, "All", "serangkai");
  assert.equal(serangkai.length, 1);
  assert.equal(serangkai[0].id, "project-03");

  const sunflower = filterProjects(PROJECT_SLOTS, "Requirements and Systems", "sunflower");
  assert.equal(sunflower.length, 1);
  assert.equal(sunflower[0].id, "project-04");

  const englishExam = filterProjects(PROJECT_SLOTS, "User Acceptance Testing and Delivery", "english");
  assert.equal(englishExam.length, 1);
  assert.equal(englishExam[0].id, "project-06");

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
  assert.ok(SITE_PROFILE.resumeHref.endsWith(".pdf"));
  assert.ok(
    fs.existsSync(
      path.join("public", SITE_PROFILE.resumeHref.replace(/^\//, "")),
    ),
    "Official resume PDF must exist in public/",
  );
  assert.equal(CAREER_METRICS.length, 4);
  assert.equal(CAREER_METRICS[3].value, "70%+");
  assert.ok(CAREER_METRICS[3].detail.includes("1 week to 1-2 days"));
  assert.equal(CORE_COMPETENCIES.length, 6);
  assert.equal(CAREER_EXPERIENCE.length, 3);
  assert.equal(CAREER_EDUCATION.length, 3);
  assert.ok(SITE_PROFILE.linkedin.includes("linkedin.com/in/"));

  for (const project of PROJECT_SLOTS) {
    assert.equal("sourceNote" in project, false);
    assert.equal("sourceUrl" in project, false);
    assert.equal("sector" in project, false);
    assert.equal("starCoordLabel" in project, false);
    assert.equal(project.title.includes("[Draft Slot]"), false);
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
  const proj06 = getProjectStarCoordinate("project-06", 5);
  assert.equal(findNearestProjectIndex(PROJECT_SLOTS, proj06.x, proj06.y), 5);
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
  assert.equal(getRealmCamPos("dashboard"), 0.0);
  assert.equal(getRealmCamPos("horizon"), 1.0);
  assert.equal(getRealmCamPos("ground"), 1.62);
  assert.equal(getRealmCamPages("space"), -0.95);
  assert.equal(getRealmCamPages("horizon", DEFAULT_DASHBOARD_PAGES), DEFAULT_DASHBOARD_PAGES);
  assert.ok(getRealmCamPages("ground", DEFAULT_DASHBOARD_PAGES) > DEFAULT_DASHBOARD_PAGES);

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

  const sunflower = PROJECT_SLOTS.find((p) => p.id === "project-04");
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




