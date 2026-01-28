import React from 'react';

export const Logo = ({ className = 'w-10 h-10' }) => {
  return (
    <svg
      className={`${className} animate-float`}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 4px 20px rgba(99, 102, 241, 0.6))' }}
    >
      <defs>
        <linearGradient id="logoGradient3D" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>
        <linearGradient id="logoShine" x1="0" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.8)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          <animate attributeName="x1" values="-100;200" dur="3s" repeatCount="indefinite" />
          <animate attributeName="x2" values="0;300" dur="3s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
      
      {/* 3D Shadow layers */}
      <g opacity="0.3">
        <rect x="28" y="18" width="44" height="64" rx="4" fill="#1e1b4b" />
      </g>
      <g opacity="0.5">
        <rect x="26" y="16" width="46" height="66" rx="4" fill="#312e81" />
      </g>
      
      {/* Main document with 3D effect */}
      <rect
        x="24"
        y="14"
        width="48"
        height="68"
        rx="5"
        fill="url(#logoGradient3D)"
        className="animate-pulse-slow"
      />
      
      {/* Folded corner 3D */}
      <path
        d="M 65 14 L 72 14 L 72 21 Z"
        fill="#c084fc"
        opacity="0.8"
      />
      <path
        d="M 65 14 L 72 21 L 65 21 Z"
        fill="#9333ea"
      />
      
      {/* 3D Text lines with depth */}
      <g>
        <line x1="34" y1="27" x2="59" y2="27" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="33" y1="26" x2="58" y2="26" stroke="white" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g>
        <line x1="34" y1="37" x2="64" y2="37" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="33" y1="36" x2="63" y2="36" stroke="white" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g>
        <line x1="34" y1="47" x2="54" y2="47" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="33" y1="46" x2="53" y2="46" stroke="white" strokeWidth="2" strokeLinecap="round" />
      </g>
      
      {/* 3D Profile icon */}
      <circle cx="48" cy="62" r="5.5" fill="rgba(0,0,0,0.2)" />
      <circle cx="48" cy="61" r="5" fill="white" />
      <path
        d="M 41 73 Q 41 68, 48 68 Q 55 68, 55 73"
        fill="rgba(0,0,0,0.2)"
      />
      <path
        d="M 41 72 Q 41 67, 48 67 Q 55 67, 55 72"
        fill="white"
      />
      
      {/* Shine effect */}
      <rect
        x="24"
        y="14"
        width="48"
        height="68"
        rx="5"
        fill="url(#logoShine)"
        opacity="0.5"
      />
    </svg>
  );
};
