import { useEffect, useState } from "react";
import type { PlanLimits, PlanName } from "../interface/Usage";
import { API_BASE_URL, POWER_URL } from "./env.config";

/** GET /api/site: what the admin set on /admin, as far as visitors may know it. */
export interface Site {
  plans: Record<PlanName, PlanLimits & { on: boolean }>;
  api: { on: boolean; dailySeconds: number };
  signupsOn: boolean;
  /** Can somebody buy Pro right now? */
  billingOn: boolean;
  proPriceLabel: string;
  /** The admin's own words, only while something is switched off. */
  message: string | null;
  removesOldFiles: boolean;
}

/** When our server is awake. */
export interface ServerRules {
  mode: "auto" | "on" | "off";
  hoursPerDay: number;
}

const read = async <T,>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
};

/** The power switch is always on, and remembers the site's settings for when the server sleeps. */
export const readPowerSite = () => (POWER_URL ? read<ServerRules & { site: Site | null }>(`${POWER_URL}/site`) : Promise.resolve(null));

/**
 * Wakes the server while somebody still reads the landing page. Nobody waits for it, and nothing shows when it fails:
 * the app wakes it again. The power switch ignores it when the server is awake, off, or out of hours for today.
 */
export const wakeQuietly = () => {
  if (POWER_URL && document.visibilityState === "visible") void fetch(`${POWER_URL}/wake`, { method: "POST", keepalive: true }).catch(() => undefined);
};

/**
 * The settings for the public pages. Both stay null until they are known, and when nothing answers: then a page must
 * not promise a number. The site itself knows them best, the power switch fills in while the server sleeps.
 */
export const useSite = () => {
  const [site, setSite] = useState<Site | null>(null);
  const [rules, setRules] = useState<ServerRules | null>(null);

  useEffect(() => {
    let gone = false;
    let fresh = false;
    void read<Site>(`${API_BASE_URL}/api/site`).then((answer) => {
      if (gone || !answer?.plans) return;
      fresh = true;
      setSite(answer);
    });
    void readPowerSite().then((answer) => {
      if (gone || !answer?.mode) return;
      setRules({ mode: answer.mode, hoursPerDay: answer.hoursPerDay });
      if (!fresh && answer.site) setSite(answer.site);
    });
    return () => {
      gone = true;
    };
  }, []);

  return { site, rules };
};

/** 1 -> "1 hour", 2.5 -> "2.5 hours" */
export const formatHours = (hours: number) => `${hours} ${hours === 1 ? "hour" : "hours"}`;
