/**
 * API base URL, same rules as TechCare:
 *  - `vite dev`: "" → relative URLs, the Vite proxy forwards /api to the BFF
 *  - build: VITE_API_BASE_URL (trailing "/" and "/api" stripped); empty = same origin (nginx proxies /api)
 */
const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

export const API_BASE_URL = import.meta.env.DEV ? "" : raw.replace(/\/+$/, "").replace(/\/api$/, "");

/**
 * The power switch (tweenly-infra): our server sleeps when nobody uses it, and this small service, which is
 * always on, can wake it. Without VITE_POWER_URL there is no power switch and nothing of this is shown.
 */
export const POWER_URL = ((import.meta.env.VITE_POWER_URL as string | undefined) ?? "").replace(/\/+$/, "");
