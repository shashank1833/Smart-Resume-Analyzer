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
        <linearGradient id="logoGradient" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="50%" stopColor="#FFA500" />
          <stop offset="100%" stopColor="#FF6347" />
        </linearGradient>
      </defs>
      <path
        d="M20 85 L35 55 L50 75 L65 55 L80 85 L50 15 L20 85 Z"
        fill="url(#logoGradient)"
        className="drop-shadow-2xl"
      />
    </svg>
  );
};
