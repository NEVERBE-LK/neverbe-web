const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function resolveTsPath(basePath) {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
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
              fs.readFileSync(path.resolve(path.dirname(filename), name), "utf8"),
            )
          : require(name);

  new Function("require", "module", "exports", compiled)(
    localRequire,
    mod,
    mod.exports,
  );
  return mod.exports;
}

const routeSeo = loadTs("utils/routeSeo.ts");
const categorySlug = loadTs("utils/categorySlug.ts");
const sitemapXml = loadTs("utils/sitemapXml.ts");
const { BusinessInfo } = loadTs("config/BusinessInfo.ts");
const worker = loadTs("src/worker.ts").default;

const sampleProduct = {
  id: "nik-67cc9",
  productId: "nik-67cc9",
  name: "Air Force 1 '07",
  brand: "Nike",
  category: "Sneakers",
  description: "<p>Clean white leather low-top sneakers with Air cushioning.</p>",
  thumbnail: { url: "https://storage.neverbe.lk/af1.jpg" },
  variants: [{ id: "v1", variantId: "v1", variantName: "White", images: [], sizes: ["41", "42"], status: true }],
  weight: 900,
  sellingPrice: 6990,
  marketPrice: 9500,
  discount: 10,
  inStock: true,
  status: true,
  listing: true,
};

test("featured collections prioritize top Sri Lanka footwear search categories", () => {
  const featured = Array.from(categorySlug.FEATURED_COLLECTION_SLUGS);
  assert.ok(featured.includes("running-shoes"));
  assert.ok(featured.includes("sports-shoes"));
  assert.ok(featured.includes("sneakers"));
  assert.ok(featured.includes("slides-sandals"));
  for (const mapping of categorySlug.CATEGORY_MAPPINGS) {
    assert.equal(mapping.description.includes("neverbe.."), false);
  }
});

test("BusinessInfo spells Delgoda accurately and store schema uses ShoeStore", () => {
  assert.equal(BusinessInfo.city, "Delgoda");
  assert.equal(BusinessInfo.addressLine2, "Delgoda");
  const homeSeo = routeSeo.resolveRouteSeo("/");
  assert.equal(homeSeo.canonical, "https://neverbe.lk");
  assert.equal(homeSeo.noindex, false);
  const store = homeSeo.baseJsonLd.find((node) => Array.isArray(node["@type"]));
  assert.deepEqual(store["@type"], ["ShoeStore", "ClothingStore"]);
  assert.equal(store.currenciesAccepted, "LKR");
  assert.equal(store.address.addressLocality, "Delgoda");
});

test("collection routes resolve Sri Lanka SERP titles, pagination canonicals, and facet noindex", () => {
  const running = routeSeo.resolveRouteSeo("/collections/running-shoes", "");
  assert.match(running.title, /Running & Jogging Shoes Sri Lanka/i);
  assert.equal(running.canonical, "https://neverbe.lk/collections/running-shoes");
  assert.equal(running.noindex, false);

  const sports = routeSeo.resolveRouteSeo("/collections/sports-shoes", "");
  assert.match(sports.title, /Sports & Gym Shoes Sri Lanka/i);

  const page2 = routeSeo.resolveRouteSeo("/collections/running-shoes", "page=2");
  assert.equal(page2.canonical, "https://neverbe.lk/collections/running-shoes?page=2");
  assert.match(page2.title, /Page 2$/);
  assert.equal(page2.noindex, false);

  const filtered = routeSeo.resolveRouteSeo("/collections/sneakers", "brand=nike&sort=low");
  assert.equal(filtered.canonical, "https://neverbe.lk/collections/sneakers");
  assert.equal(filtered.noindex, true);
  assert.equal(filtered.nofollow, false);

  const variantRedirect = routeSeo.resolveRouteSeo("/collections/Running Shoes", "page=2");
  assert.equal(variantRedirect.status, 301);
  assert.equal(variantRedirect.redirectTo, "/collections/running-shoes?page=2");

  const unknown = routeSeo.resolveRouteSeo("/nonexistent-route", "");
  assert.equal(unknown.status, 404);
  assert.equal(unknown.noindex, true);
});

