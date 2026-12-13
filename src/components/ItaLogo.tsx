interface ItaLogoProps {
  className?: string;
  /** Stroke width of the rings. */
  strokeWidth?: number;
}

/**
 * ITA mark — three rings, a centre dot and a short stem.
 * Uses currentColor so it works on both themes and inside the orb.
 */
export default function ItaLogo({ className = 'h-7 w-7', strokeWidth = 1.9 }: ItaLogoProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="11" r="8.4" stroke="currentColor" strokeWidth={strokeWidth} />
      <circle cx="12" cy="11" r="4.6" stroke="currentColor" strokeWidth={strokeWidth} />
      <circle cx="12" cy="11" r="1.5" fill="currentColor" />
      <path
        d="M6.6 16.7 4.2 19.1"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}
