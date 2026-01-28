import React from 'react';

export const Logo = ({ className = 'w-10 h-10' }) => {
  return (
    <img
      src="/logo.png"
      alt="ResumeAI Logo"
      className={`${className} object-contain`}
    />
  );
};
