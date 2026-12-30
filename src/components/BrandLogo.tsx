export function BrandLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="masalLogoBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f5d5ec" />
          <stop offset="1" stopColor="#dfd1f7" />
        </linearGradient>
        <linearGradient id="masalLogoMoon" x1="18" y1="8" x2="32" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff3cb" />
          <stop offset="1" stopColor="#e8b85a" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="16" fill="url(#masalLogoBg)" />
      {/* Yumuşak hilal */}
      <path
        d="M28.5 11.5C24.2 12.1 21 15.8 21 20.2C21 22.1 21.6 23.8 22.6 25.2C18.6 24.7 15.5 21.3 15.5 17.2C15.5 13 18.7 9.5 22.8 9.1C24.9 8.9 26.9 9.8 28.5 11.5Z"
        fill="url(#masalLogoMoon)"
      />
      {/* Minik parlayan yıldız */}
      <path
        d="M32.5 11.5L33.4 14L36 14.9L33.4 15.8L32.5 18.3L31.6 15.8L29 14.9L31.6 14L32.5 11.5Z"
        fill="#fff8dc"
      />
      {/* Açık masal kitabı */}
      <path
        d="M11 28.5C14.8 26.8 20.5 27.2 24 29.8V39C20.4 36.8 14.9 36.3 11 37.8V28.5Z"
        fill="#ffffff"
        stroke="#7c3f8c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M37 28.5C33.2 26.8 27.5 27.2 24 29.8V39C27.6 36.8 33.1 36.3 37 37.8V28.5Z"
        fill="#fbf4fd"
        stroke="#7c3f8c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarMotif({ className = 'w-5 h-5 text-[#dfb151]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.2L14.2 8.9L21 11.1L14.2 13.3L12 20L9.8 13.3L3 11.1L9.8 8.9L12 2.2Z" />
    </svg>
  );
}

export function ButterflyMotif({ className = 'w-8 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 30" fill="none" className={className} aria-hidden="true">
      <ellipse cx="13" cy="11" rx="9" ry="7" transform="rotate(-22 13 11)" fill="#f4b8dc" fillOpacity="0.88" />
      <ellipse cx="27" cy="11" rx="9" ry="7" transform="rotate(22 27 11)" fill="#d6c0f7" fillOpacity="0.9" />
      <ellipse cx="14" cy="20" rx="6" ry="5" transform="rotate(20 14 20)" fill="#f9d2e8" fillOpacity="0.85" />
      <ellipse cx="26" cy="20" rx="6" ry="5" transform="rotate(-20 26 20)" fill="#e7dafc" fillOpacity="0.85" />
      <path d="M20 8V23" stroke="#7c3f8c" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 8C19 5.5 17.5 4.2 16 4" stroke="#7c3f8c" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 8C21 5.5 22.5 4.2 24 4" stroke="#7c3f8c" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
