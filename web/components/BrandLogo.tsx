"use client";

import { useId } from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * The Lattice Vault — Quonx's precision-interlocking isometric hexagonal crystal facets
 * enclosing a suspended 3x3 quantum lattice node matrix (FIPS-204 ML-DSA-65).
 * Uses explicit hex <linearGradient> fills (100% Mises Browser safe).
 */
export function BrandLogo({ size = 34, className = "" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `qx-logo-bg-${uid}`;
  const voltId = `qx-logo-volt-${uid}`;
  const topFacetId = `qx-logo-top-${uid}`;
  const leftFacetId = `qx-logo-left-${uid}`;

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
        <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#15181F" />
          <stop offset="100%" stopColor="#07080A" />
        </linearGradient>
        <linearGradient id={voltId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8FF3D" />
          <stop offset="100%" stopColor="#7CE81E" />
        </linearGradient>
        <linearGradient id={topFacetId} x1="16" y1="12" x2="48" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#242936" />
          <stop offset="100%" stopColor="#12151C" />
        </linearGradient>
        <linearGradient id={leftFacetId} x1="12" y1="20" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#181C24" />
          <stop offset="100%" stopColor="#0A0C10" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill={`url(#${bgId})`}
        stroke="#262B36"
        strokeWidth="1.4"
      />

      {/* Precision Isometric Hexagonal Vault Shell */}
      <polygon
        points="32,8 53,20 53,44 32,56 11,44 11,20"
        fill="#0E1014"
        stroke={`url(#${voltId})`}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <polygon points="32,10.5 50.5,21.2 32,32 13.5,21.2" fill={`url(#${topFacetId})`} />
      <polygon points="13.5,21.2 32,32 32,53.5 13.5,42.8" fill={`url(#${leftFacetId})`} />
      <polygon points="50.5,21.2 50.5,42.8 32,53.5 32,32" fill="#0A0C10" />

      {/* Dual Co-Signature Inner Hex Frame */}
      <polygon
        points="32,16 46,24 46,40 32,48 18,40 18,24"
        fill="#07080A"
        fillOpacity="0.92"
        stroke="#C8FF3D"
        strokeOpacity="0.48"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Suspended 3x3 Quantum Lattice Struts */}
      <g stroke="#C8FF3D" strokeOpacity="0.55" strokeWidth="1.15" strokeLinecap="round">
        <line x1="23.5" y1="27" x2="32" y2="22" />
        <line x1="32" y1="22" x2="40.5" y2="27" />
        <line x1="23.5" y1="37" x2="32" y2="42" />
        <line x1="32" y1="42" x2="40.5" y2="37" />
        <line x1="23.5" y1="27" x2="23.5" y2="37" />
        <line x1="32" y1="22" x2="32" y2="42" />
        <line x1="40.5" y1="27" x2="40.5" y2="37" />
        <line x1="23.5" y1="27" x2="40.5" y2="37" />
        <line x1="40.5" y1="27" x2="23.5" y2="37" />
      </g>

      {/* Suspended Lattice Vertices */}
      <circle cx="32" cy="22" r="2" fill="#F4F5F0" />
      <circle cx="40.5" cy="27" r="2" fill={`url(#${voltId})`} />
      <circle cx="40.5" cy="37" r="2" fill="#F4F5F0" />
      <circle cx="32" cy="42" r="2" fill={`url(#${voltId})`} />
      <circle cx="23.5" cy="37" r="2" fill={`url(#${voltId})`} />
      <circle cx="23.5" cy="27" r="2" fill="#F4F5F0" />

      {/* Center Core Guardian Node */}
      <circle cx="32" cy="32" r="4.1" fill="#07080A" stroke={`url(#${voltId})`} strokeWidth="1.6" />
      <circle cx="32" cy="32" r="1.7" fill={`url(#${voltId})`} />
    </svg>
  );
}
