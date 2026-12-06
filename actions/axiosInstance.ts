import axios, { type InternalAxiosRequestConfig } from "axios";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.PROD
    ? "https://api.neverbe.lk/api/v1"
    : "http://localhost:8080/api/v1",
  headers: {},
});

interface RateLimitRequestConfig extends InternalAxiosRequestConfig {
  __rateLimitRetried?: boolean;
}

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
axiosInstance.interceptors.request.use((config) => {
  if ((config.method || "get").toLowerCase() === "get" && !config.timeout) {
    config.timeout = 10000;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    if (status === 429) {
      const config = error.config as RateLimitRequestConfig | undefined;
      const retryAfter = parseRetryAfterSeconds(error.response?.headers?.["retry-after"]);
      const isGet = (config?.method || "get").toLowerCase() === "get";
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
