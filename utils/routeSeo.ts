import { BusinessInfo } from "@/config/BusinessInfo";
import type { Product } from "@/interfaces/Product";
import { catalogPageHref, catalogQuery, catalogSearchParams, type CatalogQuery } from "@/utils/catalogQuery";
import { CATEGORY_MAPPINGS, categoryLabelToSlug, getCategoryBySlug } from "@/utils/categorySlug";
import { collectionMetadata } from "@/utils/collectionSeo";
import { calculateFinalPrice } from "@/utils/pricing";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  plainDescription,
  productSearchDescription,
  productSearchName,
  productStructuredData,
  serializeJsonLd,
} from "@/utils/seo";

export const DEFAULT_OG_IMAGE = `${SITE_URL}/main-og.png`;
export const COLLECTIONS_OG_IMAGE = `${SITE_URL}/collections-og.png`;
export const OFFERS_OG_IMAGE = `${SITE_URL}/offers-og.png`;
export const EBILL_OG_IMAGE = `${SITE_URL}/ebill-og.png`;

export interface HeadSeoData {
  title: string;
  description: string;
  canonical?: string;
  noindex?: boolean;
  nofollow?: boolean;
  ogType?: "website" | "product";
  ogUrl?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  status?: number;
  redirectTo?: string;
  baseJsonLd?: Record<string, unknown>[];
  jsonLd?: Record<string, unknown>[];
}

/** Concise mobile-friendly (<60 chars) category titles aligned with Sri Lanka search queries. */
const CATEGORY_SERP_TITLES: Record<string, string> = {
  "running-shoes": "Running & Jogging Shoes Sri Lanka — LKR Prices | neverbe.",
  "sports-shoes": "Sports & Gym Shoes Sri Lanka — LKR Prices | neverbe.",
  sneakers: "Sneakers Sri Lanka — Retro, Street & LKR Prices | neverbe.",
  "slides-sandals": "Slides, Slippers & Sandals Sri Lanka — Prices | neverbe.",
  "casual-shoes": "Casual Shoes Sri Lanka — Men's & Women's Sizes | neverbe.",
  boots: "Boots Sri Lanka — Chelsea, Work & Ankle Boots | neverbe.",
  "formal-shoes": "Formal & Dress Shoes Sri Lanka — LKR Prices | neverbe.",
  "chunky-shoes": "Chunky Shoes & Sneakers Sri Lanka — LKR Prices | neverbe.",
  "outdoor-hiking-shoes": "Outdoor & Hiking Shoes Sri Lanka — Trail Pairs | neverbe.",
  "sports-apparel": "Sports Apparel & Gym Wear Sri Lanka — LKR | neverbe.",
  activewear: "Activewear & Gym Clothing Sri Lanka — LKR | neverbe.",
  "mens-clothing": "Men's Clothing Sri Lanka — Tees & Hoodies | neverbe.",
  accessories: "Socks, Shoe Cleaner, Caps & Bags Sri Lanka | neverbe.",
};

export function baseOrganizationAndStoreJsonLd(): Record<string, unknown>[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      legalName: BusinessInfo.legalName,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: "+94729249999",
          contactType: "customer service",
          areaServed: "LK",
          availableLanguage: ["English", "Sinhala"],
        },
        {
          "@type": "ContactPoint",
          telephone: "+94705208999",
          contactType: "sales",
          areaServed: "LK",
          availableLanguage: ["English", "Sinhala"],
        },
      ],
      sameAs: [
        "https://www.facebook.com/share/1GaP5gJB2p/",
        "https://www.instagram.com/neverbe.196",
        "https://www.tiktok.com/@neverbe196",
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "330/4/10, New Kandy Road",
        addressLocality: BusinessInfo.city,
        addressRegion: "Gampaha",
        addressCountry: "LK",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: ["neverbe.", "neverbe. Shoes & Clothing", "neverbe Sri Lanka"],
      url: SITE_URL,
    },
    {
      "@context": "https://schema.org",
      "@type": ["ShoeStore", "ClothingStore"],
      "@id": `${SITE_URL}/#store`,
      name: SITE_NAME,
      image: DEFAULT_OG_IMAGE,
      url: SITE_URL,
      telephone: "+94729249999",
      priceRange: "LKR",
      currenciesAccepted: "LKR",
      paymentAccepted: "Cash on Delivery, Credit Card, Debit Card, Bank Transfer, KOKO",
      hasMap: "https://maps.app.goo.gl/7eFH4HxJBnPQ96uQ9",
      areaServed: { "@type": "Country", name: "Sri Lanka" },
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        ...BusinessInfo.openingHours,
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "330/4/10, New Kandy Road",
        addressLocality: BusinessInfo.city,
        addressRegion: "Gampaha",
        addressCountry: "LK",
      },
    },
  ];
}

