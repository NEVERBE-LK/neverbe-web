import axios, { type InternalAxiosRequestConfig } from "axios";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.PROD
    ? "https://api.neverbe.lk/api/v1"
    : "http://localhost:8080/api/v1",
  headers: {},
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  __rateLimitRetried?: boolean;
  __networkRetried?: boolean;
}

const EDGE_CACHEABLE_WEB_PREFIXES = [
  "/web/products",
  "/web/brands",
  "/web/categories/",
  "/web/sizes/",
  "/web/combos",
  "/web/coupons",
  "/web/promotions",
  "/web/payment-methods",
  "/web/storefront-media",
  "/web/config/navigation",
  "/web/settings",
];

export const isPublicCacheableWebGet = (url?: string, method?: string): boolean => {
  if ((method || "get").toLowerCase() !== "get" || !url) return false;
  const clean = url.split("?")[0];
  return EDGE_CACHEABLE_WEB_PREFIXES.some((p) => clean === p || clean.startsWith(p));
};

const parseRetryAfterSeconds = (headerVal: unknown): number | null => {
  if (headerVal === undefined || headerVal === null) return null;
  const parsed = parseInt(String(headerVal), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const sleepWithAbort = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Request aborted"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("Request aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

// Bound catalog reads without cutting off order or payment submissions.
// Route public cacheable GETs through the same-origin Cloudflare Edge Worker in browser production.
axiosInstance.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  if (method === "get" && !config.timeout) {
    config.timeout = 12000;
  }
  if (
    typeof window !== "undefined" &&
    import.meta.env.PROD &&
    isPublicCacheableWebGet(config.url, method)
  ) {
    config.baseURL = "/api/v1";
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as RetryableRequestConfig | undefined;
    const isGet = (config?.method || "get").toLowerCase() === "get";
    const isCancelled = error?.code === "ERR_CANCELED" || (config?.signal as AbortSignal | undefined)?.aborted;

    if (!error?.response && config && isGet && !config.__networkRetried && !isCancelled) {
      config.__networkRetried = true;
      return axiosInstance(config);
    }

    const status = error?.response?.status;
    if (status === 403 && error?.response?.data?.code === "REGION_BLOCKED") {
      error.isRegionBlocked = true;
      error.message =
        error.response?.data?.message ||
        "Service is currently available only in Sri Lanka and supported overseas regions.";
    }
    if (status === 429) {
      const retryAfter = parseRetryAfterSeconds(error.response?.headers?.["retry-after"]);
      const waitSeconds = retryAfter ?? 1;

      if (
        config &&
        isGet &&
        !config.__rateLimitRetried &&
        waitSeconds <= 3 &&
        !(config.signal as AbortSignal | undefined)?.aborted
      ) {
        config.__rateLimitRetried = true;
        try {
          await sleepWithAbort(waitSeconds * 1000, config.signal as AbortSignal | undefined);
          return axiosInstance(config);
        } catch {
          return Promise.reject(error);
        }
      }

      const serverMessage =
        error.response?.data?.message ||
        "Too many requests. Please slow down and try again shortly.";
      const displayMessage =
        retryAfter !== null
          ? `${serverMessage} (Please wait ${retryAfter}s and try again.)`
          : serverMessage;

      error.isRateLimited = true;
      error.retryAfter = retryAfter;
      error.rateLimitMessage = displayMessage;
      error.message = displayMessage;
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