test("product SEO targets Price in Sri Lanka in LKR and preserves Replica disclosures", () => {
  const head = routeSeo.resolveProductRouteSeo(sampleProduct);
  // calculateFinalPrice rounds LKR prices to nearest 10 (6990 * 0.9 = 6291 -> 6290)
  assert.match(head.title, /Nike Air Force 1 '07 Price in Sri Lanka — LKR 6,290 \| neverbe\./);
  assert.match(head.description, /LKR 6,290/);
  assert.match(head.description, /Cash on Delivery/);
  assert.equal(head.canonical, "https://neverbe.lk/collections/products/nik-67cc9");
  assert.equal(head.ogType, "product");
  assert.equal(head.ogImage, "https://storage.neverbe.lk/af1.jpg");

  const replicaProduct = {
    ...sampleProduct,
    description: "Disclaimer: This is a high-quality replica product, not original.",
  };
  const replicaHead = routeSeo.resolveProductRouteSeo(replicaProduct);
  assert.match(replicaHead.title, /\(Replica\)/);
  assert.match(replicaHead.description, /\(Replica\)/);
  assert.ok(replicaHead.description.length <= 160);
});

test("injectHeadSeoIntoHtml updates tags cleanly without duplicating head tags", () => {
  const baseHtml = fs.readFileSync(path.resolve(root, "index.html"), "utf8");
  const seo = routeSeo.resolveProductRouteSeo(sampleProduct);
  const injected = routeSeo.injectHeadSeoIntoHtml(baseHtml, seo);

  assert.equal((injected.match(/<title>/g) || []).length, 1);
  assert.equal((injected.match(/name="description"/g) || []).length, 1);
  assert.equal((injected.match(/name="robots"/g) || []).length, 1);
  assert.equal((injected.match(/property="og:title"/g) || []).length, 1);
  assert.equal((injected.match(/rel="canonical"/g) || []).length, 1);
  assert.ok(injected.includes(seo.canonical));
  assert.ok(injected.includes('data-edge-jsonld="true"'));
  assert.ok(injected.includes('data-edge-route-jsonld="true"'));
  assert.ok(injected.includes('property="og:image" content="https://storage.neverbe.lk/af1.jpg"'));
});

test("generateCatalogSitemapXml builds valid escaped XML and rejects incomplete API reads", async () => {
  const mockFetch = async (url) => {
    if (url.includes("/web/products")) {
      return {
        total: 1,
        dataList: [{ ...sampleProduct, category: "Running Shoes", updatedAt: "2026-12-06T00:00:00Z" }],
      };
    }
    return {
      total: 1,
      dataList: [{ id: "combo&one", updatedAt: "2026-12-06T00:00:00Z" }],
    };
  };
  const { xml, count } = await sitemapXml.generateCatalogSitemapXml("https://api.neverbe.lk/api/v1", mockFetch);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes("<loc>https://neverbe.lk/collections/running-shoes</loc>"));
  assert.ok(xml.includes("<loc>https://neverbe.lk/collections/products/nik-67cc9</loc>"));
  assert.ok(xml.includes("<loc>https://neverbe.lk/collections/combos/combo%26one</loc>"));
  assert.ok(count >= 12);

  await assert.rejects(
    sitemapXml.generateCatalogSitemapXml("https://api.neverbe.lk/api/v1", async () => ({ total: 5, dataList: [] })),
    /Incomplete catalog|Invalid catalog/,
  );
});

