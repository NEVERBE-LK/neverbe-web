const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("favicon and app icons adhere to Google Search guidelines (raster PNG/ICO, no SVG)", () => {
  const indexHtml = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");

  assert.equal(/type=["']image\/svg\+xml["']/.test(indexHtml), false);
  assert.equal(/neverbe-mark-black\.svg/.test(indexHtml), false);
  assert.equal(indexHtml.includes('href="/favicon.ico"'), true);
  assert.equal(indexHtml.includes('href="/icon-192.png"'), true);
  assert.equal(indexHtml.includes('href="/site.webmanifest"'), true);

  assert.equal(fs.existsSync(path.join(__dirname, "../public/favicon.ico")), true);
  assert.equal(fs.existsSync(path.join(__dirname, "../public/icon-192.png")), true);
  assert.equal(fs.existsSync(path.join(__dirname, "../public/site.webmanifest")), true);
  assert.equal(fs.existsSync(path.join(__dirname, "../public/robots.txt")), true);
});

test("static site.webmanifest and robots.txt are valid", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../public/site.webmanifest"), "utf8"),
  );
  assert.equal(manifest.name, "neverbe.");
  assert.equal(manifest.start_url, "/");
  assert.equal(Array.isArray(manifest.icons), true);
  assert.equal(manifest.icons.length >= 2, true);

  const robots = fs.readFileSync(path.join(__dirname, "../public/robots.txt"), "utf8");
  assert.equal(robots.includes("Sitemap: https://neverbe.lk/sitemap.xml"), true);
});
