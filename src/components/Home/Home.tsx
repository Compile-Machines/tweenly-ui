import { ChevronLeft, ChevronRight, Film, Plus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { formatSeconds } from "../../interface/Usage";
import { useUsage } from "../../lib/usage";
import { cn } from "../../lib/utils";
import ExampleClip from "./ExampleClip";
import ExampleModal from "./ExampleModal";
import { EXAMPLES } from "./examples";
import type { Example, VideoOptions } from "./examples";

const START = "Start";
const FACTORS = [2, 4, 8];
/** The card to start with sits between the examples, so there is something to see on both sides of it. */
const START_AT = 2;
const CARDS: Array<Example | null> = [...EXAMPLES.slice(0, START_AT), null, ...EXAMPLES.slice(START_AT)];
/** Which group every card belongs to. */
const GROUPS = CARDS.map((example) => example?.group ?? START);
const TABS = [START, ...new Set(EXAMPLES.map((example) => example.group))];

/** Scrolls a row sideways until the given child is in the middle. */
const center = (parent: HTMLElement | null, index: number, instant = false) => {
  const child = parent?.children[index] as HTMLElement | undefined;
  if (!parent || !child) return;
  const still = instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  parent.scrollTo({ left: child.offsetLeft + child.offsetWidth / 2 - parent.clientWidth / 2, behavior: still ? "instant" : "smooth" });
};

interface HomeProps {
  options: VideoOptions;
  onOptions: (options: VideoOptions) => void;
  onFile: (file: File) => void;
  onPlans: (reason?: string) => void;
  /** Shown above the cards, for example why uploads are off. */
  notice?: ReactNode;
}

/** The first screen: start with a video, or look at what Tweenly does with different kinds of them. */
const Home = ({ options, onOptions, onFile, onPlans, notice }: HomeProps) => {
  const { usage } = useUsage();
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLElement>(null);
  const [active, setActive] = useState(START_AT);
  const [dragging, setDragging] = useState(false);
  const [shown, setShown] = useState<Example | null>(null);

  const limits = usage?.limits;
  const maxFactor = limits?.maxFactor ?? 8;
  const factor = Math.min(options.factor, maxFactor);
  const off = usage?.blocked != null;
  const usedUp = !off && usage != null && usage.remainingSeconds <= 0;

  const pick = () => input.current?.click();
  const take = (files: FileList | null) => {
    const file = files?.[0];
    if (file && !off) onFile(file);
  };

  // The card nearest to the middle is the active one
  useEffect(() => {
    const element = row.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      const middle = element.scrollLeft + element.clientWidth / 2;
      const gaps = [...element.children].map((card) => Math.abs((card as HTMLElement).offsetLeft + (card as HTMLElement).offsetWidth / 2 - middle));
      setActive(gaps.indexOf(Math.min(...gaps)));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      element.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = (index: number) => center(row.current, index);

  // Begin at the card to start with, without a visible jump
  useLayoutEffect(() => center(row.current, START_AT, true), []);

  // On a phone not all groups fit: keep the active one in view
  const tab = TABS.indexOf(GROUPS[active] ?? START);
  useEffect(() => center(tabs.current, tab), [tab]);

  const card = (index: number) =>
    cn(
      "relative aspect-3/4 h-full shrink-0 snap-center overflow-hidden rounded-[1.25rem] border text-left transition duration-300 motion-reduce:transition-none",
      index === active ? "border-line-strong" : "scale-90 border-line opacity-60 hover:opacity-100 focus-visible:opacity-100",
    );
  const arrow = "absolute top-1/2 z-10 hidden -translate-y-1/2 border border-line-strong bg-canvas p-2.5 text-ink-dim hover:text-ink disabled:hidden sm:block";

  return (
    <div
      className="relative flex flex-1 flex-col"
      onDragOver={(event) => {
        event.preventDefault();
        if (!off) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        take(event.dataTransfer.files);
      }}
    >
      <h1 className="sr-only">Make a video smoother</h1>
      <nav ref={tabs} aria-label="Examples" className="relative flex shrink-0 gap-1 overflow-x-auto pb-2 pr-4 pt-3 max-lg:ml-14 [scrollbar-width:none] lg:justify-center lg:px-14">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => goTo(GROUPS.indexOf(tab))}
            aria-current={GROUPS[active] === tab ? "true" : undefined}
            className={cn("shrink-0 px-3 py-2 text-sm", GROUPS[active] === tab ? "font-medium text-ink" : "text-ink-dim hover:text-ink")}
          >
            {tab}
          </button>
        ))}
      </nav>

      {notice && <div className="mx-auto w-full max-w-2xl px-4 pt-2">{notice}</div>}

      <div className="relative my-auto py-4">
        <div
          ref={row}
          className="relative flex h-(--card) snap-x snap-mandatory gap-1 overflow-x-auto px-[calc(50%-var(--card)*0.375)] [--card:clamp(16rem,min(62dvh,100vw),38rem)] [scrollbar-width:none] sm:gap-5"
        >
          {CARDS.map((example, index) =>
            example ? (
              <button key={example.id} onClick={() => setShown(example)} className={card(index)} aria-label={`${example.title}. Open the example`}>
                <ExampleClip example={example} />
                <span className="absolute inset-x-0 top-0 bg-linear-to-b from-black/75 to-transparent p-4 pb-12 text-white">
                  <span className="block text-xs text-white/85">{example.group}</span>
                  <span className="mt-1 block text-lg font-semibold leading-snug">{example.title}</span>
                </span>
              </button>
            ) : (
              <button key={START} onClick={pick} disabled={off} className={cn(card(index), "start-card grid place-items-center p-6 disabled:cursor-not-allowed")}>
                <span className="flex flex-col items-center gap-3 text-center">
                  <span className="grid size-12 place-items-center border border-line-strong bg-canvas">
                    <Film className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="text-2xl font-semibold leading-tight tracking-tight">{off ? "Uploads are off" : "Start with a video"}</span>
                  {!off && <span className="text-sm text-ink-dim">Click to choose one, or drop it here</span>}
                  {!off && limits && <span className="text-xs text-ink-dim">Clips up to {formatSeconds(limits.maxClipSeconds)}</span>}
                </span>
              </button>
            ),
          )}
        </div>
        <button className={cn(arrow, "left-4")} onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous card">
          <ChevronLeft className="size-5" strokeWidth={1.75} />
        </button>
        <button className={cn(arrow, "right-4")} onClick={() => goTo(active + 1)} disabled={active === GROUPS.length - 1} aria-label="Next card">
          <ChevronRight className="size-5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="mx-auto w-full max-w-2xl shrink-0 px-4 pb-5 sm:pb-8">
        {usedUp && (
          <p className="mb-2 flex flex-wrap items-center justify-between gap-2 border border-warn/40 bg-warn/10 px-3 py-2 text-sm" role="status">
            You&apos;ve used today&apos;s video allowance.
            <button onClick={() => onPlans("You've used today's video allowance.")} className="underline underline-offset-2">
              See plans
            </button>
          </p>
        )}
        <div className={cn("flex items-center gap-3 border bg-panel p-2.5", dragging ? "border-flow" : "border-line-strong")}>
          <button onClick={pick} disabled={off} className="flex min-w-0 flex-1 items-center gap-3 p-1.5 text-left text-sm text-ink-dim hover:text-ink disabled:cursor-not-allowed disabled:opacity-60">
            <Plus className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="truncate">{dragging ? "Drop it to start" : "Add a video"}</span>
          </button>
          <div role="group" aria-label="Smoothness" className="flex shrink-0 border border-line-strong">
            {FACTORS.map((value) => (
              <button
                key={value}
                aria-pressed={factor === value}
                onClick={() => (value > maxFactor ? onPlans(`Your plan goes up to ${maxFactor}×.`) : onOptions({ ...options, factor: value }))}
                aria-label={value > maxFactor ? `${value} times, not in your plan` : `${value} times`}
                className={cn("px-3 py-2 text-sm tabular-nums", factor === value ? "bg-ink font-medium text-canvas" : value > maxFactor ? "text-ink-faint hover:text-ink" : "text-ink-dim hover:text-ink")}
              >
                {value}×
              </button>
            ))}
          </div>
        </div>
      </div>

      <input
        ref={input}
        type="file"
        accept="video/*"
        className="hidden"
        aria-label="Video file"
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />
      {shown && (
        <ExampleModal
          example={shown}
          maxFactor={maxFactor}
          onClose={() => setShown(null)}
          onUse={() => {
            onOptions(shown.options);
            setShown(null);
            if (!off) pick();
          }}
        />
      )}
    </div>
  );
};

export default Home;
