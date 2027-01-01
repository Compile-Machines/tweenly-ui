import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Logo from "../components/Logo";
import { formatSeconds } from "../interface/Usage";
import { API_BASE_URL, POWER_URL } from "../lib/env.config";
import { formatHours, useSite } from "../lib/site";
import type { ServerRules, Site } from "../lib/site";
import { cn } from "../lib/utils";

const ENGINE_REPO = "https://github.com/Compile-Machines/tweenly-engine";
const LOCAL = "http://localhost:8000";

type Where = "cloud" | "local";
type Language = "curl" | "javascript" | "python";

const INSTALL = `pip install ${ENGINE_REPO}/archive/refs/heads/main.zip`;
const COMMAND = "tweenly input.mp4 output.mp4 --factor 4";
const PYTHON = `import tweenly

tweenly.interpolate("input.mp4", "output.mp4", factor=4)`;

/** The same program for both. The local engine needs no key, so those lines are left out. */
const SAMPLES: Record<Language, (base: string, cloud: boolean, factor: number) => string> = {
  curl: (base, cloud, factor) => {
    const auth = cloud ? ` \\\n  -H "Authorization: Bearer $TWEENLY_API_KEY"` : "";
    return `# 1. Send a video. The answer has its id.
curl "${base}/v1/videos?factor=${factor}"${auth} \\
  -F "file=@input.mp4"

# 2. Ask until "status" is "completed"
curl "${base}/v1/videos/ID"${auth}

# 3. Download the result
curl "${base}/v1/videos/ID/content"${auth} \\
  -L -o output.mp4`;
  },
  javascript: (base, cloud, factor) => `// Node.js 20 or newer
import { openAsBlob } from "node:fs";
import { writeFile } from "node:fs/promises";

const API = "${base}/v1";
${cloud ? 'const headers = { Authorization: `Bearer ${process.env.TWEENLY_API_KEY}` };\n' : ""}
async function call(path, options = {}) {
  const res = await fetch(API + path, ${cloud ? "{ ...options, headers }" : "options"});
  if (!res.ok) throw new Error((await res.json()).error.message);
  return res;
}

const form = new FormData();
form.append("file", await openAsBlob("input.mp4"), "input.mp4");
let video = await (await call("/videos?factor=${factor}", { method: "POST", body: form })).json();

while (video.status === "queued" || video.status === "processing") {
  await new Promise((resolve) => setTimeout(resolve, 3000));
  video = await (await call(\`/videos/\${video.id}\`)).json();
}
if (video.status !== "completed") throw new Error(video.error);

const result = await call(\`/videos/\${video.id}/content\`);
await writeFile("output.mp4", result.body);`,
  python: (base, cloud, factor) => `# pip install requests
${cloud ? "import os\n" : ""}import time
import requests

API = "${base}/v1"
session = requests.Session()
${cloud ? 'session.headers["Authorization"] = f"Bearer {os.environ[\'TWEENLY_API_KEY\']}"\n' : ""}
def call(method, path, **options):
    res = session.request(method, API + path, **options)
    if not res.ok:
        raise RuntimeError(res.json()["error"]["message"])
    return res

with open("input.mp4", "rb") as file:
    video = call("POST", "/videos", params={"factor": ${factor}}, files={"file": file}).json()

while video["status"] in ("queued", "processing"):
    time.sleep(3)
    video = call("GET", f"/videos/{video['id']}").json()
if video["status"] != "completed":
    raise RuntimeError(video["error"])

with open("output.mp4", "wb") as out:
    for part in call("GET", f"/videos/{video['id']}/content", stream=True).iter_content(1 << 20):
        out.write(part)`,
};

const ANSWER = `{
  "id": "42",
  "status": "completed",
  "progress": 100,
  "error": null,
  "factor": 4,
  "mode": "flow",
  "preprocess": [],
  "source": { "file_name": "input.mp4", "width": 1280, "height": 720, "fps": 30, "duration_seconds": 8 },
  "output": { "fps": 120, "size_bytes": 5120000, "url": "/v1/videos/42/content" },
  "created_at": "2027-01-05T08:00:00Z",
  "expires_at": "2027-01-06T08:00:00Z"
}`;

const ROUTES: [string, string, string][] = [
  ["POST", "/v1/videos", "Send a video, in a form field called file"],
  ["GET", "/v1/videos", "Your videos, newest first"],
  ["GET", "/v1/videos/{id}", "Status and progress of one video"],
  ["GET", "/v1/videos/{id}/content", "Download the result. Answers with a redirect to the file"],
  ["DELETE", "/v1/videos/{id}", "Stop it if it is running, and remove it"],
  ["GET", "/v1/usage", "What you have left today. Cloud only"],
];