export function buildBreadcrumbSchema(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : absoluteUrl(item.path),
    })),
  };
}

export function productPageTitle(product: Product): string {
  const searchName = productSearchName(product);
  const finalPrice = calculateFinalPrice(product);
  const priceText =
    Number.isFinite(finalPrice) && finalPrice > 0
      ? `LKR ${Math.round(finalPrice).toLocaleString("en-US")}`
      : "";

  if (priceText) {
    const withPriceInSl = `${searchName} Price in Sri Lanka — ${priceText} | ${SITE_NAME}`;
    if (withPriceInSl.length <= 72) return withPriceInSl;

    const withSriLankaPrice = `${searchName} Sri Lanka — ${priceText} | ${SITE_NAME}`;
    if (withSriLankaPrice.length <= 72) return withSriLankaPrice;

    const compact = `${searchName} — ${priceText} | ${SITE_NAME}`;
    if (compact.length <= 72) return compact;
  }

  return `${searchName} Price in Sri Lanka | ${SITE_NAME}`;
}

export function productPageDescription(product: Product): string {
  const base = productSearchDescription(product);
  const finalPrice = calculateFinalPrice(product);
  const pricePart =
    Number.isFinite(finalPrice) && finalPrice > 0
      ? `LKR ${Math.round(finalPrice).toLocaleString("en-US")}. `
      : "";
  const suffix = "Cash on Delivery across Sri Lanka.";

  const candidate = `${pricePart}${base} ${suffix}`.replace(/\s+/g, " ").trim();
  if (candidate.length <= 160) return candidate;

  const baseWithCod = `${base} ${suffix}`.replace(/\s+/g, " ").trim();
  if (baseWithCod.length <= 160) return baseWithCod;

  return base;
}

export function productPrimaryImage(product: Product): string {
  const raw =
    product.thumbnail?.url ||
    product.variants?.find((v) => v.images?.length)?.images?.[0]?.url;
  return raw ? absoluteUrl(raw) : COLLECTIONS_OG_IMAGE;
}

export function resolveProductRouteSeo(product: Product): HeadSeoData {
  const canonical = `${SITE_URL}/collections/products/${encodeURIComponent(product.id)}`;
  const title = productPageTitle(product);
  const description = productPageDescription(product);
  const ogImage = productPrimaryImage(product);

  const rawCategory = product.category || "Footwear";
  const matchedMapping = getCategoryBySlug(categoryLabelToSlug(rawCategory));
  const categoryPath = matchedMapping
    ? `/collections/${matchedMapping.slug}`
    : "/collections/products";
  const categoryName = matchedMapping?.h1 || rawCategory;

  return {
    title,
    description,
    canonical,
    noindex: false,
    nofollow: false,
    ogType: "product",
    ogUrl: canonical,
    ogImage,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: ogImage,
    status: 200,
    baseJsonLd: baseOrganizationAndStoreJsonLd(),
    jsonLd: [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Shoes & Clothing", path: "/collections/products" },
        { name: categoryName, path: categoryPath },
        { name: product.name, path: `/collections/products/${encodeURIComponent(product.id)}` },
      ]),
      productStructuredData(product),
    ],
  };
}

