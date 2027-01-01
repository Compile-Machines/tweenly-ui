import { useState } from "react";
import type { FormEvent } from "react";
import Logo from "../components/Logo";
import { errorMessage } from "../lib/axios";
import { adminApi, setAdminToken } from "./adminApi";
import { POWER_URL } from "../lib/power";
import ServerPanel from "./components/ServerPanel";
import { ErrorNote, field, primary } from "./components/ui";

const AdminLogin = ({ onLogin }: { onLogin: () => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data } = await adminApi.post<{ token: string }>("/login", { email, password });
      setAdminToken(data.token);
      onLogin();
    } catch (err) {
      setError(errorMessage(err, "Could not log in"));
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-full place-items-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <form onSubmit={(event) => void submit(event)} className="space-y-4 rounded-lg border border-line bg-panel p-6">
          <h1 className="flex items-center gap-2.5 text-lg font-semibold">
            <Logo className="h-5 w-auto shrink-0" />
            Tweenly admin
          </h1>
          <label className="block text-sm">
            <span className="mb-1.5 block text-ink-dim">Email</span>
            <input className={field} type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-ink-dim">Password</span>
            <input className={field} type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <ErrorNote>{error}</ErrorNote>}
          <button type="submit" disabled={busy} className={`${primary} w-full`}>
            {busy ? "Please wait…" : "Log in"}
          </button>
        </form>
        {POWER_URL && <ServerPanel />}
      </div>
    </main>
  );
};

export default AdminLogin;
