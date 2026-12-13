/** Glowing glass orb with the ITA mark and two thin orbit rings. */
export default function HeroOrb({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none relative ${className}`} aria-hidden="true">
      {/* Soft radial glow behind the orb */}
      <div className="hero-glow absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl sm:h-[400px] sm:w-[400px]" />

      <div className="relative animate-orb-float motion-reduce:animate-none">
        <svg
          viewBox="0 0 260 260"
          className="h-[176px] w-[176px] sm:h-[210px] sm:w-[210px]"
          role="presentation"
        >
          <defs>
            <radialGradient id="ita-orb-body" cx="36%" cy="26%" r="78%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="30%" stopColor="rgb(var(--accent))" stopOpacity="0.55" />
              <stop offset="72%" stopColor="rgb(var(--accent))" stopOpacity="0.22" />
              <stop offset="100%" stopColor="rgb(var(--accent-2))" stopOpacity="0.34" />
            </radialGradient>
            <radialGradient id="ita-orb-shine" cx="34%" cy="24%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ita-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--accent-2))" stopOpacity="0.95" />
              <stop offset="55%" stopColor="rgb(var(--accent))" stopOpacity="0.45" />
              <stop offset="100%" stopColor="rgb(var(--accent-2))" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="ita-rim" x1="0%" y1="0%" x2="60%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="55%" stopColor="rgb(var(--accent-2))" stopOpacity="0.55" />
              <stop offset="100%" stopColor="rgb(var(--accent-2))" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Orbit rings behind the sphere */}
          <g className="orbit-spin-slow" opacity="0.95">
            <ellipse
              cx="130"
              cy="130"
              rx="120"
              ry="42"
              fill="none"
              stroke="url(#ita-ring)"
              strokeWidth="1.6"
              transform="rotate(-18 130 130)"
            />
            <circle cx="248" cy="118" r="3.6" fill="rgb(var(--accent-2))" />
            <circle cx="248" cy="118" r="7" fill="rgb(var(--accent-2))" opacity="0.25" />
          </g>
          <g className="orbit-spin-reverse" opacity="0.8">
            <ellipse
              cx="130"
              cy="130"
              rx="116"
              ry="56"
              fill="none"
              stroke="rgb(var(--accent))"
              strokeOpacity="0.6"
              strokeWidth="1.3"
              transform="rotate(26 130 130)"
            />
            <circle cx="18" cy="148" r="2.8" fill="rgb(var(--accent))" />
            <circle cx="18" cy="148" r="6" fill="rgb(var(--accent))" opacity="0.25" />
          </g>

          {/* Sphere */}
          <circle cx="130" cy="130" r="74" fill="url(#ita-orb-body)" />
          <circle cx="130" cy="130" r="74" fill="url(#ita-orb-shine)" opacity="0.4" />
          <circle cx="130" cy="130" r="73" fill="none" stroke="url(#ita-rim)" strokeWidth="1.8" />
          <circle
            cx="130"
            cy="130"
            r="61"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1"
          />

          {/* ITA mark inside the sphere */}
          <g fill="none" stroke="rgba(255,255,255,0.92)" strokeLinecap="round">
            <circle cx="130" cy="128" r="27" strokeWidth="5" />
            <circle cx="130" cy="128" r="14" strokeWidth="4.5" />
            <path d="M112 146 98 160" strokeWidth="5" />
          </g>
          <circle cx="130" cy="128" r="5" fill="rgba(255,255,255,0.95)" />
        </svg>
      </div>
    </div>
  );
}
