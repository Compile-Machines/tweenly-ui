import { ArrowDown } from "lucide-react";
import { useRef, useState } from "react";
import Logo from "../components/Logo";
import { formatSeconds } from "../interface/Usage";
import { useSite } from "../lib/site";
import type { Site } from "../lib/site";
import { useScrollVar } from "./useScrollVar";
import GithubIcon from "./GithubIcon";
import Reveal from "./Reveal";

/** The engine works on its own, without this website. */
const ENGINE_REPO = "https://github.com/Compile-Machines/tweenly-engine";

const WORDS = ["IN-BETWEEN FRAMES", "OPTICAL FLOW", "24 → 240 FPS", "HAND-WRITTEN MOTION ENGINE", "NO GPU NEEDED", "NO PRETRAINED MODELS", "SMOOTH MOTION"];

export const Marquee = ({ reverse }: { reverse?: boolean }) => (
  <div className="relative z-10 overflow-hidden border-y border-line-strong bg-canvas/70 py-4">
    <div className={`marquee ${reverse ? "marquee-reverse" : ""}`}>
      {[0, 1].map((k) => (
        <div key={k} className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={k === 1}>
          {WORDS.map((w) => (
            <span key={w + k} className="font-display text-2xl uppercase tracking-tight text-ink sm:text-4xl">
              {w} <Logo className="ml-2 inline-block h-[0.6em] w-auto align-baseline text-ink-faint" />
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const Hero = () => {
  const ref = useRef<HTMLElement>(null);
  useScrollVar(ref, "exit");

  return (
    <section ref={ref} className="relative flex min-h-[88vh] flex-col justify-center overflow-hidden px-5 pb-6 pt-8 sm:px-10">
      <div className="hero-copy relative z-10 max-w-4xl">
        <Logo className="mb-6 h-12 w-auto text-ink sm:h-16" />
        <p className="mb-5 font-mono text-[11px] uppercase tracking-widest text-ink-dim">
          Video frame interpolation · 2× to 8×
        </p>
        {/* As wide as "Tween", so the old name fills the space beside the shorter "ly" */}
        <div className="relative w-fit">
          <h1 className="font-display text-[clamp(4.5rem,16vw,13rem)] uppercase leading-none tracking-tight" aria-label="Tweenly">
            Tween
            <br />
            <span className="text-transparent [-webkit-text-stroke:2px_var(--color-ink)]">ly</span>
          </h1>
          <p className="absolute bottom-[clamp(0.5rem,1.8vw,1.5rem)] right-0 text-right">
            <span className="block font-mono text-[11px] uppercase tracking-widest text-ink-dim">Formerly</span>{" "}
            <span className="mt-1 block whitespace-nowrap font-display text-[clamp(1.1rem,4vw,3.25rem)] uppercase leading-none tracking-tight text-ink">
              InfiniteFlow AI
            </span>
          </p>
        </div>
        <p className="mt-8 max-w-md text-base leading-relaxed text-ink-dim">
          A hand-written motion engine that gives any video more frames. No pretrained models, no GPU needed. Run it on
          your own computer for free, or let us run it for you.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href="#upload"
            className="inline-flex items-center gap-3 bg-ink px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-widest text-canvas transition-transform hover:translate-x-1"
          >
            Try it online <ArrowDown className="size-4" />
          </a>
          <a
            href={ENGINE_REPO}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-3 border border-ink px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-widest text-ink transition-transform hover:translate-x-1"
          >
            <GithubIcon className="size-4" />
            Get the engine
          </a>
        </div>
      </div>
    </section>
  );
};

/** Average PSNR in dB over 14 clips, from benchmark/README.md in the engine's repository. */
const SCORES: [string, number, string][] = [
  ["RIFE 4.6", 32.37, "trained model"],
  ["Tweenly", 32.29, "hand-written"],
  ["FFmpeg", 31.41, "minterpolate"],
  ["Cross-fade", 25.64, "mixes two frames"],
];
const SCORE_FROM = 20; // the bars start here, and the text says so

/** What using our servers costs right now, as it is set on /admin. */
const offer = (site: Site | null) => {
  if (!site) return "In your browser";
  const { guest, free, pro } = site.plans;
  const seconds = Math.max(guest.on ? guest.dailySeconds : 0, free.on && site.signupsOn ? free.dailySeconds : 0);
  if (seconds > 0) return `Free: ${formatSeconds(seconds)} of video a day${site.billingOn ? `. Pro: ${formatSeconds(pro.dailySeconds)}` : ""}`;
  if (site.billingOn) return `Pro: ${formatSeconds(pro.dailySeconds)} of video a day, ${site.proPriceLabel}`;
  return "New videos are paused right now";
};

/** The engine itself: what it does, how good it is, and the two ways to use it. */
export const Engine = () => {
  const { site } = useSite();
  return (
    <section id="engine" className="mx-auto max-w-6xl px-4 pb-24 pt-20 sm:px-6">
      <Reveal as="h2" className="mb-6 font-display text-6xl uppercase leading-none sm:text-8xl">
        The engine
      </Reveal>
      <Reveal as="p" className="max-w-xl text-base leading-relaxed text-ink-dim">
        It follows how everything moves from one frame to the next, and draws what was in between. Every line of the math is
        ours and open source.
      </Reveal>

      <Reveal className="mt-10">
        <figure className="border border-line-strong bg-canvas">
          <video
            className="w-full"
            width={960}
            height={540}
            src="/demo/engine.mp4"
            poster="/demo/engine.jpg"
            controls
            autoPlay={!window.matchMedia("(prefers-reduced-motion: reduce)").matches}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="The same clip of a running man twice: choppy at 12.5 frames per second, and smooth at 50"
          />
          <figcaption className="grid grid-cols-2 gap-4 px-4 py-3 text-sm text-ink-dim">
            <span>Before: 12.5 fps</span>
            <span>After: 50 fps, made by Tweenly</span>
          </figcaption>
        </figure>
      </Reveal>

      <div className="mt-10 grid gap-x-16 gap-y-10 border border-line-strong bg-canvas p-6 sm:p-8 lg:grid-cols-2">
        <Reveal>
          <h3 className="text-2xl font-semibold tracking-tight">Close to a trained model</h3>
          <p className="mt-3 text-sm leading-relaxed text-ink-dim">
            We hide real frames and let each program remake them. The score says how close they came, in decibel. Higher is
            better, and the bars start at {SCORE_FROM}.
          </p>
          <a
            href={`${ENGINE_REPO}/blob/main/benchmark/README.md`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-sm text-ink underline underline-offset-4"
          >
            All results, and where we lose
          </a>
        </Reveal>
        <Reveal>
          <dl className="space-y-4">
            {SCORES.map(([name, score, kind]) => (
              <div key={name}>
                <dt className="flex justify-between gap-4 text-sm">
                  <span className={name === "Tweenly" ? "font-semibold" : ""}>
                    {name} <span className="font-normal text-ink-dim">{kind}</span>
                  </span>
                </dt>
                <dd className="mt-1.5 flex items-center gap-3">
                  <span className="h-3 flex-1 bg-panel-2" aria-hidden>
                    <span
                      className={`block h-full ${name === "Tweenly" ? "bg-ink" : "bg-ink-faint"}`}
                      style={{ width: `${((score - SCORE_FROM) / (33 - SCORE_FROM)) * 100}%` }}
                    />
                  </span>
                  <span className="font-mono text-sm tabular-nums">{score.toFixed(2)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      <div className="mt-10 grid gap-px border border-line-strong bg-line-strong md:grid-cols-2">
        <div className="bg-canvas p-6 sm:p-8">
          <h3 className="text-2xl font-semibold tracking-tight">Run it yourself</h3>
          <p className="mt-1 text-sm text-ink">Free, no account, no limits</p>
          <p className="mt-4 text-sm leading-relaxed text-ink-dim">
            The whole engine on your own computer, as a command, in Python or as a local API. There is no interface: it is made
            for people who are fine with a terminal.
          </p>
          <pre tabIndex={0} className="mt-5 overflow-x-auto border border-line bg-panel p-4 font-mono text-xs">
            tweenly input.mp4 output.mp4 --factor 4
          </pre>
          <a href="/developers" className="mt-5 inline-block text-sm text-ink underline underline-offset-4">
            How to install it
          </a>
        </div>
        <div className="bg-canvas p-6 sm:p-8">
          <h3 className="text-2xl font-semibold tracking-tight">Let us run it</h3>
          <p className="mt-1 text-sm text-ink">{offer(site)}</p>
          <p className="mt-4 text-sm leading-relaxed text-ink-dim">
            The same engine on our servers, with nothing to install. Upload in the browser
            {!site || site.api.on ? ", or send videos from your own programs with the cloud API" : ""}.
            {!site || site.billingOn ? " Pro pays for more video time, not for a better engine." : ""}
          </p>
          <a href="/interpolate" className="mt-5 inline-block text-sm text-ink underline underline-offset-4">
            Open the app
          </a>
        </div>
      </div>
    </section>
  );
};

const GAPS = 9;

/** Scroll-driven explainer: as you scroll the interpolation factor climbs and more frames fill every gap. */
export const FramesDemo = () => {
  const ref = useRef<HTMLElement>(null);
  const [factor, setFactor] = useState(1);
  useScrollVar(ref, "sticky", (p) => setFactor(1 + Math.min(7, Math.floor(p * 8))));

  return (
    <section ref={ref} className="relative h-[320vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden px-5 sm:px-10">
        <p className="relative z-10 mb-3 font-mono text-[11px] uppercase tracking-widest text-ink-dim">
          01 / What happens to your video
        </p>
        <p className="relative z-10 font-display text-[clamp(6rem,22vw,18rem)] leading-none">
          {24 * factor}
          <span className="ml-3 text-[0.22em] text-ink-dim">
            FPS · {factor}×
          </span>
        </p>

        <div className="relative z-10 mt-10 flex items-end">
          {Array.from({ length: GAPS }, (_, g) => (
            <div key={g} className="flex flex-1 items-end">
              <div className="h-24 w-3 shrink-0 bg-ink sm:h-32 sm:w-5" title="Original frame" />
              <div className="flex flex-1 items-end justify-evenly">
                {Array.from({ length: factor - 1 }, (_, k) => (
                  <div key={k} className="dither-frame h-16 w-1.5 shrink-0 sm:h-24 sm:w-3" title="Generated frame" />
                ))}
              </div>
            </div>
          ))}
          <div className="h-24 w-3 shrink-0 bg-ink sm:h-32 sm:w-5" />
        </div>
        <div className="relative z-10 mt-4 flex gap-6 font-mono text-[10px] uppercase tracking-widest text-ink-dim">
          <span className="flex items-center gap-2">
            <i className="inline-block size-3 bg-ink" /> Your frames
          </span>
          <span className="flex items-center gap-2">
            <i className="dither-frame inline-block size-3" /> Generated by Tweenly
          </span>
        </div>
      </div>
    </section>
  );
};

const STEPS = [
  ["01", "Upload", "Your clip is streamed in and probed for fps, size and audio."],
  ["02", "Chunk", "It is cut into short chunks so many workers can chew in parallel."],
  ["03", "Flow", "The engine measures how everything moves, then new frames are warped into the gaps."],
  ["04", "Merge", "Chunks are stitched back without re-encoding, your audio returns."],
];

export const Steps = () => {
  const ref = useRef<HTMLElement>(null);
  useScrollVar(ref, "viewport");
  return (
    <section ref={ref} className="relative overflow-hidden px-5 pb-4 pt-32 sm:px-10">
      <div className="relative z-10 mx-auto max-w-6xl">
        <Reveal as="p" className="mb-10 font-mono text-[11px] uppercase tracking-widest text-ink-dim">
          02 / How it flows
        </Reveal>
        {STEPS.map(([n, title, text], i) => (
          <Reveal
            key={n}
            delay={i * 80}
            className="step grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-2 border-t border-line-strong py-8 sm:grid-cols-[7rem_1fr_1fr]"
          >
            <span className="font-mono text-sm text-ink-faint">{n}</span>
            <h3 className="step-title font-display text-5xl uppercase leading-none sm:text-7xl">{title}</h3>
            <p className="col-span-2 max-w-sm text-sm leading-relaxed text-ink-dim sm:col-span-1">{text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
};
