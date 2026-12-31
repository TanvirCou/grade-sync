// The browser icons (src/app/icon.svg, favicon.ico, apple-icon.png) show the
// same mark. Change them together.
const Logo = ({ size, onDark = false }: { size: number; onDark?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
    <rect
      width="64"
      height="64"
      rx="16"
      className={onDark ? 'fill-white' : 'fill-brand'}
    />
    <g strokeWidth="8" strokeLinecap="round">
      <path
        d="M43.4 20.2A17 17 0 1 0 48.3 36.5"
        className={onDark ? 'stroke-brand-deep' : 'stroke-white'}
      />
      <path d="M48 34.2H34.8" className="stroke-marigold" />
    </g>
  </svg>
);

export default Logo;
