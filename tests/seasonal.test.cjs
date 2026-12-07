const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function resolveTsPath(basePath) {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return basePath;
}

function loadTs(relative, mocks = {}) {
  const filename = resolveTsPath(path.resolve(root, relative));
  const rawSource = fs
    .readFileSync(filename, "utf8")
    .replace(/\bimport\.meta\.env\b/g, "process.env")
    .replace(/\bimport\.meta\b/g, "({ env: process.env })");
  const compiled = ts.transpileModule(rawSource, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const localRequire = (name) =>
    Object.hasOwn(mocks, name)
      ? mocks[name]
      : name.startsWith("@/")
        ? loadTs(name.slice(2), mocks)
        : name.endsWith(".json")
          ? JSON.parse(
              fs.readFileSync(
                path.resolve(path.dirname(filename), name),
                "utf8",
              ),
            )
          : require(name);
  new Function("require", "module", "exports", compiled)(
    localRequire,
    mod,
    mod.exports,
  );
  return mod.exports;
}

const {
  getSeason,
  resolveActiveSeason,
  SEASON_IDS,
  SEASON_METADATA,
} = loadTs("utils/getSeason.ts");
const { designTokens, seasonalPalettes, themeCss } = loadTs("config/theme.ts");

test("getSeason maps major Sri Lanka calendar dates in Asia/Colombo", () => {
  // Dec 7 2026 in Colombo -> Christmas
  assert.equal(getSeason(new Date("2026-12-07T07:00:00Z")), "christmas");
  // Midnight UTC boundary: 2026-11-30T18:35:00Z == 2026-12-01T00:05:00+05:30
  assert.equal(getSeason(new Date("2026-11-30T18:35:00Z")), "christmas");
  // Dec 26 Colombo afternoon -> Christmas; Dec 27 Colombo morning -> New Year
  assert.equal(getSeason(new Date("2026-12-26T10:00:00Z")), "christmas");
  assert.equal(getSeason(new Date("2026-12-27T04:00:00Z")), "new-year");
  assert.equal(getSeason(new Date("2027-01-03T06:00:00Z")), "new-year");
  // Sinhala & Tamil New Year (Avurudu)
  assert.equal(getSeason(new Date("2026-04-14T06:00:00Z")), "avurudu");
  // Vesak windows
  assert.equal(getSeason(new Date("2026-05-30T06:00:00Z")), "vesak");
  assert.equal(getSeason(new Date("2027-05-19T06:00:00Z")), "vesak");
  // Deepavali windows
  assert.equal(getSeason(new Date("2026-11-08T06:00:00Z")), "diwali");
  assert.equal(getSeason(new Date("2027-10-28T06:00:00Z")), "diwali");
  // Dynamic Black Friday / Cyber Week (4th Thu in Nov 2026 is Nov 26)
  assert.equal(getSeason(new Date("2026-11-27T06:00:00Z")), "black-friday");
  assert.equal(getSeason(new Date("2026-11-30T06:00:00Z")), "black-friday");
  // Non-peak off-season date
  assert.equal(getSeason(new Date("2026-07-15T06:00:00Z")), null);
});

test("resolveActiveSeason supports URL overrides, aliases, and explicit disable", () => {
  const july = new Date("2026-07-15T06:00:00Z");
  const dec = new Date("2026-12-07T06:00:00Z");

  assert.equal(resolveActiveSeason("avurudu", july), "avurudu");
  assert.equal(resolveActiveSeason("VESAK", july), "vesak");
  assert.equal(resolveActiveSeason("deepavali", july), "diwali");
  assert.equal(resolveActiveSeason("blackfriday", july), "black-friday");
  assert.equal(resolveActiveSeason("newYear", july), "new-year");
  assert.equal(resolveActiveSeason("none", dec), null);
  assert.equal(resolveActiveSeason("off", dec), null);
  assert.equal(resolveActiveSeason("invalid-season", dec), "christmas");
});

test("every seasonal palette defines complete design tokens and metadata", () => {
  for (const id of SEASON_IDS) {
    const meta = SEASON_METADATA[id];
    assert.ok(meta, `missing SEASON_METADATA for ${id}`);
    assert.ok(meta.messages.length >= 2, `missing messages for ${id}`);
    assert.ok(seasonalPalettes[id], `missing design-tokens seasonal palette for ${id}`);
    assert.ok(
      themeCss.includes(`[data-season="${id}"]{`),
      `themeCss missing [data-season="${id}"] rule`,
    );
    for (const key of [
      "bar-bg",
      "bar-text",
      "accent",
      "glow",
      "particle-primary",
      "particle-secondary",
      "particle-tertiary",
      "particle-stroke",
    ]) {
      assert.ok(designTokens.seasonal[id][key], `missing token ${id}.${key}`);
    }
  }
});
