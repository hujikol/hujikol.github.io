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
  CAREER_EDUCATION,
  CAREER_EXPERIENCE,
  CAREER_METRICS,
  CORE_COMPETENCIES,
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  PROJECT_SLOTS,
  SITE_PROFILE,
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
  IMAGINATION_LETTER_COUNT,
  buildDefaultLetterBounds,
  clientToHeroLocalUv,
  computeHeroBoxRect,
  computeLetterHoverTargets,
  computeWordHoverProximity,
  uvBoundsToClientRect,
} from "../lib/hero-wordmark.ts";
import {
  DEFAULT_DASHBOARD_PAGES,
  PAN_START_DELAY_MS,
  computeContentRevealDelaySec,
  computePanEnvelope,
  getRealmCamPages,
  getRealmCamPos,
  resolveCameraPanPlan,
  resolveRouteRealm,
} from "../lib/sky-transitions.ts";

test("filterProjects narrows 6 verified projects by category and case-insensitive query", () => {
  assert.equal(PROJECT_SLOTS.length, 6);
  assert.equal(filterProjects(PROJECT_SLOTS, "All", "").length, 6);

  const discovery = filterProjects(PROJECT_SLOTS, "Process & Discovery", "");
  assert.equal(discovery.length, 2);
  assert.ok(discovery.every((p) => p.category === "Process & Discovery"));

  const serangkai = filterProjects(PROJECT_SLOTS, "All", "serangkai");
  assert.equal(serangkai.length, 1);
  assert.equal(serangkai[0].id, "BA-03");

  const sunflower = filterProjects(PROJECT_SLOTS, "Requirements & Systems", "sunflower");
  assert.equal(sunflower.length, 1);
  assert.equal(sunflower[0].id, "BA-04");

  const ielts = filterProjects(PROJECT_SLOTS, "UAT & Delivery", "ielts");
  assert.equal(ielts.length, 1);
  assert.equal(ielts[0].id, "BA-06");

  assert.ok(PROJECT_SLOTS.every((p) => p.showcaseFrames.length >= 3));

  const empty = filterProjects(PROJECT_SLOTS, "UAT & Delivery", "nonexistent-xyz");
  assert.equal(empty.length, 0);
});

test("project dossiers and dashboard data satisfy career profile hygiene and contain zero sector/planet labels", () => {
  assert.equal(CAREER_METRICS.length, 4);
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
  assert.ok(href.startsWith("mailto:nikolasnanda@gmail.com?subject="));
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
  const ba06 = getProjectStarCoordinate("BA-06", 5);
  assert.equal(findNearestProjectIndex(PROJECT_SLOTS, ba06.x, ba06.y), 5);
  assert.equal(formatSpaceCoordinates(0, 0), "CENTER / 0, 0");
  assert.equal(formatSpaceCoordinates(120, -45), "DRIFT +120, +45");
});

test("hero-wordmark helpers compute responsive rect, UV mapping, and per-letter hover targets", () => {
  assert.equal(HERO_TAGLINE, "The sky isn't the limit, your imagination is.");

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
});



