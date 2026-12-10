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
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

const DEFAULT_API_BASE_URL = "https://api.neverbe.lk/api/v1";
const SITEMAP_CACHE_TTL_SECONDS = 1800;
const GOOGLE_REVIEW_URL =
  "https://search.google.com/local/writereview?placeid=ChIJ2TyZoff_4joRgDt7is46uRk";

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

async function fetchEdgeJson(url: string): Promise<{ status: number; data: Record<string, unknown> | null }> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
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
): Promise<HeadSeoData | null> {
  if (pathname.startsWith("/collections/products/")) {
    const rawId = pathname.slice("/collections/products/".length);
    if (!rawId || rawId.includes("/")) return null;
    const itemId = decodeURIComponent(rawId);
    const { status, data } = await fetchEdgeJson(
      `${apiBaseUrl}/web/products/${encodeURIComponent(itemId)}`,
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
    const { xml } = await generateCatalogSitemapXml(apiBaseUrl);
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
      return handleSitemap(request, apiBaseUrl, ctx, previewHost);
    }

    const accept = request.headers.get("Accept") || "";
    const isDocumentMethod = request.method === "GET" || request.method === "HEAD";
    const looksLikeStaticFile =
      /\.[a-z0-9]{1,8}$/i.test(url.pathname) && !url.pathname.endsWith(".html");

    if (!isDocumentMethod || looksLikeStaticFile) {
      return env.ASSETS.fetch(request);
    }

    // Check dynamic item/combo pages or static/collection routes
    let seo = await resolveDynamicDetailSeo(url.pathname, apiBaseUrl);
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
