export type SeasonId =
  | "christmas"
  | "new-year"
  | "avurudu"
  | "vesak"
  | "diwali"
  | "black-friday";

export type SeasonalEffectType =
  | "snow"
  | "fireworks"
  | "petals"
  | "lanterns"
  | "sparks"
  | "streaks";

export interface SeasonConfig {
  id: SeasonId;
  name: string;
  badgeLabel: string;
  heroTag: string;
  fxLabel: string;
  effectType: SeasonalEffectType;
  ctaLabel: string;
  ctaHref: string;
  messages: {
    text: string;
    href: string;
    linkLabel: string;
  }[];
}

export const SEASON_IDS: readonly SeasonId[] = [
  "christmas",
  "new-year",
  "avurudu",
  "vesak",
  "diwali",
  "black-friday",
] as const;

export const SEASON_METADATA: Record<SeasonId, SeasonConfig> = {
  christmas: {
    id: "christmas",
    name: "Christmas & Festive Season",
    badgeLabel: "Festive Edit",
    heroTag: "DECEMBER FESTIVE EDIT · SRI LANKA",
    fxLabel: "Snowfall",
    effectType: "snow",
    ctaLabel: "Shop Festive Offers",
    ctaHref: "/collections/offers",
    messages: [
      {
        text: "Christmas Edit in Colombo — gift sneakers, slides & apparel across Sri Lanka.",
        href: "/collections/offers",
        linkLabel: "Explore Festive Offers",
      },
      {
        text: "Holiday rotation is in stock — pay Cash on Delivery or split in 3x with KOKO.",
        href: "/collections/new-arrivals",
        linkLabel: "Shop New Arrivals",
      },
    ],
  },
  "new-year": {
    id: "new-year",
    name: "New Year Celebration",
    badgeLabel: "New Year Drop",
    heroTag: "NEW YEAR CELEBRATION · SRI LANKA",
    fxLabel: "Fireworks",
    effectType: "fireworks",
    ctaLabel: "Shop New Arrivals",
    ctaHref: "/collections/new-arrivals",
    messages: [
      {
        text: "Step into the New Year — fresh footwear & essentials delivering island-wide.",
        href: "/collections/new-arrivals",
        linkLabel: "Shop New Arrivals",
      },
      {
        text: "Start fresh with curated footwear combos & bundles.",
        href: "/collections/combos",
        linkLabel: "Browse Combos",
      },
    ],
  },
  avurudu: {
    id: "avurudu",
    name: "Sinhala & Tamil New Year",
    badgeLabel: "Avurudu Edit",
    heroTag: "SUBA ALUTH AVURUDDAK · APRIL COLLECTION",
    fxLabel: "Erabadu Petals",
    effectType: "petals",
    ctaLabel: "Shop Avurudu Offers",
    ctaHref: "/collections/offers",
    messages: [
      {
        text: "Suba Aluth Avuruddak — fresh footwear & clothing for festive visits island-wide.",
        href: "/collections/new-arrivals",
        linkLabel: "Shop Avurudu Drops",
      },
      {
        text: "Celebration pairs & family combos ready from Delgoda Studio.",
        href: "/collections/combos",
        linkLabel: "Explore Bundles",
      },
    ],
  },
  vesak: {
    id: "vesak",
    name: "Vesak Festival",
    badgeLabel: "Vesak Glow",
    heroTag: "VESAK FESTIVAL · COLOMBO STUDIO",
    fxLabel: "Vesak Lanterns",
    effectType: "lanterns",
    ctaLabel: "Explore Collection",
    ctaHref: "/collections/products",
    messages: [
      {
        text: "Wishing you a peaceful Vesak across Sri Lanka.",
        href: "/collections/products",
        linkLabel: "Browse Footwear",
      },
      {
        text: "Slip-on slides, light knitwear & relaxed everyday silhouettes.",
        href: "/collections/slides-sandals",
        linkLabel: "Shop Slides & Sandals",
      },
    ],
  },
  diwali: {
    id: "diwali",
    name: "Deepavali Festival of Lights",
    badgeLabel: "Deepavali Glow",
    heroTag: "DEEPAVALI FESTIVAL OF LIGHTS · SRI LANKA",
    fxLabel: "Diya Sparks",
    effectType: "sparks",
    ctaLabel: "Shop Festive Pairs",
    ctaHref: "/collections/offers",
    messages: [
      {
        text: "Happy Deepavali — illuminate your festive rotation with curated silhouettes.",
        href: "/collections/offers",
        linkLabel: "View Festive Offers",
      },
      {
        text: "Island-wide express courier & Delgoda studio pickup open for celebrations.",
        href: "/collections/new-arrivals",
        linkLabel: "New Arrivals",
      },
    ],
  },
  "black-friday": {
    id: "black-friday",
    name: "Black Friday & Cyber Week",
    badgeLabel: "Black Friday Drop",
    heroTag: "BLACK FRIDAY WEEK · LIMITED OFFERS",
    fxLabel: "Kinetic Streaks",
    effectType: "streaks",
    ctaLabel: "Shop Black Friday Offers",
    ctaHref: "/collections/offers",
    messages: [
      {
        text: "Black Friday Week at neverbe. — check live markdowns & limited pair releases.",
        href: "/collections/offers",
        linkLabel: "Shop Offers",
      },
      {
        text: "Running shoes, sneakers & bundles while current sizes remain in stock.",
        href: "/collections/combos",
        linkLabel: "Shop Bundles",
      },
    ],
  },
};

