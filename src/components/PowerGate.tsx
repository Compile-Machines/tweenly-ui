import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AWAKE, getPower, POWER_URL, UNREACHABLE, wakeServer } from "../lib/power";
import type { PowerStatus } from "../lib/power";
import { formatHours, readPowerSite } from "../lib/site";
import Logo from "./Logo";

const WAKING_MS = 4_000;
const WAITING_MS = 30_000;
const RECHECK_MS = 10_000;

const time = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" });

const text = (status: PowerStatus, waking: boolean, hours: number | null): [title: string, message: string] => {
  if (status.state === "closed") return ["Tweenly is closed right now", "New videos and your history are back when we open again."];
  const limited = hours !== null && hours > 0 && hours < 24;
  if (status.state === "limit") {
    return ["That's all for today", `The server has used its ${limited ? formatHours(hours) : "hours"} for today. It can start again ${status.opensAt ? `on ${time(status.opensAt)}` : "tomorrow"}.`];
  }
  if (waking) return ["Loading…", "This can take one to two minutes. The page opens by itself."];
  return ["The server is asleep", `It sleeps when nobody uses it. Wake it to make videos and see your history.${limited ? ` It can be awake for ${formatHours(hours)} a day.` : ""}`];
};

/**
 * Shows the app when the server is awake. Opening the app wakes it. A tab that was already open gets a button instead,
 * or the server would never stay asleep. The app stays loaded underneath, so a chosen file is still there afterwards.
 */
const Gate = ({ children }: { children: ReactNode }) => {
  /** Null = not known yet. */
  const [status, setStatus] = useState<PowerStatus | null>(null);
  const [wanted, setWanted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState(false);
  const [hours, setHours] = useState<number | null>(null);
  const lastCheck = useRef(0);
  const asleepBefore = useRef(false);

  const ask = useCallback(async (wake: boolean) => {
    lastCheck.current = Date.now();
    try {
      const answer = await (wake ? wakeServer() : getPower());
      setStatus(answer);
      setFailed(false);
      return answer.state;
    } catch {
      setFailed(true);
      if (!wake) setStatus((before) => before ?? { state: "ready" }); // the switch is broken: the server may still work
      return null;
    }
  }, []);

  const ready = status?.state === "ready";
  const waking = !ready && (status?.state === "waking" || (wanted && (status?.state === "asleep" || status?.state === "stopping")));

  const wake = useCallback(() => {
    setWanted(true);
    void ask(true);
  }, [ask]);

  useEffect(() => {
    let gone = false;
    void ask(false).then((state) => {
      if (!gone && (state === "asleep" || state === "stopping") && document.visibilityState === "visible") wake();
    });
    return () => {
      gone = true;
    };
  }, [ask, wake]);

  useEffect(() => {
    if (!status) return;
    if (!ready) {
      asleepBefore.current = true;
      return;
    }
    setOpened(true);
    setWanted(false);
    if (asleepBefore.current) window.dispatchEvent(new Event(AWAKE));
    asleepBefore.current = false;
  }, [status, ready]);

  const away = status !== null && !ready;
  useEffect(() => {
    if (away) void readPowerSite().then((rules) => setHours(rules?.hoursPerDay ?? null));
  }, [away]);

  // Until it is ready, keep asking. A server that is just falling asleep can only be woken when it is down
  useEffect(() => {
    if (!status || ready) return;
    const timer = setInterval(
      () => {
        if (document.visibilityState === "visible") void ask(wanted && status.state !== "waking");
      },
      waking ? WAKING_MS : WAITING_MS,
    );
    return () => clearInterval(timer);
  }, [status, ready, waking, wanted, ask]);

  // While the app is open: only look when something could not reach the server
  useEffect(() => {
    if (!ready) return;
    const look = () => {
      if (Date.now() - lastCheck.current > RECHECK_MS) void ask(false);
    };
    window.addEventListener(UNREACHABLE, look);
    return () => window.removeEventListener(UNREACHABLE, look);
  }, [ready, ask]);

  const [title, message] = status ? text(status, waking, hours) : ["", ""];
  return (
    <>
      {opened && (
        <div className="contents" inert={!ready}>
          {children}
        </div>
      )}
      {status && !ready && (
        <main className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-canvas p-5">
          <div className="w-full max-w-md">
            <Logo className="h-6 w-auto" />
            <div role="status">
              <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
              <p className="mt-3 text-base leading-relaxed text-ink-dim">{message}</p>
            </div>
            {failed && (
              <p role="alert" className="mt-4 text-sm text-bad">
                Could not reach the power switch. Trying again.
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              {!waking && (status.state === "asleep" || status.state === "stopping") && (
                <button
                  type="button"
                  onClick={wake}
                  className="rounded-lg bg-flow px-5 py-2.5 text-sm font-medium text-canvas hover:bg-flow-strong"
                >
                  Wake it up
                </button>
              )}
              <a href="/docs" className="text-sm text-ink-dim underline underline-offset-4 hover:text-ink">
                About Tweenly
              </a>
            </div>
          </div>
        </main>
      )}
    </>
  );
};

const PowerGate = ({ children }: { children: ReactNode }) => (POWER_URL ? <Gate>{children}</Gate> : children);

export default PowerGate;
