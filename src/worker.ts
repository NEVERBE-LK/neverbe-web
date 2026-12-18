import {
  injectHeadSeoIntoHtml,
  resolveComboRouteSeo,
  resolveProductRouteSeo,
  resolveRouteSeo,
  type HeadSeoData,
} from "@/utils/routeSeo";
import { SITE_NAME, SITE_URL } from "@/utils/seo";
import { generateCatalogSitemapXml } from "@/utils/sitemapXml";

interface AssetFetcher {
  fetch(input: Request | string): Promise<Response>;
}

interface WorkerEnv {
  ASSETS: AssetFetcher;
  API_BASE_URL?: string;
  GEO_RESTRICT_ENABLED?: string;
  GEO_ALLOWED_COUNTRIES?: string;
  EDGE_GEO_BYPASS_TOKEN?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

const DEFAULT_API_BASE_URL = "https://api.neverbe.lk/api/v1";
const SITEMAP_CACHE_TTL_SECONDS = 1800;
const GOOGLE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJ2TyZoff_4joRgDt7is46uRk";

export const DEFAULT_GEO_ALLOWED_COUNTRIES = [
  "LK", // Sri Lanka
  "AE", // United Arab Emirates
  "SA", // Saudi Arabia
  "QA", // Qatar
  "KW", // Kuwait
  "OM", // Oman
  "BH", // Bahrain
  "JO", // Jordan
  "IL", // Israel
  "KR", // South Korea
  "JP", // Japan
  "SG", // Singapore
  "MY", // Malaysia
  "MV", // Maldives
  "GB", // United Kingdom
  "IT", // Italy
  "DE", // Germany
  "FR", // France
  "RO", // Romania
  "CY", // Cyprus
  "CH", // Switzerland
  "AU", // Australia
  "NZ", // New Zealand
  "CA", // Canada
  "US", // United States
];

const CRAWLER_UA_TOKENS = [
  "googlebot",
  "google-inspectiontool",
  "googleother",
  "storebot-google",
  "adsbot-google",
  "mediapartners-google",
  "apis-google",
  "bingbot",
  "bingpreview",
  "msnbot",
  "slurp",
  "duckduckbot",
  "baiduspider",
  "yandexbot",
  "applebot",
  "facebookexternalhit",
  "facebot",
  "whatsapp",
  "twitterbot",
  "linkedinbot",
  "pinterest",
  "telegrambot",
  "slackbot",
  "discordbot",
  "ahrefsbot",
  "semrushbot",
  "gptbot",
  "claudebot",
  "oai-searchbot",
  "perplexitybot",
  "bytespider",
];

export function isSearchOrSocialCrawler(ua: string): boolean {
  const lower = ua.trim().toLowerCase();
  if (!lower) return false;
  return CRAWLER_UA_TOKENS.some((token) => lower.includes(token));
}

function resolveAllowedCountries(raw?: string): Set<string> {
  if (raw && raw.trim()) {
    const parsed = raw
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length === 2);
    if (parsed.length > 0) return new Set(parsed);
  }
  return new Set(DEFAULT_GEO_ALLOWED_COUNTRIES);
}

export function isGeoAllowedRequest(
  request: Request,
  url: URL,
  env: Partial<WorkerEnv> = {},
): { allowed: boolean; country: string } {
  if (env.GEO_RESTRICT_ENABLED === "false") {
    return { allowed: true, country: "" };
  }
  if (url.pathname === "/robots.txt" || url.pathname === "/sitemap.xml") {
    return { allowed: true, country: "" };
  }
  const looksLikeStaticAsset =
    /\.[a-z0-9]{1,8}$/i.test(url.pathname) && !url.pathname.endsWith(".html");
  if (looksLikeStaticAsset) {
    return { allowed: true, country: "" };
  }

  const cf = (request as Request & { cf?: { country?: string; verifiedBotCategory?: string } }).cf;
  if (cf?.verifiedBotCategory) {
    return { allowed: true, country: (cf.country || "").toUpperCase() };
  }
  if (isSearchOrSocialCrawler(request.headers.get("User-Agent") || "")) {
    return { allowed: true, country: (cf?.country || request.headers.get("CF-IPCountry") || "").toUpperCase() };
  }

  const country = (cf?.country || request.headers.get("CF-IPCountry") || "").trim().toUpperCase();
  if (!country) {
    return { allowed: true, country: "" };
  }
  const allowedCountries = resolveAllowedCountries(env.GEO_ALLOWED_COUNTRIES);
  return { allowed: allowedCountries.has(country), country };
}

