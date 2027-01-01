import { useEffect, useRef } from "react";
import { cn } from "../../lib/utils";
import type { Example } from "./examples";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One clip, before on the left and after on the right. It loads and plays only while it is on the screen. */
const ExampleClip = ({ example, large }: { example: Example; large?: boolean }) => {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element || reducedMotion()) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void element.play().catch(() => undefined);
        else element.pause();
      },
      { threshold: 0.5 },
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  const label = cn("absolute z-10 rounded-full bg-black/70 px-2.5 py-1 text-white", large ? "bottom-3 text-sm" : "bottom-14 text-xs");
  return (
    <>
      <video
        ref={video}
        src={`/examples/${example.id}.mp4`}
        poster={`/examples/${example.id}.jpg`}
        muted
        loop
        playsInline
        preload="none"
        controls={reducedMotion() && large}
        className="absolute inset-0 size-full object-cover"
        aria-label={`${example.title}: the original on the left, the result on the right`}
      />
      <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-white/70" />
      <span className={cn(label, large ? "left-3" : "left-5")}>{large ? `Before, ${example.fps} fps` : "Before"}</span>
      <span className={cn(label, large ? "right-3" : "right-5")}>{large ? `After, ${example.fps * example.options.factor} fps` : "After"}</span>
    </>
  );
};

export default ExampleClip;
