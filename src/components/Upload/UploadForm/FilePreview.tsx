import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatBytes, formatDuration } from "../../../lib/utils";

interface FilePreviewProps {
  file: File;
  disabled: boolean;
  onRemove: () => void;
  /** Reports the clip length once the browser has read it, so the form can check it against the plan. */
  onDuration: (durationMs: number | null) => void;
}

/** The chosen video, before it is uploaded. */
const FilePreview = ({ file, disabled, onRemove, onDuration }: FilePreviewProps) => {
  const [preview, setPreview] = useState<string>();
  const [meta, setMeta] = useState<{ durationMs: number; width: number; height: number } | null>(null);

  useEffect(() => {
    onDuration(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    setMeta(null);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-canvas">
      <video
        src={preview}
        className="aspect-video w-full bg-black object-contain"
        muted
        controls
        playsInline
        onLoadedMetadata={(event) => {
          const video = event.currentTarget;
          setMeta({ durationMs: video.duration * 1000, width: video.videoWidth, height: video.videoHeight });
          if (Number.isFinite(video.duration)) onDuration(video.duration * 1000);
        }}
      />
      <div className="flex items-center gap-3 p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-ink-faint">
            {formatBytes(file.size)}
            {meta && ` · ${meta.width}×${meta.height} · ${formatDuration(meta.durationMs)}`}
          </p>
        </div>
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-dim hover:bg-panel-2 hover:text-ink disabled:opacity-40"
          onClick={onRemove}
          disabled={disabled}
          aria-label="Remove file"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
};

export default FilePreview;