function renderRegionBlockedHtml(country: string): string {
  const safeCountry = country.replace(/[^A-Z0-9]/g, "");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Service Unavailable in Your Region | ${SITE_NAME}</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a0a0a;color:#f5f5f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px}
    main{max-width:480px;width:100%;border:1px solid #262626;border-radius:16px;padding:32px;background:#141414;text-align:center}
    h1{margin:0 0 12px;font-size:22px;letter-spacing:-0.02em}
    p{margin:0 0 14px;color:#a3a3a3;line-height:1.55;font-size:15px}
    small{color:#737373;font-size:12px}
  </style>
</head>
<body>
  <main>
    <h1>${SITE_NAME} is not available in your region</h1>
    <p>This storefront currently serves Sri Lanka and supported overseas Sri Lankan communities.</p>
    ${safeCountry ? `<small>Detected region: ${safeCountry}</small>` : ""}
  </main>
</body>
</html>`;
}

function buildEdgeFetchHeaders(bypassToken?: string): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/json" };
  if (bypassToken && bypassToken.trim()) {
    h["X-Edge-Geo-Bypass"] = bypassToken.trim();
  }
  return h;
}

const EDGE_API_PREFIX = "/api/v1/web/";

const EDGE_REF_PREFIXES = [
  "/api/v1/web/brands",
  "/api/v1/web/categories/",
  "/api/v1/web/sizes/",
  "/api/v1/web/storefront-media",
  "/api/v1/web/config/navigation",
  "/api/v1/web/settings",
];

const EDGE_CATALOG_PREFIXES = [
  "/api/v1/web/products",
  "/api/v1/web/combos",
  "/api/v1/web/coupons",
  "/api/v1/web/promotions",
  "/api/v1/web/payment-methods",
];

export function isCacheableEdgeApiPath(pathname: string): boolean {
  if (!pathname.startsWith(EDGE_API_PREFIX)) return false;
  return (
    EDGE_REF_PREFIXES.some((p) => pathname === p || pathname.startsWith(p)) ||
    EDGE_CATALOG_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))
  );
}

function edgeApiCachePolicy(pathname: string): { freshSec: number; swrSec: number } {
  if (EDGE_REF_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return { freshSec: 120, swrSec: 600 };
  }
  return { freshSec: 45, swrSec: 300 };
}

async function fetchAndStoreEdgeApi(
  upstreamUrl: string,
  cacheKey: Request,
  edgeCache: Cache | undefined,
  policy: { freshSec: number; swrSec: number },
  bypassToken?: string,
): Promise<Response | null> {
  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: buildEdgeFetchHeaders(bypassToken),
      signal: AbortSignal.timeout(10000),
    });
    if (!upstreamRes.ok) {
      return upstreamRes;
    }
    const body = await upstreamRes.arrayBuffer();
    const headers = new Headers();
    headers.set(
      "Content-Type",
      upstreamRes.headers.get("Content-Type") || "application/json; charset=utf-8",
    );
    headers.set(
      "Cache-Control",
      `public, max-age=30, s-maxage=${policy.freshSec + policy.swrSec}, stale-while-revalidate=${policy.swrSec}`,
    );
    headers.set("X-Edge-Cached-At", String(Date.now()));
    const responseToCache = new Response(body, { status: 200, headers });
    if (edgeCache) {
      await edgeCache.put(cacheKey, responseToCache.clone());
    }
    return responseToCache;
  } catch {
    return null;
  }
}

async function handleEdgeApiCache(
  request: Request,
  url: URL,
  apiBaseUrl: string,
  ctx: WorkerExecutionContext,
  bypassToken?: string,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(JSON.stringify({ success: false, message: "Method Not Allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const cachesApi = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  const edgeCache = cachesApi?.default;
  const cacheKey = new Request(url.toString(), { method: "GET" });
  const policy = edgeApiCachePolicy(url.pathname);
  const subPath = url.pathname.slice("/api/v1".length);
  const upstreamUrl = `${apiBaseUrl}${subPath}${url.search}`;

  let staleCandidate: Response | null = null;
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const cachedAtMs = Number(cached.headers.get("X-Edge-Cached-At") || "0");
      const ageSec = cachedAtMs > 0 ? (Date.now() - cachedAtMs) / 1000 : 0;
      if (ageSec <= policy.freshSec) {
        const headers = new Headers(cached.headers);
        headers.set("X-Edge-Cache", "HIT");
        return new Response(request.method === "HEAD" ? null : cached.body, {
          status: cached.status,
          headers,
        });
      }
      if (ageSec <= policy.freshSec + policy.swrSec) {
        ctx.waitUntil(fetchAndStoreEdgeApi(upstreamUrl, cacheKey, edgeCache, policy, bypassToken));
        const headers = new Headers(cached.headers);
        headers.set("X-Edge-Cache", "STALE");
        return new Response(request.method === "HEAD" ? null : cached.body, {
          status: cached.status,
          headers,
        });
      }
      staleCandidate = cached;
    }
  }

  const fresh = await fetchAndStoreEdgeApi(upstreamUrl, cacheKey, edgeCache, policy, bypassToken);
  if (fresh && fresh.ok) {
    const headers = new Headers(fresh.headers);
    headers.set("X-Edge-Cache", "MISS");
    return new Response(request.method === "HEAD" ? null : fresh.body, {
      status: fresh.status,
      headers,
    });
  }
  if (staleCandidate) {
    const headers = new Headers(staleCandidate.headers);
    headers.set("X-Edge-Cache", "STALE-FALLBACK");
    return new Response(request.method === "HEAD" ? null : staleCandidate.body, {
      status: staleCandidate.status,
      headers,
    });
  }
  if (fresh) {
    return new Response(request.method === "HEAD" ? null : fresh.body, {
      status: fresh.status,
      headers: {
        "Content-Type": fresh.headers.get("Content-Type") || "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Edge-Cache": "BYPASS",
      },
    });
  }
  return new Response(JSON.stringify({ success: false, message: "Upstream unavailable" }), {
    status: 502,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  );
}

function isProductionCanonicalHost(hostname: string): boolean {
  return hostname === "neverbe.lk";
}

function withSecurityAndRobotsHeaders(
  headers: Headers,
  previewHost: boolean,
  seo?: HeadSeoData,
): Headers {
  if (previewHost || seo?.noindex) {
    headers.set(
      "X-Robots-Tag",
      previewHost || seo?.nofollow ? "noindex, nofollow" : "noindex, follow",
    );
  }
  return headers;
}

async function fetchEdgeJson(
  url: string,
  bypassToken?: string,
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  try {
    const response = await fetch(url, {
      headers: buildEdgeFetchHeaders(bypassToken),
      signal: AbortSignal.timeout(3500),
      // @ts-expect-error Cloudflare Workers fetch cache options
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (response.status === 404) {
      return { status: 404, data: null };
    }
    if (!response.ok) {
      return { status: response.status, data: null };
    }
    const payload = (await response.json()) as { data?: Record<string, unknown> } & Record<string, unknown>;
    return { status: 200, data: payload?.data ?? payload };
  } catch {
    return { status: 502, data: null };
  }
}

async function resolveDynamicDetailSeo(
  pathname: string,
  apiBaseUrl: string,
  bypassToken?: string,
): Promise<HeadSeoData | null> {
  if (pathname.startsWith("/collections/products/")) {
    const rawId = pathname.slice("/collections/products/".length);
    if (!rawId || rawId.includes("/")) return null;
    const itemId = decodeURIComponent(rawId);
    const { status, data } = await fetchEdgeJson(
      `${apiBaseUrl}/web/products/${encodeURIComponent(itemId)}`,
      bypassToken,
    );
    if (status === 404) {
      return {
        title: `Product Not Found | ${SITE_NAME}`,
        description: `The requested shoe or apparel item is currently unavailable on ${SITE_NAME} Sri Lanka.`,
        noindex: true,
        nofollow: true,
        status: 404,
      };
    }
    if (data && typeof data.id === "string") {
      return resolveProductRouteSeo(data as never);
    }
    const fallbackCanonical = `${SITE_URL}/collections/products/${encodeURIComponent(itemId)}`;
    return {
      title: `Shop Shoes & Clothing Price in Sri Lanka | ${SITE_NAME}`,
      description: `Compare product details, sizes and LKR prices at ${SITE_NAME} Sri Lanka with island-wide Cash on Delivery.`,
      canonical: fallbackCanonical,
      ogType: "product",
      ogUrl: fallbackCanonical,
      status: 200,
    };
  }

  if (pathname.startsWith("/collections/combos/")) {
    const rawId = pathname.slice("/collections/combos/".length);
    if (!rawId || rawId.includes("/")) return null;
    const comboId = decodeURIComponent(rawId);
    const { status, data } = await fetchEdgeJson(
      `${apiBaseUrl}/web/combos/${encodeURIComponent(comboId)}`,
      bypassToken,
    );
    if (status === 404) {
      return {
        title: `Bundle Deal Not Found | ${SITE_NAME}`,
        description: `The requested bundle offer is currently unavailable on ${SITE_NAME} Sri Lanka.`,
        noindex: true,
        nofollow: true,
        status: 404,
      };
    }
    if (data && typeof data.id === "string") {
      return resolveComboRouteSeo(data as never);
    }
    const fallbackCanonical = `${SITE_URL}/collections/combos/${encodeURIComponent(comboId)}`;
    return {
      title: `Bundle Deal Sri Lanka (LKR) | ${SITE_NAME}`,
      description: `Compare curated shoe and apparel bundle offers at ${SITE_NAME} Sri Lanka with Cash on Delivery.`,
      canonical: fallbackCanonical,
      ogType: "product",
      ogUrl: fallbackCanonical,
      status: 200,
    };
  }

  return null;
}

async function handleSitemap(
  request: Request,
  apiBaseUrl: string,
  ctx: WorkerExecutionContext,
  previewHost: boolean,
  bypassToken?: string,
): Promise<Response> {
  const cachesApi = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  const edgeCache = cachesApi?.default;
  const cacheKey = new Request(`${SITE_URL}/sitemap.xml`, { method: "GET" });

  if (edgeCache && request.method === "GET") {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const headers = withSecurityAndRobotsHeaders(new Headers(cached.headers), previewHost);
      return new Response(cached.body, { status: 200, headers });
    }
  }

  try {
    const fetchJson = async (targetUrl: string) => {
      const response = await fetch(targetUrl, {
        headers: buildEdgeFetchHeaders(bypassToken),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        throw new Error(`Sitemap upstream ${response.status} for ${targetUrl}`);
      }
      return response.json();
    };
    const { xml } = await generateCatalogSitemapXml(apiBaseUrl, fetchJson);
    const headers = withSecurityAndRobotsHeaders(
      new Headers({
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": `public, max-age=${SITEMAP_CACHE_TTL_SECONDS}, s-maxage=3600`,
      }),
      previewHost,
    );
    const response = new Response(request.method === "HEAD" ? null : xml, {
      status: 200,
      headers,
    });
    if (edgeCache && request.method === "GET") {
      ctx.waitUntil(edgeCache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    console.error("[worker] Failed to generate sitemap.xml:", err);
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "300",
      },
    });
  }
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();

    if (hostname === "www.neverbe.lk") {
      const target = new URL(url.pathname + url.search, SITE_URL);
      return Response.redirect(target.toString(), 301);
    }

    if (url.pathname === "/review" || url.pathname === "/review/") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return Response.redirect(GOOGLE_REVIEW_URL, 302);
    }

    const previewHost = !isProductionCanonicalHost(hostname) && !isLocalHostname(hostname);
    const apiBaseUrl = (env.API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, "");

    const geoCheck = isGeoAllowedRequest(request, url, env);
    if (!geoCheck.allowed) {
      if (url.pathname.startsWith("/api/")) {
        return new Response(
          JSON.stringify({
            success: false,
            code: "REGION_BLOCKED",
            message: "Service is currently available only in Sri Lanka and supported overseas regions.",
            country: geoCheck.country,
          }),
          {
            status: 403,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          },
        );
      }
      return new Response(
        request.method === "HEAD" ? null : renderRegionBlockedHtml(geoCheck.country),
        {
          status: 403,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow",
            "Cache-Control": "no-store",
          },
        },
      );
    }

    if (url.pathname === "/robots.txt") {
      if (previewHost) {
        return new Response("User-agent: *\nDisallow: /\n", {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow",
            "Cache-Control": "no-store",
          },
        });
      }
      return env.ASSETS.fetch(request);
    }

    if (url.pathname === "/sitemap.xml") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleSitemap(request, apiBaseUrl, ctx, previewHost, env.EDGE_GEO_BYPASS_TOKEN);
    }

    if (isCacheableEdgeApiPath(url.pathname)) {
      return handleEdgeApiCache(request, url, apiBaseUrl, ctx, env.EDGE_GEO_BYPASS_TOKEN);
    }

    const accept = request.headers.get("Accept") || "";
    const isDocumentMethod = request.method === "GET" || request.method === "HEAD";
    const looksLikeStaticFile =
      /\.[a-z0-9]{1,8}$/i.test(url.pathname) && !url.pathname.endsWith(".html");

    if (!isDocumentMethod || looksLikeStaticFile) {
      return env.ASSETS.fetch(request);
    }

    // Check dynamic item/combo pages or static/collection routes
    let seo = await resolveDynamicDetailSeo(url.pathname, apiBaseUrl, env.EDGE_GEO_BYPASS_TOKEN);
    if (!seo) {
      seo = resolveRouteSeo(url.pathname, url.search);
    }

    if (seo.redirectTo && (seo.status === 301 || seo.status === 302 || seo.status === 308)) {
      const target = new URL(seo.redirectTo, isProductionCanonicalHost(hostname) ? SITE_URL : url.origin);
      return Response.redirect(target.toString(), seo.status);
    }

    if (previewHost) {
      seo = { ...seo, noindex: true, nofollow: true };
    }

    // Only inject head HTML for document requests; otherwise fall back to ASSETS cleanly
    if (!accept.includes("text/html") && !accept.includes("*/*") && accept !== "") {
      return env.ASSETS.fetch(request);
    }

    const assetResponse = await env.ASSETS.fetch(
      new Request(new URL("/index.html", url.origin), { method: "GET" }),
    );
    if (!assetResponse.ok) {
      return assetResponse;
    }

    const html = await assetResponse.text();
    const enrichedHtml = injectHeadSeoIntoHtml(html, seo);
    const headers = withSecurityAndRobotsHeaders(
      new Headers(assetResponse.headers),
      previewHost,
      seo,
    );
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    headers.delete("Content-Length");

    return new Response(request.method === "HEAD" ? null : enrichedHtml, {
      status: seo.status ?? 200,
      headers,
    });
  },
};
