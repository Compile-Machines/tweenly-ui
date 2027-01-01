import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { formatSeconds } from "../interface/Usage";
import { useAuth } from "../lib/auth";
import { api, errorMessage } from "../lib/axios";
import { useUsage } from "../lib/usage";
import { timeAgo } from "../lib/utils";

interface ApiKey {
  id: number;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const secondary = "rounded-lg border border-line-strong px-3 py-1.5 text-sm hover:bg-panel-2 disabled:opacity-60";
const primary = "rounded-lg bg-flow px-4 py-2 text-sm font-medium text-canvas hover:bg-flow-strong disabled:opacity-60";

/** Shown once, right after the key is made. */
const NewKey = ({ value, onDone }: { value: string; onDone: () => void }) => {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => setCopied(true),
      () => undefined, // blocked by the browser: it can still be selected by hand
    );
  return (
    <div className="space-y-3 rounded-lg border border-flow p-4" role="status">
      <p className="text-sm font-medium">Copy your key now. You won't see it again.</p>
      <code className="block select-all break-all rounded-lg bg-panel-2 px-3 py-2 font-mono text-xs">{value}</code>
      <div className="flex gap-2">
        <button className={`${primary} flex items-center gap-2`} onClick={() => void copy()}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy key"}
        </button>
        <button className={secondary} onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
};

/** Settings, API: the keys programs use to send videos with this account. */
const ApiKeys = ({ onLogin, onPlans }: { onLogin: () => void; onPlans: () => void }) => {
  const { user } = useAuth();
  const { usage, refresh } = useUsage();
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setKeys((await api.get<{ keys: ApiKey[] }>("/api/keys")).data.keys);
    } catch (err) {
      setFailed(errorMessage(err, "Could not load your keys"));
    }
  }, []);
  useEffect(() => {
    if (!user) return;
    void load();
    void refresh();
  }, [user, load, refresh]);

  const run = async (change: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(null);
    try {
      await change();
      await load();
    } catch (err) {
      setFailed(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const create = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      setCreated((await api.post<{ key: string }>("/api/keys", { name })).data.key);
      setName("");
    });
  };
  const remove = (key: ApiKey) => {
    if (window.confirm(`Delete "${key.name}"? Programs that use it stop working right away.`)) void run(() => api.delete(`/api/keys/${key.id}`));
  };

  const pro = usage?.plan === "pro";
  return (
    <div className="space-y-5 p-5">
      <div>
        <p className="text-sm font-medium">Make videos from your own programs</p>
        <p className="mt-1 text-sm text-ink-dim">
          Send videos to Tweenly from your backend with an API key.{" "}
          <a href="/developers" target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">
            How it works
          </a>
        </p>
      </div>

      {!user ? (
        <button className={primary} onClick={onLogin}>
          Log in to use the API
        </button>
      ) : (
        <>
          {usage && !usage.api.on && <p className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-sm">The API is paused right now.</p>}
          {usage && pro && (
            <p className="text-sm text-ink-dim">
              {formatSeconds(usage.api.remainingSeconds)} of {formatSeconds(usage.api.dailySeconds)} of API video left today. It also counts for your daily allowance.
            </p>
          )}
          {usage && !pro && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4">
              <p className="text-sm text-ink-dim">The API is part of Pro. Running the engine on your own computer is free.</p>
              <button className={secondary} onClick={onPlans}>
                See plans
              </button>
            </div>
          )}

          {created && <NewKey value={created} onDone={() => setCreated(null)} />}
          {failed && (
            <p role="alert" className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">
              {failed}
            </p>
          )}

          {keys && keys.length > 0 && (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {keys.map((key) => (
                <li key={key.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{key.name}</p>
                    <p className="text-xs text-ink-dim">
                      <span className="font-mono">{key.prefix}…</span> · {key.lastUsedAt ? `used ${timeAgo(key.lastUsedAt)}` : "never used"}
                    </p>
                  </div>
                  <button className={secondary} disabled={busy} onClick={() => remove(key)} aria-label={`Delete ${key.name}`}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}

          {pro && (
            <form onSubmit={create} className="flex flex-wrap items-end gap-2">
              <label className="min-w-48 flex-1 text-sm">
                <span className="mb-1.5 block text-ink-dim">Name of the new key</span>
                <input
                  className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm outline-none placeholder:text-ink-faint focus:border-flow"
                  required
                  maxLength={60}
                  placeholder="My website"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <button type="submit" className={primary} disabled={busy || !name.trim()}>
                Create key
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
};

export default ApiKeys;
