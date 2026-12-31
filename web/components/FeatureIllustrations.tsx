export function PlainWarningsIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-16 w-28" aria-hidden="true">
      <defs>
        <linearGradient id="feat-warn-bg" x1="0" y1="0" x2="120" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#161925" />
          <stop offset="100%" stopColor="#0E111B" />
        </linearGradient>
        <linearGradient id="feat-warn-accent" x1="16" y1="12" x2="104" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="112" height="60" rx="12" fill="url(#feat-warn-bg)" stroke="rgba(255,255,255,0.09)" />
      <rect x="14" y="16" width="24" height="8" rx="4" fill="#EF4444" fillOpacity="0.22" stroke="#EF4444" strokeWidth="1" />
      <circle cx="20" cy="20" r="2" fill="#EF4444" />
      <rect x="44" y="17" width="60" height="6" rx="3" fill="#334155" />
      <rect x="14" y="32" width="90" height="6" rx="3" fill="url(#feat-warn-accent)" fillOpacity="0.85" />
      <rect x="14" y="45" width="56" height="6" rx="3" fill="#1E293B" />
      <rect x="76" y="43" width="28" height="10" rx="5" fill="#10B981" fillOpacity="0.18" stroke="#10B981" strokeWidth="1" />
    </svg>
  );
}

export function GuardianKeyIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-16 w-28" aria-hidden="true">
      <defs>
        <linearGradient id="feat-key-grad" x1="14" y1="10" x2="106" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="feat-key-card" x1="0" y1="0" x2="120" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#161925" />
          <stop offset="100%" stopColor="#0D101B" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="112" height="60" rx="12" fill="url(#feat-key-card)" stroke="rgba(255,255,255,0.09)" />
      {/* Lattice polygon */}
      <path d="M40 16L54 24V40L40 48L26 40V24L40 16Z" stroke="url(#feat-key-grad)" strokeWidth="1.8" fill="rgba(56,189,248,0.08)" />
      <path d="M40 16V48M26 24L54 40M54 24L26 40" stroke="url(#feat-key-grad)" strokeWidth="1.1" strokeOpacity="0.6" />
      <circle cx="40" cy="32" r="4" fill="url(#feat-key-grad)" />
      {/* Key beam to lock */}
      <path d="M56 32H88M80 32V39M86 32V37" stroke="url(#feat-key-grad)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="96" cy="32" r="8" stroke="#10B981" strokeWidth="1.6" fill="rgba(16,185,129,0.12)" />
      <path d="M93 32L95.2 34.2L99.5 29.8" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SharedGuardIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-16 w-28" aria-hidden="true">
      <defs>
        <linearGradient id="feat-dapp-grad" x1="16" y1="10" x2="104" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id="feat-dapp-bg" x1="0" y1="0" x2="120" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#161925" />
          <stop offset="100%" stopColor="#0D101B" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="112" height="60" rx="12" fill="url(#feat-dapp-bg)" stroke="rgba(255,255,255,0.09)" />
      <circle cx="28" cy="24" r="7" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.4" />
      <circle cx="28" cy="48" r="7" fill="#1E293B" stroke="#6366F1" strokeWidth="1.4" />
      <circle cx="92" cy="36" r="10" fill="rgba(16,185,129,0.14)" stroke="#10B981" strokeWidth="1.6" />
      <path d="M35 24L56 36M35 48L56 36M64 36H82" stroke="url(#feat-dapp-grad)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M60 22L70 26.5V35.5C70 42 65.5 46.8 60 49C54.5 46.8 50 42 50 35.5V26.5L60 22Z" fill="url(#feat-dapp-grad)" fillOpacity="0.22" stroke="url(#feat-dapp-grad)" strokeWidth="1.6" />
      <circle cx="60" cy="35" r="2.6" fill="#38BDF8" />
    </svg>
  );
}
