import { useEffect, useRef } from "react";
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from "web-vitals";
import { getFirebaseAnalytics } from "@/firebase/firebaseClient";
import { isProdEnv } from "@/src/compat/env";

type Report = { metric: Metric; route: string };

async function report({ metric, route }: Report) {
  try {
    const analytics = await getFirebaseAnalytics();
    if (!analytics) return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics, "web_vital", {
      metric_name: metric.name,
      metric_value: metric.value,
      metric_delta: metric.delta,
      metric_rating: metric.rating,
      metric_id: metric.id,
      page_type: route,
      non_interaction: true,
    });
  } catch {
    // Analytics failures must not affect the storefront.
  }
}

export const WebVitals = () => {
  const pending = useRef(new Map<string, Report>());
  const ready = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      ready.current = true;
      for (const value of pending.current.values()) void report(value);
      pending.current.clear();
    }, 2500);

    if (isProdEnv()) {
      const handleMetric = (metric: Metric) => {
        const route = window.location.pathname
          .replace(/(\/collections\/(?:products|combos))\/[^/]+/, "$1/[id]")
          .replace(/(\/(?:ebill|checkout\/(?:success|fail)))\/[^/]+/, "$1/[id]");
        const entry = { metric, route };
        if (ready.current) void report(entry);
        else pending.current.set(metric.id, entry);
      };

      onCLS(handleMetric);
      onINP(handleMetric);
      onLCP(handleMetric);
      onFCP(handleMetric);
      onTTFB(handleMetric);
    }

    return () => window.clearTimeout(timer);
  }, []);

  return null;
};
