"use client";

import { useId } from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 32, className = "" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const outerId = `qs-outer-${uid}`;
  const leftId = `qs-left-${uid}`;
  const rightId = `qs-right-${uid}`;
  const coreId = `qs-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={outerId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={leftId} x1="12" y1="10" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={rightId} x1="32" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#161D35" />
          <stop offset="100%" stopColor="#090A0F" />
        </linearGradient>
        <linearGradient id={coreId} x1="22" y1="18" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      <path
        d="M32 4L56 14V31.6C56 45.4 46.1 55.4 32 60C17.9 55.4 8 45.4 8 31.6V14L32 4Z"
        fill={`url(#${outerId})`}
      />
      <path
        d="M32 7.5L11.2 16.2V31.6C11.2 43.3 19.7 51.9 32 56.3V7.5Z"
        fill={`url(#${leftId})`}
      />
      <path
        d="M32 7.5L52.8 16.2V31.6C52.8 43.3 44.3 51.9 32 56.3V7.5Z"
        fill={`url(#${rightId})`}
      />
      <path
        d="M32 16L44 23V37L32 44L20 37V23L32 16Z"
        stroke={`url(#${coreId})`}
        strokeWidth="2.1"
        fill="rgba(56, 189, 248, 0.08)"
      />
      <path
        d="M32 16V44M20 23L44 37M44 23L20 37"
        stroke={`url(#${coreId})`}
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />
      <circle cx="32" cy="30" r="4.2" fill={`url(#${coreId})`} />
      <circle cx="32" cy="16" r="2.2" fill="#38BDF8" />
      <circle cx="44" cy="23" r="2.2" fill="#6366F1" />
      <circle cx="44" cy="37" r="2.2" fill="#10B981" />
      <circle cx="32" cy="44" r="2.2" fill="#10B981" />
      <circle cx="20" cy="37" r="2.2" fill="#6366F1" />
      <circle cx="20" cy="23" r="2.2" fill="#38BDF8" />
    </svg>
  );
}
