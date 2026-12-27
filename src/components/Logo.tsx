/** The Tweenly mark: a disc in motion, with one slice behind it for each in-between frame. Size it by height (h-5 w-auto). */
const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="4 19 93 62" className={className} fill="currentColor" aria-hidden>
    <circle cx="66" cy="50" r="30" />
    <path d="M50.95 20.07A30 30 0 0 0 50.95 79.93A33.5 33.5 0 0 1 50.95 20.07Z" />
    <path d="M37.17 20.48A30 30 0 0 0 37.17 79.52A33.5 33.5 0 0 1 37.17 20.48Z" />
    <path d="M24.61 21.68A30 30 0 0 0 24.61 78.32A33.5 33.5 0 0 1 24.61 21.68Z" />
  </svg>
);

export default Logo;
