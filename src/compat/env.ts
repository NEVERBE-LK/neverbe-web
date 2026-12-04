export function getEnvVar(key: string, fallback = ""): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  if (metaEnv && typeof metaEnv[key] === "string" && metaEnv[key] !== "") {
    return metaEnv[key] as string;
  }
  if (typeof process !== "undefined" && process.env && typeof process.env[key] === "string" && process.env[key] !== "") {
    return process.env[key] as string;
  }
  return fallback;
}

export function isProdEnv(): boolean {
  const metaEnv = (import.meta as unknown as { env?: { PROD?: boolean } }).env;
  if (metaEnv && typeof metaEnv.PROD === "boolean") {
    return metaEnv.PROD;
  }
  return typeof process !== "undefined" && process.env?.NODE_ENV === "production";
}
