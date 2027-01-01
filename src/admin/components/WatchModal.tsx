import { useEffect, useState } from "react";
import CompareVideos from "../../components/JobDetails/CompareVideos";
import Modal from "../../components/Modal";
import type { Job } from "../../interface/Job";
import { isActive } from "../../interface/Job";
import { apiUrl, errorMessage } from "../../lib/axios";
import { adminApi } from "../adminApi";
import type { AdminVideo } from "../types";
import { ErrorNote } from "./ui";

/** One file on its own: the original of an unfinished video, or the file that is left. */
const Single = ({ src, label }: { src: string; label: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <p className="p-8 text-center text-sm text-ink-dim">This browser can't play the file.</p>;
  return (
    <div className="relative">
      <video src={src} controls playsInline className="max-h-[70vh] w-full bg-black object-contain" onError={() => setFailed(true)} />
      <span className="absolute left-2 top-2 rounded-lg bg-black/75 px-2 py-1 text-xs font-semibold text-white">{label}</span>
    </div>
  );
};

const noteFor = (job: Job) => {
  if (isActive(job)) return "This video is still running, so there is no result yet.";
  if (job.status !== "completed") return "This video has no result.";
  if (!job.source.url && !job.output.downloadUrl) return null;
  if (!job.source.url) return "The original was removed.";
  if (!job.output.downloadUrl) return "The result was removed.";
  return null;
};

/** Somebody's video, before and after. The links are made when it opens and work for an hour. */
const WatchModal = ({ video, onClose }: { video: AdminVideo; onClose: () => void }) => {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let open = true;
    adminApi
      .get<{ job: Job }>(`/videos/${video.id}`)
      .then(({ data }) => open && setJob(data.job))
      .catch((err: unknown) => open && setError(errorMessage(err, "Could not load the video")));
    return () => {
      open = false;
    };
  }, [video.id]);

  const before = job?.source.url && apiUrl(job.source.url);
  const after = job?.output.downloadUrl && apiUrl(job.output.downloadUrl);
  const note = job && noteFor(job);

  return (
    <Modal title={video.fileName ?? `Video #${video.id}`} onClose={onClose} size="full">
      {error && (
        <div className="p-5">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {!job && !error && <p className="p-8 text-center text-sm text-ink-dim">Loading…</p>}
      {job && before && after && <CompareVideos job={job} before={before} after={after} />}
      {job && before && !after && <Single src={before} label="Before" />}
      {job && !before && after && <Single src={after} label="After" />}
      {job && !before && !after && <p className="p-8 text-center text-sm text-ink-dim">The files of this video were removed.</p>}
      {note && (before || after) && <p className="border-t border-line px-5 py-3 text-sm text-ink-dim">{note}</p>}
    </Modal>
  );
};

export default WatchModal;
