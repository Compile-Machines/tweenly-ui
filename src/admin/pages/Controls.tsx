import { useState } from "react";
import type { FormEvent } from "react";
import type { PlanLimits, PlanName } from "../../interface/Usage";
import { formatSeconds, PLAN_LABEL } from "../../interface/Usage";
import { adminApi } from "../adminApi";
import { ErrorNote, field, PageHeader, Panel, primary, secondary, Switch } from "../components/ui";
import type { Controls as ControlsData, PlanRule, Switches } from "../types";
import { useAdminAction } from "../useAdminAction";
import { useAdminData } from "../useAdminData";

const PLANS: PlanName[] = ["guest", "free", "pro"];
const WHO: Record<PlanName, string> = { guest: "People without an account", free: "Accounts that didn't pay", pro: "Accounts that paid" };
/** The same limits as the server. */
const FIELDS: { key: keyof PlanLimits; label: string; min: number; max: number; seconds?: boolean }[] = [
  { key: "dailySeconds", label: "Seconds of video a day", min: 0, max: 86_400, seconds: true },
  { key: "maxClipSeconds", label: "Longest video, in seconds", min: 1, max: 3_600, seconds: true },
  { key: "maxFactor", label: "Highest factor (2 to 8)", min: 2, max: 8 },
  { key: "maxActive", label: "Videos at once (1 to 20)", min: 1, max: 20 },
];

interface PlanCardProps {
  plan: PlanName;
  rule: PlanRule;
  busy: boolean;
  onSave: (rule: PlanRule) => void;
}

const PlanCard = ({ plan, rule, busy, onSave }: PlanCardProps) => {
  const [draft, setDraft] = useState(() => Object.fromEntries(FIELDS.map(({ key }) => [key, String(rule.limits[key])])) as Record<keyof PlanLimits, string>);
  const limits = Object.fromEntries(FIELDS.map(({ key }) => [key, Number(draft[key])])) as unknown as PlanLimits;
  const changed = FIELDS.some(({ key }) => draft[key] !== String(rule.limits[key]));

  const toggle = (enabled: boolean) => {
    if (plan === "pro" && !enabled && !window.confirm("Turn off Pro? People who already paid can't make new videos, and nobody can buy Pro until you turn it on again.")) return;
    onSave({ enabled, limits: rule.limits });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const lower = FIELDS.some(({ key }) => limits[key] < rule.limits[key]);
    if (plan === "pro" && lower && !window.confirm("Lower the Pro limits? People already paid for the current ones.")) return;
    onSave({ enabled: rule.enabled, limits });
  };

  return (
    <Panel title={PLAN_LABEL[plan]} note={WHO[plan]}>
      <form onSubmit={submit} className="space-y-4">
        <Switch label="Can make new videos" on={rule.enabled} disabled={busy} onChange={toggle} />
        {FIELDS.map(({ key, label, min, max, seconds }) => (
          <label key={key} className="block text-sm">
            <span className="mb-1.5 flex justify-between gap-3 text-ink-dim">
              {label}
              {seconds && limits[key] >= 60 && <span className="tabular-nums">{formatSeconds(limits[key])}</span>}
            </span>
            <input
              className={field}
              type="number"
              required
              min={min}
              max={max}
              step={1}
              value={draft[key]}
              onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
            />
          </label>
        ))}
        <button type="submit" className={`${primary} w-full`} disabled={busy || !changed}>
          Save {PLAN_LABEL[plan]} limits
        </button>
      </form>
    </Panel>
  );
};

/** The message box keeps what is typed until it is saved. */
const MessageForm = ({ message, busy, onSave }: { message: string | null; busy: boolean; onSave: (message: string | null) => void }) => {
  const [text, setText] = useState(message ?? "");
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text.trim() || null);
      }}
    >
      <label className="block text-sm">
        <span className="mb-1.5 block text-ink-dim">Message people see when something is off</span>
        <textarea className={field} rows={2} maxLength={300} placeholder="Empty: a standard message" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button type="submit" className={secondary} disabled={busy || text.trim() === (message ?? "")}>
        Save message
      </button>
    </form>
  );
};

interface NumberFormProps {
  label: string;
  value: number;
  max: number;
  save: string;
  /** Shows what a number of seconds is in minutes. */
  seconds?: boolean;
  note?: string;
  busy: boolean;
  onSave: (value: number) => void;
}

const NumberForm = ({ label, value, max, save, seconds, note, busy, onSave }: NumberFormProps) => {
  const [text, setText] = useState(String(value));
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(Number(text));
      }}
    >
      <label className="block text-sm">
        <span className="mb-1.5 flex justify-between gap-3 text-ink-dim">
          {label}
          {seconds && Number(text) >= 60 && <span className="tabular-nums">{formatSeconds(Number(text))}</span>}
        </span>
        <input className={field} type="number" required min={0} max={max} step={1} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {note && <p className="text-xs text-ink-dim">{note}</p>}
      <button type="submit" className={secondary} disabled={busy || text === String(value)}>
        {save}
      </button>
    </form>
  );
};

