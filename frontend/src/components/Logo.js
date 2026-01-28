import React from 'react';

export const Logo = ({ className = 'w-10 h-10' }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="logoGradient" x1="50" y1="10" x2="50" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="40%" stopColor="#FFA500" />
          <stop offset="100%" stopColor="#FF4500" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      {/* Y-shaped path */}
      <path
        d="M 30 85 
           L 30 55 
           C 30 50, 32 45, 35 42
           L 45 25
           L 45 15
           C 45 12, 47 10, 50 10
           C 53 10, 55 12, 55 15
           L 55 25
           L 65 42
           C 68 45, 70 50, 70 55
           L 70 85
           C 70 88, 68 90, 65 90
           L 35 90
           C 32 90, 30 88, 30 85
           Z
           M 40 30
           L 50 45
           L 60 30
           L 50 20
           Z"
        fill="url(#logoGradient)"
        filter="url(#glow)"
      />
    </svg>
  );
};
