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
        <linearGradient id="logoGradient" x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#667eea" />
          <stop offset="100%" stopColor="#764ba2" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      {/* Document/Resume Icon */}
      <rect
        x="25"
        y="15"
        width="50"
        height="70"
        rx="5"
        fill="url(#logoGradient)"
        filter="url(#glow)"
      />
      
      {/* Folded corner */}
      <path
        d="M 65 15 L 75 15 L 75 25 Z"
        fill="#9333ea"
        opacity="0.6"
      />
      
      {/* Text lines */}
      <line x1="35" y1="30" x2="60" y2="30" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="40" x2="65" y2="40" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="50" x2="55" y2="50" stroke="white" strokeWidth="2" strokeLinecap="round" />
      
      {/* Profile icon */}
      <circle cx="50" cy="65" r="5" fill="white" />
      <path
        d="M 42 75 Q 42 70, 50 70 Q 58 70, 58 75"
        fill="white"
      />
    </svg>
  );
};
