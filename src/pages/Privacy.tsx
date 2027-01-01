import { useEffect } from "react";
import type { ReactNode } from "react";
import Logo from "../components/Logo";
import { useSite } from "../lib/site";

const CONTACT = "jianofreomagtangob@gmail.com";
const UPDATED = "January 2, 2027";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 text-base leading-relaxed text-ink-dim">
    <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
    {children}
  </section>
);

const List = ({ items }: { items: [string, string][] }) => (
  <ul className="list-disc space-y-2 pl-5">
    {items.map(([name, text]) => (
      <li key={name}>
        <span className="font-medium text-ink">{name}:</span> {text}
      </li>
    ))}
  </ul>
);

const Mail = () => (
  <a href={`mailto:${CONTACT}`} className="break-all text-ink underline underline-offset-2">
    {CONTACT}
  </a>
);

/** /privacy. Every sentence describes what the code does: change this page together with it. */
const Privacy = () => {
  const { site } = useSite();
  useEffect(() => {
    document.title = "Privacy policy - Tweenly";
  }, []);

  return (
    <div className="h-full overflow-y-auto bg-canvas">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <a href="/docs" className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo className="h-5 w-auto shrink-0" />
            Tweenly
          </a>
          <a href="/interpolate" className="text-sm text-ink-dim hover:text-ink">
            Open the app
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-10 px-5 pb-24 pt-12">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Privacy policy</h1>
          <p className="mt-3 text-sm text-ink-dim">Last changed: {UPDATED}</p>
          <p className="mt-5 text-base leading-relaxed text-ink-dim">
            Tweenly is made and run by Jiano Freo. This page says what Tweenly saves about you, who can see it, and how to have it deleted. Questions: <Mail />
          </p>
        </div>

        <Section title="Who can see your videos">
          <p>
            <strong className="font-semibold text-ink">The admin of Tweenly can watch the videos you upload and the results.</strong> This is to fix problems and to stop misuse. Don&apos;t upload
            a video that the admin must not see.
          </p>
          <p>Other users can&apos;t see your videos. Your videos are not sold, and not used to train AI.</p>
        </Section>

        <Section title="What is saved">
          <List
            items={[
              ["Your videos", "the original, the result, the file name, and details such as length, size and the options you chose"],
              ["Your account, if you make one", "your email address, your name if you enter it, and your password in a form that can't be read back"],
              ["Without an account", "a random number in your browser, which connects you to your videos"],
              ["Your internet address", "a code made from it is saved with each video, to keep the daily limits fair and to block misuse. The address itself is not saved in the database"],
              ["If you pay for Pro", "GCash or Maya, the amount, and the reference number you enter. Tweenly never gets your card or wallet login"],
              ["If you use the API", "the names of your keys and when they were last used"],
            ]}
          />
          <p>When you send a video or a payment, the admin gets a message with your email address and the file name or the reference number.</p>
          <p>Your browser keeps your login and your settings. Tweenly shows no ads and has no advertising trackers.</p>
        </Section>

        <Section title="How long it is kept">
          <List
            items={[
              [
                "Videos",
                site && !site.removesOldFiles
                  ? "until you delete them. There is no storage limit right now. If there is one later, the oldest files can be removed earlier"
                  : "until you delete them. When the storage is almost full, the oldest files are removed earlier",
              ],
              ["Videos sent through the API", "about 24 hours"],
              ["Accounts and payments", "until you ask to have them deleted, unless the law requires keeping them longer"],
            ]}
          />
          <p>When you delete a video in the app, its files are deleted too. Backup copies of the database, without the videos, can still contain its details for some time.</p>
        </Section>

        <Section title="Which companies are involved">
          <List
            items={[
              ["Amazon Web Services", "the server, in Australia"],
              ["Cloudflare", "the website and the stored videos"],
              ["Neon", "the database"],
              ["Telegram and Brevo", "the messages to the admin"],
              ["Google", "the fonts on the website"],
            ]}
          />
          <p>They process data to provide these services, also outside your country. Like every website you open, they can see your internet address when your browser connects to them.</p>
        </Section>

        <Section title="Your choices">
          <p>
            You can delete your videos in the app at any time. To see, correct or delete your other data, or your whole account, write to <Mail /> from the email address of your account.
          </p>
          <p>If you live in the Philippines and are not happy with the answer, you can also contact the National Privacy Commission.</p>
        </Section>

        <Section title="Changes">
          <p>When this policy changes, the new version is on this page, with a new date at the top.</p>
        </Section>
      </main>
    </div>
  );
};

export default Privacy;