export interface ComboLike {
  id: string;
  name: string;
  description?: string;
  comboPrice?: number;
  thumbnail?: { url?: string };
}

export function resolveComboRouteSeo(combo: ComboLike): HeadSeoData {
  const path = `/collections/combos/${encodeURIComponent(combo.id)}`;
  const canonical = absoluteUrl(path);
  const priceText =
    typeof combo.comboPrice === "number" && Number.isFinite(combo.comboPrice) && combo.comboPrice > 0
      ? ` — LKR ${Math.round(combo.comboPrice).toLocaleString("en-US")}`
      : "";
  const title = `${combo.name}${priceText} Bundle Sri Lanka | ${SITE_NAME}`;
  const rawDesc = plainDescription(combo.description || combo.name);
  const description = rawDesc
    ? `${rawDesc.slice(0, 118)}${rawDesc.length > 118 ? "..." : ""} Cash on Delivery across Sri Lanka.`
    : `Shop ${combo.name} bundle deal at ${SITE_NAME} Sri Lanka with Cash on Delivery island-wide.`;
  const ogImage = combo.thumbnail?.url ? absoluteUrl(combo.thumbnail.url) : OFFERS_OG_IMAGE;

  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: combo.name,
    url: canonical,
    description: rawDesc || combo.name,
    image: ogImage,
  };
  if (typeof combo.comboPrice === "number" && Number.isFinite(combo.comboPrice) && combo.comboPrice > 0) {
    productSchema.offers = {
      "@type": "Offer",
      price: combo.comboPrice.toFixed(2),
      priceCurrency: "LKR",
      availability: "https://schema.org/InStock",
      url: canonical,
      seller: { "@id": `${SITE_URL}/#organization` },
    };
  }

  return {
    title,
    description,
    canonical,
    noindex: false,
    nofollow: false,
    ogType: "product",
    ogUrl: canonical,
    ogImage,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: ogImage,
    status: 200,
    baseJsonLd: baseOrganizationAndStoreJsonLd(),
    jsonLd: [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Bundle Deals", path: "/collections/combos" },
        { name: combo.name, path },
      ]),
      productSchema,
    ],
  };
}

export function resolveCollectionHead(
  baseTitle: string,
  baseDescription: string,
  path: string,
  query: CatalogQuery,
  ogImage: string,
  options?: { empty?: boolean },
): HeadSeoData {
  const meta = collectionMetadata(
    {
      title: baseTitle,
      description: baseDescription,
      openGraph: { images: [ogImage] },
    },
    path,
    query,
    options,
  );
  const resolvedTitle =
    typeof meta.title === "string"
      ? meta.title
      : meta.title?.absolute || meta.title?.default || baseTitle;
  const resolvedDescription = meta.description || baseDescription;
  const robotsObj = typeof meta.robots === "object" && meta.robots !== null ? meta.robots : undefined;
  const ogUrlValue =
    meta.openGraph && typeof meta.openGraph.url === "string"
      ? meta.openGraph.url
      : meta.alternates?.canonical;

  return {
    title: resolvedTitle,
    description: resolvedDescription,
    canonical: meta.alternates?.canonical,
    noindex: robotsObj ? robotsObj.index === false : false,
    nofollow: robotsObj ? robotsObj.follow === false : false,
    ogType: "website",
    ogUrl: ogUrlValue,
    ogImage: absoluteUrl(ogImage),
    twitterTitle: resolvedTitle,
    twitterDescription: resolvedDescription,
    twitterImage: absoluteUrl(ogImage),
    status: 200,
  };
}

