import Modal from "../Modal";
import ExampleClip from "./ExampleClip";
import type { Example } from "./examples";

const METHOD = { flow: "Optical flow", blend: "Blend" } as const;

interface ExampleModalProps {
  example: Example;
  /** The highest smoothness of the person's plan. */
  maxFactor: number;
  onUse: () => void;
  onClose: () => void;
}

/** An example up close, with the settings that made it. */
const ExampleModal = ({ example, maxFactor, onUse, onClose }: ExampleModalProps) => {
  const { options, credit } = example;
  const link = "underline underline-offset-2 hover:text-ink";
  return (
    <Modal title={example.title} onClose={onClose} wide>
      <div className="grid sm:grid-cols-2">
        <div className="relative mx-auto aspect-3/4 w-full max-w-sm bg-black sm:max-w-none">
          <ExampleClip example={example} large />
        </div>
        <div className="flex flex-col gap-5 p-5">
          <p className="text-sm leading-relaxed text-ink-dim">{example.text}</p>
          <dl className="divide-y divide-line border-y border-line text-sm">
            {[
              ["Smoothness", `${options.factor}×`],
              ["Method", METHOD[options.mode]],
              ["Clean-up", options.preprocess.join(", ") || "None"],
            ].map(([name, value]) => (
              <div key={name} className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-dim">{name}</dt>
                <dd className="capitalize">{value}</dd>
              </div>
            ))}
          </dl>
          <div>
            <button onClick={onUse} className="w-full rounded-lg bg-flow px-4 py-2.5 text-sm font-medium text-canvas hover:bg-flow-strong">
              Use these settings
            </button>
            {options.factor > maxFactor && <p className="mt-2 text-xs text-ink-dim">Your plan goes up to {maxFactor}×, so your video is made with {maxFactor}×.</p>}
          </div>
          <p className="mt-auto text-xs leading-relaxed text-ink-dim">
            Shown at half speed, so the difference is easy to see. Video:{" "}
            <a href={credit.url} target="_blank" rel="noreferrer" className={link}>
              {credit.title}
            </a>{" "}
            by {credit.by},{" "}
            {credit.licenseUrl ? (
              <a href={credit.licenseUrl} target="_blank" rel="noreferrer" className={link}>
                {credit.license}
              </a>
            ) : (
              credit.license
            )}
            . Cut and changed with Tweenly.
          </p>
        </div>
      </div>
    </Modal>
  );
};

export default ExampleModal;