test("Cloudflare Worker handles www 301 redirect, preview noindex, sitemap, and edge product SEO", async () => {
  const baseHtml = fs.readFileSync(path.resolve(root, "index.html"), "utf8");
  const mockEnv = {
    API_BASE_URL: "https://api.example.test/api/v1",
    ASSETS: {
      async fetch(input) {
        const reqUrl = typeof input === "string" ? input : input.url;
        if (reqUrl.endsWith("/robots.txt")) {
          return new Response("User-agent: *\nAllow: /\nSitemap: https://neverbe.lk/sitemap.xml\n", {
            status: 200,
            headers: { "Content-Type": "text/plain" },
          });
        }
        return new Response(baseHtml, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      },
    },
  };
  const ctx = { waitUntil() {} };

  // 1. www -> apex 301 redirect preserving path and query
  const wwwRes = await worker.fetch(
    new Request("https://www.neverbe.lk/collections/running-shoes?page=2"),
    mockEnv,
    ctx,
  );
  assert.equal(wwwRes.status, 301);
  assert.equal(wwwRes.headers.get("location"), "https://neverbe.lk/collections/running-shoes?page=2");

  // 1b. /review shortlink redirects 302 directly to Google review URL
  const reviewRes = await worker.fetch(new Request("https://neverbe.lk/review"), mockEnv, ctx);
  assert.equal(reviewRes.status, 302);
  assert.equal(
    reviewRes.headers.get("location"),
    "https://search.google.com/local/writereview?placeid=ChIJ2TyZoff_4joRgDt7is46uRk",
  );

  const reviewSlashHead = await worker.fetch(
    new Request("https://neverbe.lk/review/", { method: "HEAD" }),
    mockEnv,
    ctx,
  );
  assert.equal(reviewSlashHead.status, 302);
  assert.equal(
    reviewSlashHead.headers.get("location"),
    "https://search.google.com/local/writereview?placeid=ChIJ2TyZoff_4joRgDt7is46uRk",
  );

  // 2. Preview host blocks robots and sets X-Robots-Tag
  const previewRobots = await worker.fetch(new Request("https://dev.neverbe.lk/robots.txt"), mockEnv, ctx);
  assert.match(await previewRobots.text(), /Disallow: \//);
  assert.equal(previewRobots.headers.get("x-robots-tag"), "noindex, nofollow");

  const previewHtml = await worker.fetch(
    new Request("https://dev.neverbe.lk/collections/running-shoes", { headers: { Accept: "text/html" } }),
    mockEnv,
    ctx,
  );
  assert.equal(previewHtml.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.match(await previewHtml.text(), /content="noindex, nofollow"/);

  // 3. Mock fetch for product + sitemap
  const origFetch = global.fetch;
  global.fetch = async (input) => {
    const u = String(input);
    if (u.endsWith("/web/products/nik-67cc9")) {
      return new Response(JSON.stringify(sampleProduct), { status: 200 });
    }
    if (u.endsWith("/web/products/missing-id")) {
      return new Response(JSON.stringify({ message: "Not found" }), { status: 404 });
    }
    if (u.includes("/web/products?")) {
      return new Response(JSON.stringify({ total: 1, dataList: [sampleProduct] }), { status: 200 });
    }
    if (u.includes("/web/combos?")) {
      return new Response(JSON.stringify({ total: 0, dataList: [] }), { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };

  try {
    const productRes = await worker.fetch(
      new Request("https://neverbe.lk/collections/products/nik-67cc9", { headers: { Accept: "text/html" } }),
      mockEnv,
      ctx,
    );
    assert.equal(productRes.status, 200);
    const productHtml = await productRes.text();
    assert.match(productHtml, /Nike Air Force 1 '07 Price in Sri Lanka — LKR 6,290/);
    assert.match(productHtml, /https:\/\/storage\.neverbe\.lk\/af1\.jpg/);

    const missingProductRes = await worker.fetch(
      new Request("https://neverbe.lk/collections/products/missing-id", { headers: { Accept: "text/html" } }),
      mockEnv,
      ctx,
    );
    assert.equal(missingProductRes.status, 404);
    assert.equal(missingProductRes.headers.get("x-robots-tag"), "noindex, nofollow");

    const sitemapRes = await worker.fetch(
      new Request("https://neverbe.lk/sitemap.xml"),
      mockEnv,
      ctx,
    );
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get("content-type"), /application\/xml/);
    const sitemapBody = await sitemapRes.text();
    assert.ok(sitemapBody.includes("https://neverbe.lk/collections/products/nik-67cc9"));
    assert.ok(sitemapBody.includes("https://neverbe.lk/collections/sneakers"));

    // 4. Edge API caching proxy only serves cacheable public GET routes
    const { isCacheableEdgeApiPath } = loadTs("src/worker.ts");
    assert.equal(isCacheableEdgeApiPath("/api/v1/web/products"), true);
    assert.equal(isCacheableEdgeApiPath("/api/v1/web/brands/dropdown"), true);
    assert.equal(isCacheableEdgeApiPath("/api/v1/web/inventory/batch"), false);
    assert.equal(isCacheableEdgeApiPath("/api/v1/web/orders"), false);

    const apiMiss = await worker.fetch(
      new Request("https://neverbe.lk/api/v1/web/products?page=2&size=12"),
      mockEnv,
      ctx,
    );
    assert.equal(apiMiss.status, 200);
    assert.equal(apiMiss.headers.get("x-edge-cache"), "MISS");
    const apiBody = await apiMiss.json();
    assert.equal(apiBody.total, 1);

    const apiMethodRejected = await worker.fetch(
      new Request("https://neverbe.lk/api/v1/web/products", { method: "POST" }),
      mockEnv,
      ctx,
    );
    assert.equal(apiMethodRejected.status, 405);

    // 5. Geo-restriction: allow Sri Lanka + overseas SL hubs + SEO/social crawlers; block other regions
    const allowedAeRes = await worker.fetch(
      new Request("https://neverbe.lk/collections/products", {
        headers: { Accept: "text/html", "CF-IPCountry": "AE" },
      }),
      mockEnv,
      ctx,
    );
    assert.equal(allowedAeRes.status, 200);

    const blockedPageRes = await worker.fetch(
      new Request("https://neverbe.lk/collections/products", {
        headers: { Accept: "text/html", "CF-IPCountry": "RU", "User-Agent": "Mozilla/5.0" },
      }),
      mockEnv,
      ctx,
    );
    assert.equal(blockedPageRes.status, 403);
    assert.equal(blockedPageRes.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.match(await blockedPageRes.text(), /not available in your region/i);

    const blockedApiRes = await worker.fetch(
      new Request("https://neverbe.lk/api/v1/web/products", {
        headers: { "CF-IPCountry": "BR", "User-Agent": "Mozilla/5.0" },
      }),
      mockEnv,
      ctx,
    );
    assert.equal(blockedApiRes.status, 403);
    const blockedApiJson = await blockedApiRes.json();
    assert.equal(blockedApiJson.code, "REGION_BLOCKED");

    const botFromBlockedCountryRes = await worker.fetch(
      new Request("https://neverbe.lk/collections/products/nik-67cc9", {
        headers: {
          Accept: "text/html",
          "CF-IPCountry": "IE",
          "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        },
      }),
      mockEnv,
      ctx,
    );
    assert.equal(botFromBlockedCountryRes.status, 200);

    const sitemapFromBlockedCountryRes = await worker.fetch(
      new Request("https://neverbe.lk/sitemap.xml", {
        headers: { "CF-IPCountry": "IN" },
      }),
      mockEnv,
      ctx,
    );
    assert.equal(sitemapFromBlockedCountryRes.status, 200);
  } finally {
    global.fetch = origFetch;
  }
});
