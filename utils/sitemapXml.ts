import { catalogSitemapEntries } from "@/utils/catalogSitemap";
import { SITE_URL } from "@/utils/seo";

export interface SitemapEntry {
  url: string;
  lastModified?: string | Date;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
}

export const STATIC_SITEMAP_ENTRIES: SitemapEntry[] = [
  { url: SITE_URL, changeFrequency: "daily", priority: 1.0 },
  { url: `${SITE_URL}/collections/products`, changeFrequency: "daily", priority: 0.9 },
  { url: `${SITE_URL}/collections/new-arrivals`, changeFrequency: "daily", priority: 0.9 },
  { url: `${SITE_URL}/collections/offers`, changeFrequency: "daily", priority: 0.8 },
  { url: `${SITE_URL}/collections/combos`, changeFrequency: "weekly", priority: 0.7 },
  { url: `${SITE_URL}/aboutUs`, changeFrequency: "monthly", priority: 0.5 },
  { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
  { url: `${SITE_URL}/policies/shipping-return-policy`, changeFrequency: "monthly", priority: 0.4 },
  { url: `${SITE_URL}/policies/privacy-policy`, changeFrequency: "monthly", priority: 0.3 },
  { url: `${SITE_URL}/policies/terms-conditions`, changeFrequency: "monthly", priority: 0.3 },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const deduped = new Map<string, SitemapEntry>();

  const toDate = (value?: string | Date): Date | undefined => {
    if (!value) return undefined;
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d;
  };

  for (const entry of entries) {
    if (!entry?.url) continue;
    const absoluteLoc = entry.url.startsWith("http")
      ? entry.url
      : `${SITE_URL}${entry.url.startsWith("/") ? "" : "/"}${entry.url}`;
    const parsedLastMod = toDate(entry.lastModified);
    const existing = deduped.get(absoluteLoc);
    if (!existing) {
      deduped.set(absoluteLoc, { ...entry, url: absoluteLoc, lastModified: parsedLastMod });
    } else {
      const existingDate = toDate(existing.lastModified);
      if (parsedLastMod && (!existingDate || parsedLastMod > existingDate)) {
        deduped.set(absoluteLoc, { ...existing, lastModified: parsedLastMod });
      }
    }
  }

  const urls = Array.from(deduped.values()).map((entry) => {
    const parts = [`    <loc>${escapeXml(entry.url)}</loc>`];
    const lastModDate = toDate(entry.lastModified);
    if (lastModDate) {
      parts.push(`    <lastmod>${lastModDate.toISOString()}</lastmod>`);
    }
    if (entry.changeFrequency) {
      parts.push(`    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`);
    }
    if (typeof entry.priority === "number" && Number.isFinite(entry.priority)) {
      parts.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
    }
    return `  <url>\n${parts.join("\n")}\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export interface PaginatedCatalogPayload {
  total?: number;
  dataList?: Record<string, unknown>[];
  combos?: Record<string, unknown>[];
  data?: Record<string, unknown>[];
}

export interface FetchJsonFn {
  (url: string): Promise<PaginatedCatalogPayload>;
}

async function fetchPaginatedCollection(
  endpoint: string,
  pageSize: number,
  fetchJson: FetchJsonFn,
  entityName: string,
): Promise<Record<string, unknown>[]> {
  const readPage = async (page: number) => {
    const data = await fetchJson(`${endpoint}?page=${page}&size=${pageSize}`);
    const list =
      data?.dataList ?? data?.combos ?? data?.data ?? (data?.total === 0 ? [] : undefined);
    const total = Number(data?.total);
    if (!Array.isArray(list) || !Number.isSafeInteger(total) || total < 0) {
      throw new Error(`Invalid ${entityName} response while generating sitemap`);
    }
    return { total, list };
  };

  const first = await readPage(1);
  const items = [...first.list];
  const pages = Math.ceil(first.total / pageSize);

  for (let page = 2; page <= pages; page += 4) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(4, pages - page + 1) }, (_, idx) =>
        readPage(page + idx),
      ),
    );
    batch.forEach((res) => items.push(...res.list));
  }

  if (items.length < first.total) {
    throw new Error(`Incomplete ${entityName} while generating sitemap`);
  }

  return items;
}

export async function generateCatalogSitemapXml(
  apiBaseUrl: string,
  fetchJson?: FetchJsonFn,
): Promise<{ xml: string; count: number }> {
  const cleanBase = apiBaseUrl.replace(/\/+$/, "");
  const getJson: FetchJsonFn =
    fetchJson ||
    (async (url: string) => {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        throw new Error(`Sitemap upstream ${response.status} for ${url}`);
      }
      return response.json() as Promise<PaginatedCatalogPayload>;
    });

  const [products, combos] = await Promise.all([
    fetchPaginatedCollection(`${cleanBase}/web/products`, 200, getJson, "catalog"),
    fetchPaginatedCollection(`${cleanBase}/web/combos`, 100, getJson, "bundles"),
  ]);

  const catalogEntries = catalogSitemapEntries(products as never);
  const comboEntries: SitemapEntry[] = combos
    .filter((c) => Boolean(c?.id) && String(c.id).toLowerCase() !== "undefined")
    .map((c) => ({
      url: `${SITE_URL}/collections/combos/${encodeURIComponent(String(c.id))}`,
      priority: 0.7,
      ...(c.updatedAt && (typeof c.updatedAt === "string" || c.updatedAt instanceof Date)
        ? { lastModified: new Date(c.updatedAt) }
        : {}),
      changeFrequency: "weekly" as const,
    }));

  const combined = [...STATIC_SITEMAP_ENTRIES, ...catalogEntries, ...comboEntries];
  const xml = buildSitemapXml(combined);
  return {
    xml,
    count: (xml.match(/<url>/g) || []).length,
  };
}
