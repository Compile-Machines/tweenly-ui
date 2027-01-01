import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { formatSeconds } from "../../interface/Usage";
import { useUsage } from "../../lib/usage";
import type { VideoOptions } from "../Home/examples";
import FactorSlider from "./UploadForm/FactorSlider";
import FilePreview from "./UploadForm/FilePreview";
import ModeToggle from "./UploadForm/ModeToggle";
import PreprocessOptions from "./UploadForm/PreprocessOptions";
import UploadProgress from "./UploadForm/UploadProgress";

export interface UploadProgressInfo {
  loaded: number;
  total: number;
}

interface UploadFormProps {
  file: File;
  /** Null when it was removed, or uploaded. */
  onFile: (file: File | null) => void;
  options: VideoOptions;
  onOptions: (options: VideoOptions) => void;
  onSubmit: (input: VideoOptions & { file: File }, onProgress: (p: UploadProgressInfo) => void) => Promise<void>;
  /** Opens the plans dialog (when a limit blocks the upload). */
  onPlans: (reason?: string) => void;
}

const UploadForm = ({ file, onFile, options, onOptions, onSubmit, onPlans }: UploadFormProps) => {
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const { usage } = useUsage();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ loaded: 0, total: 0, bytesPerSecond: 0 });
  const startedAt = useRef(0);

  // The plan's limits. The server checks them too; this only saves a pointless upload.
  const limits = usage?.limits;
  /** Banned or switched off: the upload page says why, and the form is hidden. */
  const off = usage?.blocked != null;
  const effectiveFactor = Math.min(options.factor, limits?.maxFactor ?? options.factor);
  const clipSeconds = durationMs == null ? null : Math.ceil(durationMs / 1000);
  const blocked: string | null = !usage || off
    ? null
    : usage.remainingSeconds <= 0
      ? "You've used today's video allowance."
      : clipSeconds != null && limits && clipSeconds > limits.maxClipSeconds
        ? `This clip is ${formatSeconds(clipSeconds)}. Your plan accepts clips up to ${formatSeconds(limits.maxClipSeconds)}.`
        : clipSeconds != null && clipSeconds > usage.remainingSeconds
          ? `This clip is ${formatSeconds(clipSeconds)}, but you have ${formatSeconds(usage.remainingSeconds)} left today.`
          : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (uploading || off) return;
    if (blocked) {
      onPlans(blocked);
      return;
    }
    setUploading(true);
    startedAt.current = performance.now();
    setProgress({ loaded: 0, total: file.size, bytesPerSecond: 0 });
    try {
      await onSubmit({ ...options, file, factor: effectiveFactor }, ({ loaded, total }) => {
        const seconds = (performance.now() - startedAt.current) / 1000;
        setProgress({ loaded, total, bytesPerSecond: seconds > 0 ? loaded / seconds : 0 });
      });
      onFile(null);
    } catch {
      // the shell already showed the error; keep the file selected so the user can retry
    } finally {
      setUploading(false);
    }
  };

  // An upload that already started stays visible until it ends
  if (off && !uploading) return null;

  return (
    <form onSubmit={submit} className="space-y-6 rounded-xl border border-line bg-panel p-5 sm:p-6">
      <FilePreview file={file} disabled={uploading} onRemove={() => onFile(null)} onDuration={setDurationMs} />
      <FactorSlider
        value={effectiveFactor}
        disabled={uploading || off}
        onChange={(factor) => onOptions({ ...options, factor })}
        allowedMax={limits?.maxFactor}
        onPlans={() => onPlans()}
      />
      <ModeToggle value={options.mode} disabled={uploading || off} onChange={(mode) => onOptions({ ...options, mode })} />
      <PreprocessOptions value={options.preprocess} disabled={uploading || off} onChange={(preprocess) => onOptions({ ...options, preprocess })} />
      {uploading && <UploadProgress {...progress} />}
      {blocked && (
        <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-sm" role="alert">
          <span>{blocked}</span>
          <button type="button" onClick={() => onPlans(blocked)} className="text-ink underline underline-offset-2">
            See plans
          </button>
        </p>
      )}
      <button
        type="submit"
        disabled={uploading || off || blocked != null}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-flow px-4 py-2.5 text-sm font-medium text-canvas transition-colors hover:bg-flow-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-faint"
      >
        {uploading ? "Uploading…" : `Create ${effectiveFactor}× video`}
      </button>
    </form>
  );
};

export default UploadForm;