/** Turn things on and off and change the limits. Everything works for the next video, without a restart. */
const Controls = () => {
  const { data, error, loading, reload } = useAdminData<ControlsData>("/controls");
  const { busy, failed, run } = useAdminAction(reload);
  const problem = failed ?? error;

  const saveSwitches = (change: Partial<Switches>) => {
    if (!data) return;
    const { videosOn, signupsOn, paymentsOn, message, apiOn, apiDailySeconds, freeDailySeconds, storageLimitGb } = data;
    void run(() => adminApi.put("/controls", { videosOn, signupsOn, paymentsOn, message, apiOn, apiDailySeconds, freeDailySeconds, storageLimitGb, ...change }));
  };
  const toggleVideos = (videosOn: boolean) => {
    if (!videosOn && !window.confirm("Turn off uploads and new videos for everyone, also people who paid for Pro? Videos already running continue. Paid days keep counting down, and nobody can buy Pro until you turn it on again.")) return;
    saveSwitches({ videosOn });
  };
  const togglePayments = (paymentsOn: boolean) => {
    if (!paymentsOn && !window.confirm("Turn off Pro payments? Nobody can buy or extend Pro until you turn it on again. People who already paid keep Pro until their days end.")) return;
    saveSwitches({ paymentsOn });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Controls" loading={loading} onReload={() => void reload()} />
      {problem && <ErrorNote>{problem}</ErrorNote>}
      {!data && !error && <p className="text-sm text-ink-dim">Loading…</p>}
      {data && (
        <>
          <Panel title="Services" note="Changes work right away. The site stays open, and running videos continue.">
            <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
              <div className="space-y-5">
                <Switch label="Uploads and new videos" note="For everyone, on every plan. When off, Pro payments are paused too" on={data.videosOn} disabled={busy} onChange={toggleVideos} />
                <Switch label="Sign-ups" note="New accounts. Logging in always works" on={data.signupsOn} disabled={busy} onChange={(signupsOn) => saveSwitches({ signupsOn })} />
                <Switch label="Pro payments" note="When off, the QR code is hidden. Paid accounts keep Pro, and you can still approve payments already sent" on={data.paymentsOn} disabled={busy} onChange={togglePayments} />
              </div>
              <MessageForm key={data.message ?? ""} message={data.message} busy={busy} onSave={(message) => saveSwitches({ message })} />
            </div>
          </Panel>
          <Panel title="Developer API" note="For Pro accounts. What they send counts for their daily limit too.">
            <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
              <Switch label="API" note="When off, keys keep existing but can't send new videos" on={data.apiOn} disabled={busy} onChange={(apiOn) => saveSwitches({ apiOn })} />
              <NumberForm key={data.apiDailySeconds} label="Seconds of API video a day, per account" value={data.apiDailySeconds} max={86_400} seconds save="Save API limit" busy={busy} onSave={(apiDailySeconds) => saveSwitches({ apiDailySeconds })} />
            </div>
          </Panel>
          <Panel title="Limits for everyone together" note="So free videos can't use up the server or the storage.">
            <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
              <NumberForm
                key={`free ${data.freeDailySeconds}`}
                label="Seconds of video a day, guests and free accounts"
                value={data.freeDailySeconds}
                max={604_800}
                seconds
                note="0 turns free videos off. Pro is never affected."
                save="Save free total"
                busy={busy}
                onSave={(freeDailySeconds) => saveSwitches({ freeDailySeconds })}
              />
              <NumberForm
                key={`storage ${data.storageLimitGb}`}
                label="GB of videos to keep"
                value={data.storageLimitGb}
                max={10_000}
                note="Above it the oldest files are removed: originals first, then results of guests, free accounts and Pro. Never within 24 hours. 0 keeps everything."
                save="Save storage limit"
                busy={busy}
                onSave={(storageLimitGb) => {
                  if (storageLimitGb > 0 && (data.storageLimitGb === 0 || storageLimitGb < data.storageLimitGb) && !window.confirm(`Keep at most ${storageLimitGb} GB? Older video files above it are removed for good within some minutes.`)) return;
                  saveSwitches({ storageLimitGb });
                }}
              />
            </div>
          </Panel>
          <div className="grid gap-6 xl:grid-cols-3">
            {PLANS.map((plan) => (
              <PlanCard
                key={`${plan} ${JSON.stringify(data.plans[plan].limits)}`}
                plan={plan}
                rule={data.plans[plan]}
                busy={busy}
                onSave={({ enabled, limits }) => void run(() => adminApi.put(`/controls/plans/${plan}`, { enabled, ...limits }))}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Controls;