const options = (maxFactor: number): [string, string, string][] => [
  ["factor", maxFactor > 2 ? `2 to ${maxFactor}` : "2", "How many times the frames. 4 turns 30 fps into 120 fps. Default 2"],
  ["mode", "flow or blend", "flow follows the motion. blend is a fast cross-fade. Default flow"],
  ["preprocess", "denoise, deband, sharpen", "Clean-up before the new frames are made, separated by commas"],
];

const ERRORS: [string, string][] = [
  ["invalid_key", "The key is missing, wrong or deleted"],
  ["pro_required", "The account has no Pro right now"],
  ["invalid_request", "An option or the form is wrong"],
  ["invalid_video", "The file can't be read as a video"],
  ["plan_limit", "The video is too long, or the factor is too high"],
  ["quota_exceeded", "Today's video time is used up"],
  ["too_many_running", "Wait for one of your videos to finish"],
  ["rate_limited", "Too many requests. Wait for the seconds in the Retry-After header"],
  ["paused", "New videos are switched off for a moment"],
  ["not_ready", "The result was requested before it was finished"],
  ["not_found", "There is no such video, or it expired"],
];

const Code = ({ children, label }: { children: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [children]);
  const copy = () => navigator.clipboard.writeText(children).then(() => setCopied(true), () => undefined);
  return (
    <div className="relative rounded-lg border border-line bg-panel">
      <button
        onClick={() => void copy()}
        aria-label={copied ? "Copied" : `Copy ${label}`}
        className="absolute right-2 top-2 rounded-lg border border-line bg-canvas p-2 text-ink-dim hover:text-ink"
      >
        {copied ? <Check className="size-4 text-ok" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </button>
      <pre tabIndex={0} className="overflow-x-auto p-4 pr-14 font-mono text-xs leading-relaxed">
        {children}
      </pre>
    </div>
  );
};

const Tabs = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) => (
  <div role="group" aria-label={label} className="flex w-fit rounded-lg border p-0.5 border-line-strong">
    {options.map(([key, text]) => (
      <button
        key={key}
        aria-pressed={value === key}
        onClick={() => onChange(key)}
        className={cn("rounded-md px-3 py-2 text-sm", value === key ? "bg-ink font-medium text-canvas" : "text-ink-dim hover:text-ink")}
      >
        {text}
      </button>
    ))}
  </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-4">
    <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
    {children}
  </section>
);

/** Rows of a term and what it means. Stacks on a phone. */
const Rows = ({ rows }: { rows: { term: string; extra?: string; text: string }[] }) => (
  <dl className="divide-y divide-line border-y border-line">
    {rows.map(({ term, extra, text }) => (
      <div key={term + text} className="grid gap-1 py-3 text-sm sm:grid-cols-[17rem_1fr] sm:gap-6">
        <dt className="font-mono text-xs leading-5">
          {term}
          {extra && <span className="block text-ink-dim">{extra}</span>}
        </dt>
        <dd className="text-ink-dim">{text}</dd>
      </div>
    ))}
  </dl>
);

/** The plan, the price and the limits, as they are set on /admin. Without numbers while they aren't known. */
const CloudPlan = ({ site }: { site: Site | null }) => {
  const pro = site?.plans.pro;
  return (
    <>
      {site && !site.api.on && (
        <p className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-ink">{site.message ?? "The API is paused right now. Please try again later."}</p>
      )}
      <p>
        The API is part of Pro{site?.billingOn ? ` (${site.proPriceLabel})` : ""}.{" "}
        {site && !site.billingOn && "Pro can't be bought right now. Accounts that already have it: "}
        <a href="/interpolate?settings=api" className="text-ink underline underline-offset-2">
          {site && !site.billingOn ? "create a key in Settings" : "Create a key in Settings"}
        </a>{" "}
        and keep it on your server. Anyone who has it can use up your video time, so never put it in a web page or an app.
      </p>
      {site?.api.on && pro && (
        <p>
          You can send {formatSeconds(site.api.dailySeconds)} of video a day, in clips of up to {formatSeconds(Math.min(pro.maxClipSeconds, site.api.dailySeconds))}, with up to {pro.maxFactor} times
          the frames and {pro.maxActive === 1 ? "one video at a time" : `${pro.maxActive} videos at once`}.
        </p>
      )}
      <p>Videos and results are removed after 24 hours. Download what you want to keep.</p>
    </>
  );
};