export function resolveRouteSeo(
  rawPathname: string,
  rawSearch = "",
  options?: { empty?: boolean },
): HeadSeoData {
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "");
  const searchParams = new URLSearchParams(rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch);
  const queryParams = catalogSearchParams(searchParams);

  if (pathname === "/") {
    const title = `${SITE_NAME} — Buy Running Shoes, Sneakers & Slides in Sri Lanka (LKR)`;
    const description =
      "Shop running shoes, gym & sports shoes, sneakers, slides & everyday clothing in Sri Lanka. Clear LKR prices, UK/EU size guides, KOKO & Cash on Delivery island-wide at neverbe.";
    return {
      title,
      description,
      canonical: SITE_URL,
      noindex: false,
      nofollow: false,
      ogType: "website",
      ogUrl: SITE_URL,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
    };
  }

  if (pathname === "/collections/products") {
    const query = catalogQuery(queryParams);
    const head = resolveCollectionHead(
      `Buy Shoes, Sneakers & Clothing Sri Lanka (LKR) | ${SITE_NAME}`,
      "Shop running shoes, sports & gym trainers, sneakers, slides, casual shoes & everyday apparel in Sri Lanka. Filter by size, brand & LKR price with Cash on Delivery.",
      pathname,
      query,
      COLLECTIONS_OG_IMAGE,
      options,
    );
    head.baseJsonLd = baseOrganizationAndStoreJsonLd();
    head.jsonLd = [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "All Shoes & Clothing", path: "/collections/products" },
      ]),
    ];
    return head;
  }

  if (pathname === "/collections/new-arrivals") {
    const query = catalogQuery(queryParams);
    const head = resolveCollectionHead(
      `New Arrivals — Latest Shoes & Sneakers Sri Lanka | ${SITE_NAME}`,
      `Shop just-landed running shoes, sneakers, slides and clothing at ${SITE_NAME} Sri Lanka. Compare UK/EU sizes and LKR prices with island-wide Cash on Delivery.`,
      pathname,
      query,
      COLLECTIONS_OG_IMAGE,
      options,
    );
    head.baseJsonLd = baseOrganizationAndStoreJsonLd();
    head.jsonLd = [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "New Arrivals", path: "/collections/new-arrivals" },
      ]),
    ];
    return head;
  }

  if (pathname === "/collections/offers") {
    const query = catalogQuery(queryParams);
    const head = resolveCollectionHead(
      `Shoe Deals, Markdowns & Coupons Sri Lanka (LKR) | ${SITE_NAME}`,
      `Save on sneakers, running shoes, slides and apparel at ${SITE_NAME} Sri Lanka. Browse markdown deals, coupons and bundle offers with Cash on Delivery.`,
      pathname,
      query,
      OFFERS_OG_IMAGE,
      options,
    );
    head.baseJsonLd = baseOrganizationAndStoreJsonLd();
    head.jsonLd = [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Offers & Deals", path: "/collections/offers" },
      ]),
    ];
    return head;
  }

  if (pathname === "/collections/combos") {
    const query = catalogQuery({ page: queryParams.page });
    const head = resolveCollectionHead(
      `Shoe & Clothing Bundle Deals Sri Lanka (LKR) | ${SITE_NAME}`,
      `Save with curated footwear and clothing combo packs at ${SITE_NAME} Sri Lanka. Pick sizes, compare bundle prices in LKR and order Cash on Delivery.`,
      pathname,
      query,
      OFFERS_OG_IMAGE,
      options,
    );
    head.baseJsonLd = baseOrganizationAndStoreJsonLd();
    head.jsonLd = [
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Bundle Deals", path: "/collections/combos" },
      ]),
    ];
    return head;
  }

  if (pathname.startsWith("/collections/") && !pathname.startsWith("/collections/products/") && !pathname.startsWith("/collections/combos/")) {
    const rawSlug = decodeURIComponent(pathname.slice("/collections/".length));
    if (!rawSlug.includes("/")) {
      const mapping = getCategoryBySlug(rawSlug);
      if (mapping) {
        const query = catalogQuery(queryParams, mapping.label);
        const categoryTitle = CATEGORY_SERP_TITLES[mapping.slug] || mapping.title;
        const head = resolveCollectionHead(
          categoryTitle,
          mapping.description,
          `/collections/${mapping.slug}`,
          query,
          COLLECTIONS_OG_IMAGE,
          options,
        );
        head.baseJsonLd = baseOrganizationAndStoreJsonLd();
        head.jsonLd = [
          buildBreadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Shoes & Clothing", path: "/collections/products" },
            { name: mapping.h1, path: `/collections/${mapping.slug}` },
          ]),
        ];
        return head;
      }

      const normalized = rawSlug.toLowerCase().trim();
      const redirectMatch = CATEGORY_MAPPINGS.find(
        (c) =>
          c.label.toLowerCase() === normalized ||
          c.slug.replace(/-/g, " ") === normalized ||
          c.slug === normalized.replace(/\s+/g, "-"),
      );
      if (redirectMatch) {
        const suffix = searchParams.toString();
        return {
          title: CATEGORY_SERP_TITLES[redirectMatch.slug] || redirectMatch.title,
          description: redirectMatch.description,
          redirectTo: `/collections/${redirectMatch.slug}${suffix ? `?${suffix}` : ""}`,
          status: 301,
        };
      }
    }
  }

  if (pathname === "/aboutUs") {
    const canonical = `${SITE_URL}/aboutUs`;
    const title = `About ${SITE_NAME} — Sri Lanka Shoe & Apparel Store | Delgoda`;
    const description =
      "Meet neverbe. — based in Delgoda, Gampaha, delivering running shoes, sneakers, slides and clothing across Sri Lanka with Cash on Delivery & 7-day size exchanges.";
    return {
      title,
      description,
      canonical,
      ogType: "website",
      ogUrl: canonical,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/aboutUs" },
        ]),
      ],
    };
  }

  if (pathname === "/contact") {
    const canonical = `${SITE_URL}/contact`;
    const title = `Contact ${SITE_NAME} — Delgoda Showroom & Order Support Sri Lanka`;
    const description =
      "Contact neverbe. in Delgoda, New Kandy Road for Sri Lanka shoe sizing advice, WhatsApp support (+94 72 924 9999), and island-wide order inquiries.";
    return {
      title,
      description,
      canonical,
      ogType: "website",
      ogUrl: canonical,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]),
      ],
    };
  }

  if (pathname === "/policies/shipping-return-policy") {
    const canonical = `${SITE_URL}/policies/shipping-return-policy`;
    const title = `Shipping & 7-Day Size Exchange Policy | ${SITE_NAME} Sri Lanka`;
    const description =
      "Island-wide Sri Lanka delivery within 2–6 business days, Cash on Delivery, KOKO instalments, and 7-day size exchanges for unworn regular-priced items at neverbe.";
    return {
      title,
      description,
      canonical,
      ogType: "website",
      ogUrl: canonical,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shipping & Return Policy", path: pathname },
        ]),
      ],
    };
  }

  if (pathname === "/policies/privacy-policy") {
    const canonical = `${SITE_URL}/policies/privacy-policy`;
    const title = `Privacy Policy | ${SITE_NAME} Sri Lanka`;
    const description = `Read how ${SITE_NAME} collects, encrypts, and protects customer order and delivery data on https://neverbe.lk.`;
    return {
      title,
      description,
      canonical,
      ogType: "website",
      ogUrl: canonical,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
    };
  }

  if (pathname === "/policies/terms-conditions") {
    const canonical = `${SITE_URL}/policies/terms-conditions`;
    const title = `Terms & Conditions | ${SITE_NAME} Sri Lanka`;
    const description = `Terms and conditions for shopping shoes, clothing and promotions online at ${SITE_NAME} Sri Lanka.`;
    return {
      title,
      description,
      canonical,
      ogType: "website",
      ogUrl: canonical,
      ogImage: DEFAULT_OG_IMAGE,
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: DEFAULT_OG_IMAGE,
      status: 200,
      baseJsonLd: baseOrganizationAndStoreJsonLd(),
    };
  }

  if (pathname === "/search") {
    const q = searchParams.get("q")?.trim();
    return {
      title: q ? `Search results for "${q}" | ${SITE_NAME}` : `Search Shoes & Clothing | ${SITE_NAME}`,
      description: `Search shoes, running trainers, sneakers, slides and clothing across ${SITE_NAME} Sri Lanka.`,
      noindex: true,
      nofollow: false,
      ogImage: COLLECTIONS_OG_IMAGE,
      status: 200,
    };
  }

  if (pathname === "/cart" || pathname === "/wishlist" || pathname.startsWith("/checkout") || pathname.startsWith("/ebill/") || pathname === "/maintenance") {
    return {
      title: pathname === "/wishlist" ? `Saved Favourites | ${SITE_NAME}` : pathname.startsWith("/ebill/") ? `Electronic Receipt | ${SITE_NAME}` : `Shopping & Checkout | ${SITE_NAME}`,
      description: `Your ${SITE_NAME} Sri Lanka shopping bag, wishlist and order summary.`,
      noindex: true,
      nofollow: true,
      ogImage: pathname.startsWith("/ebill/") ? EBILL_OG_IMAGE : DEFAULT_OG_IMAGE,
      status: 200,
    };
  }

  return {
    title: `Page Not Found | ${SITE_NAME}`,
    description: `The page you requested could not be found on ${SITE_NAME}. Browse running shoes, sneakers, slides and clothing in Sri Lanka.`,
    noindex: true,
    nofollow: true,
    ogImage: DEFAULT_OG_IMAGE,
    status: 404,
  };
}

