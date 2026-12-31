import axios from "axios";

/**
 * The power switch (tweenly-infra): our server sleeps when nobody uses it, and this small service, which is
 * always on, can wake it. Without VITE_POWER_URL there is no power switch and nothing of this is shown.
 */
export const POWER_URL = ((import.meta.env.VITE_POWER_URL as string | undefined) ?? "").replace(/\/+$/, "");

export type PowerState = "ready" | "waking" | "stopping" | "asleep" | "closed" | "limit";

export interface PowerStatus {
  state: PowerState;
  /** Only with "limit": when it can be woken again. */
  opensAt?: string;
}

const power = axios.create({ baseURL: POWER_URL, timeout: 20_000 });

export const getPower = async () => (await power.get<PowerStatus>("/status")).data;
export const wakeServer = async () => (await power.post<PowerStatus>("/wake")).data;

export interface ServerSettings {
  mode: "auto" | "on" | "off";
  hoursPerDay: number;
  /** Milliseconds since 1970. In the past = not kept awake. */
  holdUntil: number;
}

export interface ServerInfo extends PowerStatus, ServerSettings {
  awakeSeconds: number;
  /** Null when the site doesn't answer. */
  activity: { running: number; uploads: number; idleSeconds: number } | null;
  lastStop: { at: string; reason: string } | null;
}

export type ServerChange = Partial<Omit<ServerSettings, "holdUntil">> & { keepAwakeMinutes?: number };

export const changeServer = async (password: string, change: ServerChange = {}) =>
  (await power.post<ServerInfo>("/admin", change, { headers: { Authorization: `Bearer ${password}` } })).data;

/** "Can't reach the server" from anywhere in the app. The gate then asks whether it fell asleep. */
export const UNREACHABLE = "server-unreachable";
/** It is awake again: load what is on the screen. */
export const AWAKE = "server-awake";
