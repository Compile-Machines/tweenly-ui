import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { isAxiosError } from "axios";
import { errorMessage } from "../../lib/axios";
import { formatSeconds } from "../../interface/Usage";
import { changeServer } from "../../lib/power";
import type { ServerChange, ServerInfo } from "../../lib/power";
import { cn } from "../../lib/utils";
import { ErrorNote, field, Panel, primary, secondary } from "./ui";

const KEY = "tweenly-power-password";
const stored = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const store = (password: string | null) => {
  try {
    if (password) sessionStorage.setItem(KEY, password);
    else sessionStorage.removeItem(KEY);
  } catch {
    // storage blocked: asked again after a reload
  }
};

const STATE: Record<ServerInfo["state"], string> = {
  ready: "Awake",
  waking: "Starting",
  stopping: "Falling asleep",
  asleep: "Asleep",
  closed: "Off",
  limit: "Asleep, today's hours are used up",
};
const MODES: [ServerInfo["mode"], string, string][] = [
  ["auto", "Auto", "Sleeps after 20 quiet minutes, visitors can wake it"],
  ["on", "On", "Never sleeps, until today's hours are used up"],
  ["off", "Off", "Stays off, nobody can wake it"],
];

/** Works while the server sleeps, so it has its own password and doesn't need the admin login. */
const ServerPanel = () => {
  const [password, setPassword] = useState(stored);
  const [draft, setDraft] = useState("");
  const [info, setInfo] = useState<ServerInfo | null>(null);
  const [hours, setHours] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = useCallback(async (key: string, change: ServerChange = {}) => {
    try {
      const next = await changeServer(key, change);
      setInfo((before) => {
        if (before?.hoursPerDay !== next.hoursPerDay) setHours(String(next.hoursPerDay));
        return next;
      });
      setError(null);
      return true;
    } catch (err) {
      setError(errorMessage(err, "The power switch does not answer"));
      if (isAxiosError(err) && err.response?.status === 401) {
        store(null);
        setPassword(null);
        setInfo(null);
      }
      return false;
    }
  }, []);

  useEffect(() => {
    if (!password) return;
    void send(password);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void send(password);
    }, 15_000);
    return () => clearInterval(timer);
  }, [password, send]);

  const open = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    if (await send(draft)) {
      store(draft);
      setPassword(draft);
      setDraft("");
    }
    setBusy(false);
  };

  const change = async (what: ServerChange) => {
    if (!password) return;
    setBusy(true);
    await send(password, what);
    setBusy(false);
  };

  const setMode = (mode: ServerInfo["mode"]) => {
    const running = info?.activity?.running ?? 0;
    const lost = running === 0 ? "" : running === 1 ? " 1 video is running and will fail." : ` ${running} videos are running and will fail.`;
    if (mode === "off" && !window.confirm(`Turn the server off now? The app, the API and this admin stop working until you turn it on again.${lost}`)) return;
    void change({ mode });
  };

  if (!password) {
    return (
      <Panel title="Server" note="Turn it on or off, also while it sleeps">
        <form onSubmit={(event) => void open(event)} className="space-y-4">
          <input type="text" autoComplete="username" defaultValue="tweenly-power" hidden readOnly />
          <label className="block text-sm">
            <span className="mb-1.5 block text-ink-dim">Power password</span>
            <input className={field} type="password" required autoComplete="current-password" value={draft} onChange={(event) => setDraft(event.target.value)} />
          </label>
          {error && <ErrorNote>{error}</ErrorNote>}
          <button type="submit" className={secondary} disabled={busy}>
            {busy ? "Please wait…" : "Show the server"}
          </button>
        </form>
      </Panel>
    );
  }

  const held = info != null && info.holdUntil > Date.now();
  return (
    <Panel title="Server" note="Every hour awake uses credits">
      {error && (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {!info ? (
        !error && <p className="text-sm text-ink-dim">Loading…</p>
      ) : (
        <div className="space-y-6">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-dim">Now</dt>
              <dd className={cn("text-right font-medium", info.state === "ready" ? "text-ok" : info.state === "waking" && "text-warn")}>{STATE[info.state]}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-dim">Awake today</dt>
              <dd className="text-right font-medium tabular-nums">
                {(info.awakeSeconds / 3600).toFixed(1)} of {info.hoursPerDay} hours
              </dd>
            </div>
            {info.activity && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-dim">Last used</dt>
                <dd className="text-right font-medium tabular-nums">
                  {info.activity.running > 0 ? `${info.activity.running} ${info.activity.running === 1 ? "video" : "videos"} running` : info.activity.idleSeconds < 60 ? "Just now" : `${formatSeconds(Math.floor(info.activity.idleSeconds / 60) * 60)} ago`}
                </dd>
              </div>
            )}
            {info.lastStop && (
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-ink-dim">Last stopped</dt>
                <dd className="text-right">
                  {new Date(info.lastStop.at).toLocaleString()}, {info.lastStop.reason}
                </dd>
              </div>
            )}
          </dl>

          <fieldset disabled={busy} className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Mode</legend>
            {MODES.map(([mode, label, note]) => (
              <label key={mode} className={cn("flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 text-sm", info.mode === mode ? "border-flow" : "border-line-strong hover:bg-panel-2")}>
                <input type="radio" name="power-mode" className="mt-0.5 accent-flow" checked={info.mode === mode} onChange={() => setMode(mode)} />
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-xs text-ink-dim">{note}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void change({ hoursPerDay: Number(hours) });
            }}
          >
            <label className="block text-sm">
              <span className="mb-1.5 block text-ink-dim">Most hours awake a day (starts again at midnight in Manila)</span>
              <input className={field} type="number" required min={0} max={24} step={0.5} value={hours} onChange={(event) => setHours(event.target.value)} />
            </label>
            <button type="submit" className={secondary} disabled={busy || hours === String(info.hoursPerDay)}>
              Save hours
            </button>
          </form>

          <div className="space-y-2">
            <button type="button" className={primary} disabled={busy || info.state === "limit" || info.mode === "off"} onClick={() => void change({ keepAwakeMinutes: held ? 0 : 60 })}>
              {held ? "Let it sleep again" : info.state === "ready" ? "Keep awake for 1 hour" : "Wake it for 1 hour"}
            </button>
            {held && <p className="text-xs text-ink-dim">Stays awake until {new Date(info.holdUntil).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}.</p>}
          </div>
        </div>
      )}
    </Panel>
  );
};

export default ServerPanel;
