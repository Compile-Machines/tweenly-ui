import { useEffect, useState } from "react";
import type { VideoOptions } from "../components/Home/examples";
import Home from "../components/Home/Home";
import UploadForm from "../components/Upload/UploadForm";
import type { UploadProgressInfo } from "../components/Upload/UploadForm";
import { useSettings } from "../lib/settings";
import { useUsage } from "../lib/usage";

interface UploadPageProps {
  onUpload: (input: VideoOptions & { file: File }, onProgress: (p: UploadProgressInfo) => void) => Promise<void>;
  onPlans: (reason?: string) => void;
}

/** The home screen, and the form once a video is chosen. Both change the same options. */
const UploadPage = ({ onUpload, onPlans }: UploadPageProps) => {
  const { usage } = useUsage();
  const { settings } = useSettings();
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<VideoOptions>({ factor: settings.defaultFactor, mode: settings.defaultMode, preprocess: settings.defaultPreprocess });

  // Changing the defaults in Settings updates the screen straight away
  useEffect(
    () => setOptions({ factor: settings.defaultFactor, mode: settings.defaultMode, preprocess: settings.defaultPreprocess }),
    [settings.defaultFactor, settings.defaultMode, settings.defaultPreprocess],
  );

  const notice = usage?.blocked && (
    <p className="mb-4 break-words rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm" role="status">
      {usage.blocked.message}
    </p>
  );
  if (!file) return <Home options={options} onOptions={setOptions} onFile={setFile} onPlans={onPlans} notice={notice} />;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 lg:py-10">
      <h1 className="mb-8 text-center text-3xl font-semibold tracking-tight">{usage?.blocked ? "Uploads are off" : "How smooth should it be?"}</h1>
      {notice}
      <UploadForm file={file} onFile={setFile} options={options} onOptions={setOptions} onSubmit={onUpload} onPlans={onPlans} />
    </div>
  );
};

export default UploadPage;
