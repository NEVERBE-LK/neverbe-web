import { useEffect, useMemo, useState } from "react";
import Link from "@/src/compat/Link";
import {
  ArrowUpRight,
  Flame,
  Pause,
  Play,
  Snowflake,
  Sparkles,
  Sun,
  Tag,
} from "lucide-react";
import { usePromotionsContext } from "@/components/PromotionsProvider";
import { isPromotionDateValid } from "@/utils/promotionUtils";
import { SEASON_METADATA, type SeasonId } from "@/utils/getSeason";

interface SeasonalBannerProps {
  season: SeasonId | null;
  fxEnabled: boolean;
  onToggleFx: () => void;
}

function SeasonIcon({ season }: { season: SeasonId }) {
  switch (season) {
    case "christmas":
      return <Snowflake size={12} aria-hidden="true" className="shrink-0" />;
    case "avurudu":
      return <Sun size={12} aria-hidden="true" className="shrink-0" />;
    case "vesak":
    case "diwali":
      return <Flame size={12} aria-hidden="true" className="shrink-0" />;
    case "black-friday":
      return <Tag size={12} aria-hidden="true" className="shrink-0" />;
    case "new-year":
    default:
      return <Sparkles size={12} aria-hidden="true" className="shrink-0" />;
  }
}

export default function SeasonalBanner({
  season,
  fxEnabled,
  onToggleFx,
}: SeasonalBannerProps) {
  const { promotions } = usePromotionsContext();
  const [tickerIndex, setTickerIndex] = useState(0);

  const livePromoMessages = useMemo(() => {
    return (promotions || [])
      .filter((promo) => isPromotionDateValid(promo.startDate, promo.endDate).valid)
      .slice(0, 3)
      .map((promo) => {
        const headline = (promo.bannerTitle || promo.name || "").replace(/\s+/g, " ").trim();
        const rawDetail = (promo.bannerDescription || promo.description || "")
          .replace(/\s+/g, " ")
          .trim();
        const shortDetail =
          rawDetail.length > 84 ? `${rawDetail.slice(0, 81).trimEnd()}…` : rawDetail;
        return {
          text:
            shortDetail && !shortDetail.toLowerCase().includes(headline.toLowerCase())
              ? `${headline} — ${shortDetail}`
              : headline || shortDetail,
          href: "/collections/offers",
          linkLabel: "Shop Offers",
        };
      });
  }, [promotions]);

  const tickerItems = useMemo(() => {
    if (!season) {
      if (livePromoMessages.length > 0) return livePromoMessages;
      return [
        {
          text: "Shoes, clothing & everyday essentials.",
          href: "/policies/shipping-return-policy",
          linkLabel: "Island-wide delivery · Sri Lanka",
        },
      ];
    }
    const seasonMessages = SEASON_METADATA[season].messages;
    return livePromoMessages.length > 0
      ? [...livePromoMessages, ...seasonMessages]
      : seasonMessages;
  }, [season, livePromoMessages]);

  useEffect(() => {
    if (tickerItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerItems.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [tickerItems.length]);

  const currentItem = tickerItems[tickerIndex % tickerItems.length];

  if (!season) {
    return (
      <div className="sport-announcement">
        <span>{currentItem.text}</span>
        <Link href={currentItem.href}>
          {currentItem.linkLabel} <ArrowUpRight size={12} />
        </Link>
      </div>
    );
  }

  const meta = SEASON_METADATA[season];

  return (
    <div className="sport-announcement sport-announcement-seasonal">
      <div className="sport-seasonal-garland" aria-hidden="true" />
      <div className="sport-seasonal-message">
        <span className="sport-seasonal-badge">
          <SeasonIcon season={season} />
          <span>{meta.badgeLabel}</span>
        </span>
        <span key={`${season}-${tickerIndex % tickerItems.length}`} className="sport-seasonal-copy">
          {currentItem.text}
        </span>
      </div>
      <div className="sport-seasonal-controls">
        <Link href={currentItem.href} className="sport-seasonal-link">
          {currentItem.linkLabel} <ArrowUpRight size={12} />
        </Link>
        <button
          type="button"
          onClick={onToggleFx}
          aria-pressed={fxEnabled}
          aria-label={fxEnabled ? `Pause ${meta.fxLabel} effects` : `Enable ${meta.fxLabel} effects`}
          className="sport-seasonal-toggle"
        >
          {fxEnabled ? (
            <Pause size={10} aria-hidden="true" />
          ) : (
            <Play size={10} aria-hidden="true" />
          )}
          <span>{fxEnabled ? `${meta.fxLabel} On` : "Effects Paused"}</span>
        </button>
      </div>
    </div>
  );
}
