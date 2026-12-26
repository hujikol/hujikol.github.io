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
import { GALLERY_ITEMS, PROJECT_SLOTS } from "../lib/portfolio-data.ts";
import {
  AURORA_EASTER_EGG_CHANCE,
  resolveAuroraMode,
} from "../lib/sky-easter-egg.ts";
import {
  SKY_WORLD_BOUNDS,
  clampSkyCamera,
  computeCloudAltitudeKm,
  findNearestPhotoIndex,
  formatSkyCoordinates,
  getPhotoCoordinate,
} from "../lib/sky-wander.ts";

test("filterProjects narrows by category and case-insensitive query", () => {
  assert.equal(filterProjects(PROJECT_SLOTS, "All", "").length, PROJECT_SLOTS.length);

  const discovery = filterProjects(PROJECT_SLOTS, "Process & Discovery", "");
  assert.equal(discovery.length, 2);
  assert.ok(discovery.every((p) => p.category === "Process & Discovery"));

  const apiMatch = filterProjects(PROJECT_SLOTS, "All", "api contract");
  assert.equal(apiMatch.length, 1);
  assert.equal(apiMatch[0].id, "BA-02");

  const empty = filterProjects(PROJECT_SLOTS, "UAT & Delivery", "nonexistent-xyz");
  assert.equal(empty.length, 0);
});

test("filterGallery returns matching category frames", () => {
  assert.equal(filterGallery(GALLERY_ITEMS, "All").length, GALLERY_ITEMS.length);

  const sky = filterGallery(GALLERY_ITEMS, "Sky Studies");
  assert.equal(sky.length, 3);
  assert.ok(sky.every((item) => item.category === "Sky Studies"));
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

test("sky-wander helpers clamp bounds, locate nearest frame, and format coordinates", () => {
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
  const slot02Index = GALLERY_ITEMS.findIndex((item) => item.id === "slot-02");
  assert.equal(findNearestPhotoIndex(GALLERY_ITEMS, 680, -190), slot02Index);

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
});