type MonthDayRange = readonly [
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number,
];

const VESAK_WINDOWS: Record<number, readonly MonthDayRange[]> = {
  2026: [
    [5, 1, 5, 3],
    [5, 25, 6, 3],
  ],
  2027: [[5, 14, 5, 23]],
  2028: [[5, 18, 5, 27]],
  2029: [[5, 8, 5, 17]],
  2030: [[5, 12, 5, 21]],
};

const DEEPAVALI_WINDOWS: Record<number, MonthDayRange> = {
  2026: [11, 3, 11, 10],
  2027: [10, 23, 10, 30],
  2028: [10, 12, 10, 19],
  2029: [10, 15, 10, 22],
  2030: [10, 21, 10, 28],
};

/** Extract Colombo (`Asia/Colombo`, UTC+05:30) year, month (1-12), and day (1-31). */
export function getColomboDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = formatter.formatToParts(date);
  let year = date.getUTCFullYear();
  let month = date.getUTCMonth() + 1;
  let day = date.getUTCDate();
  for (const part of parts) {
    if (part.type === "year") year = Number(part.value);
    else if (part.type === "month") month = Number(part.value);
    else if (part.type === "day") day = Number(part.value);
  }
  return { year, month, day };
}

function inMonthDayRange(
  month: number,
  day: number,
  [startMonth, startDay, endMonth, endDay]: MonthDayRange,
): boolean {
  const current = month * 100 + day;
  const start = startMonth * 100 + startDay;
  const end = endMonth * 100 + endDay;
  return current >= start && current <= end;
}

/** Computes the Black Friday / Cyber Week window anchored to the 4th Thursday of November. */
function getBlackFridayRange(year: number): MonthDayRange {
  const novFirstDow = new Date(Date.UTC(year, 10, 1)).getUTCDay(); // 0=Sun..4=Thu
  const firstThursday = 1 + ((4 - novFirstDow + 7) % 7);
  const fourthThursday = firstThursday + 21;
  const startDay = Math.max(1, fourthThursday - 1); // Eve of Thanksgiving
  const endDay = Math.min(30, fourthThursday + 4); // Through Cyber Monday
  return [11, startDay, 11, endDay];
}

/** Determine active major retail/cultural season using Sri Lanka (`Asia/Colombo`) date. */
export const getSeason = (date: Date = new Date()): SeasonId | null => {
  const { year, month, day } = getColomboDateParts(date);

  // Christmas Festive Season (Dec 1 – Dec 26)
  if (inMonthDayRange(month, day, [12, 1, 12, 26])) {
    return "christmas";
  }

  // New Year Eve & New Year Week (Dec 27 – Jan 7)
  if (
    inMonthDayRange(month, day, [12, 27, 12, 31]) ||
    inMonthDayRange(month, day, [1, 1, 1, 7])
  ) {
    return "new-year";
  }

  // Sinhala & Tamil New Year / Avurudu (Apr 1 – Apr 20)
  if (inMonthDayRange(month, day, [4, 1, 4, 20])) {
    return "avurudu";
  }

  // Vesak Festival (Sri Lanka Poya holiday window)
  const vesakRanges = VESAK_WINDOWS[year] ?? [[5, 15, 5, 24] as const];
  if (vesakRanges.some((range) => inMonthDayRange(month, day, range))) {
    return "vesak";
  }

  // Black Friday / Cyber Week (late Nov — takes precedence if late Deepavali approaches)
  if (inMonthDayRange(month, day, getBlackFridayRange(year))) {
    return "black-friday";
  }

  // Deepavali (Oct/Nov festival window)
  const deepavaliRange = DEEPAVALI_WINDOWS[year] ?? ([10, 25, 11, 4] as const);
  if (inMonthDayRange(month, day, deepavaliRange)) {
    return "diwali";
  }

  return null;
};

const SEASON_ALIASES: Record<string, SeasonId> = {
  christmas: "christmas",
  xmas: "christmas",
  "new-year": "new-year",
  newyear: "new-year",
  avurudu: "avurudu",
  vesak: "vesak",
  diwali: "diwali",
  deepavali: "diwali",
  "black-friday": "black-friday",
  blackfriday: "black-friday",
};

/**
 * Resolves the effective season, supporting explicit `?season=` preview overrides
 * (`christmas`, `new-year`, `avurudu`, `vesak`, `diwali`, `black-friday`, or `none`).
 */
export function resolveActiveSeason(
  overrideParam?: string | null,
  date: Date = new Date(),
): SeasonId | null {
  if (overrideParam) {
    const normalized = overrideParam.trim().toLowerCase();
    if (normalized === "none" || normalized === "off") {
      return null;
    }
    if (SEASON_ALIASES[normalized]) {
      return SEASON_ALIASES[normalized];
    }
  }
  return getSeason(date);
}