/** When our server answers, which follows the mode and the hours on /admin > Server. */
const CloudServer = ({ rules }: { rules: ServerRules | null }) => {
  if (!POWER_URL) return null;
  const hours = rules && rules.hoursPerDay < 24 ? formatHours(rules.hoursPerDay) : null;
  if (rules && (rules.mode === "off" || rules.hoursPerDay === 0)) {
    return <p className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-ink">Our server is closed right now, so requests get no answer.</p>;
  }
  if (rules?.mode === "on") {
    return hours ? (
      <>
        <p>
          Our server is on for at most {hours} a day. When they are used up, requests get no answer. The state is then limit, and opensAt says when it starts again.
        </p>
        <Code label="the status command">{`curl ${POWER_URL}/status`}</Code>
      </>
    ) : null;
  }
  return (
    <>
      <p>
        Our server sleeps when nobody uses it, and requests then get no answer. Wake it first, and ask again every few seconds until the state is ready. That takes one to two minutes.
        {hours && ` It can be awake for ${hours} a day.`}
        {(!rules || hours) && " With limit, today's hours are used up, and opensAt says when it can start again."}
      </p>
      <Code label="the wake command">{`curl -X POST ${POWER_URL}/wake`}</Code>
    </>
  );
};

/** /developers: how to use Tweenly from a program, in the cloud or on your own computer. */
const Developers = () => {
  const [where, setWhere] = useState<Where>("local");
  const [language, setLanguage] = useState<Language>("curl");
  const { site, rules } = useSite();
  const cloud = where === "cloud";
  const maxFactor = cloud ? (site?.plans.pro.maxFactor ?? 8) : 8; // the engine itself goes up to 8
  const factor = Math.min(4, maxFactor);
  const base = cloud ? API_BASE_URL || window.location.origin : LOCAL;
  useEffect(() => {
    document.title = "Tweenly for developers";
  }, []);

  return (
    <div className="h-full overflow-y-auto bg-canvas">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <a href="/docs" className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo className="h-5 w-auto shrink-0" />
            Tweenly
          </a>
          <nav className="flex gap-5 text-sm text-ink-dim">
            <a href={ENGINE_REPO} className="hover:text-ink">
              Engine code
            </a>
            <a href="/interpolate" className="hover:text-ink">
              Open the app
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-14 px-5 pb-24 pt-12">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Smoother video from your own code</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-dim">
            Tweenly is an open-source motion engine. It runs completely on your own computer: no account, no key, no
            limits, no GPU. If you would rather not run it yourself, our servers run the same engine behind the same API.
          </p>
        </div>

        <div className="space-y-4">
          <Tabs label="Where it runs" value={where} onChange={setWhere} options={[["local", "Your own computer"], ["cloud", "Tweenly cloud"]]} />
          {cloud ? (
            <div className="space-y-3 text-sm text-ink-dim">
              <CloudPlan site={site} />
              <CloudServer rules={rules} />
            </div>
          ) : (
            <div className="space-y-3 text-sm text-ink-dim">
              <p>
                You need Python 3.11 or newer and <a href="https://ffmpeg.org/download.html" className="text-ink underline underline-offset-2">FFmpeg</a>. Then install the engine:
              </p>
              <Code label="the install command">{INSTALL}</Code>
              <p className="pt-3">Make a video from the terminal:</p>
              <Code label="the command">{COMMAND}</Code>
              <p className="pt-3">Or from Python:</p>
              <Code label="the Python example">{PYTHON}</Code>
              <p className="pt-3">Or start the local API, for any language. It answers the requests below.</p>
              <Code label="the server command">tweenly serve</Code>
              <p>
                Docker works too: see the <a href={ENGINE_REPO} className="text-ink underline underline-offset-2">engine&apos;s repository</a>.
              </p>
            </div>
          )}
        </div>

        <Section title="Your first request">
          <Tabs label="Language" value={language} onChange={setLanguage} options={[["curl", "curl"], ["javascript", "JavaScript"], ["python", "Python"]]} />
          <Code label="the example">{SAMPLES[language](base, cloud, factor)}</Code>
        </Section>

        <Section title="Requests">
          <Rows rows={ROUTES.map(([method, path, text]) => ({ term: `${method} ${path}`, text }))} />
        </Section>

        <Section title="Options for a new video">
          <p className="text-sm text-ink-dim">Put them in the address, like ?factor={factor}&amp;mode=flow.</p>
          <Rows rows={options(maxFactor).map(([term, extra, text]) => ({ term, extra, text }))} />
        </Section>

        <Section title="What you get back">
          <p className="text-sm text-ink-dim">
            The status goes from queued to processing, then completed, failed or cancelled. Asking every few seconds is enough. The cloud takes up to 120 requests a minute.
          </p>
          <Code label="the answer">{ANSWER}</Code>
        </Section>

        <Section title="Errors">
          <p className="text-sm text-ink-dim">
            Every error has a code for your program and a message for people: <code className="font-mono text-xs text-ink">{'{"error": {"code": "…", "message": "…"}}'}</code>
          </p>
          <Rows rows={ERRORS.map(([term, text]) => ({ term, text }))} />
        </Section>
      </main>
    </div>
  );
};

export default Developers;