export function injectHeadSeoIntoHtml(html: string, seo: HeadSeoData): string {
  const escapeAttr = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  const escapeText = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const robotsContent = seo.noindex
    ? seo.nofollow
      ? "noindex, nofollow"
      : "noindex, follow"
    : "index, follow";
  const ogType = seo.ogType || "website";
  const ogImage = seo.ogImage || DEFAULT_OG_IMAGE;
  const ogUrl = seo.ogUrl || seo.canonical || SITE_URL;

  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, "")
    .replace(/<link[^>]*rel=["']canonical["'][^>]*>\s*/gi, "")
    .replace(/<meta[^>]*name=["'](?:description|robots|twitter:title|twitter:description|twitter:image)["'][^>]*>\s*/gi, "")
    .replace(/<meta[^>]*property=["']og:(?:title|description|url|type|image)["'][^>]*>\s*/gi, "")
    .replace(/<script[^>]*data-edge-jsonld=["']true["'][^>]*>[\s\S]*?<\/script>\s*/gi, "");

  const tags: string[] = [
    `<title>${escapeText(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    ...(seo.canonical ? [`<link rel="canonical" href="${escapeAttr(seo.canonical)}" />`] : []),
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(ogUrl)}" />`,
    `<meta property="og:type" content="${escapeAttr(ogType)}" />`,
    `<meta property="og:image" content="${escapeAttr(ogImage)}" />`,
    `<meta name="twitter:title" content="${escapeAttr(seo.twitterTitle || seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(seo.twitterDescription || seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(seo.twitterImage || ogImage)}" />`,
  ];

  if (seo.baseJsonLd?.length) {
    for (const schema of seo.baseJsonLd) {
      tags.push(
        `<script type="application/ld+json" data-edge-jsonld="true">${serializeJsonLd(schema)}</script>`,
      );
    }
  }

  if (seo.jsonLd?.length) {
    for (const schema of seo.jsonLd) {
      tags.push(
        `<script type="application/ld+json" data-edge-route-jsonld="true">${serializeJsonLd(schema)}</script>`,
      );
    }
  }

  const headCloseIdx = cleaned.search(/<\/head>/i);
  if (headCloseIdx === -1) return cleaned;
  return `${cleaned.slice(0, headCloseIdx)}    ${tags.join("\n    ")}\n  ${cleaned.slice(headCloseIdx)}`;
}

export { catalogPageHref };
