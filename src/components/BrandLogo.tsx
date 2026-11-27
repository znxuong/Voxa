import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Geometric commercial acoustic mark for Voxa.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 22, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Voxa"
    >
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="5"
        fill="#181A1F"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.2"
      />
      <rect x="6.5" y="9" width="2.2" height="6" rx="1" fill="#8F95A3" />
      <rect x="10.9" y="5.5" width="2.2" height="13" rx="1" fill="#2E6BE6" />
      <rect x="15.3" y="8" width="2.2" height="8" rx="1" fill="#ECEEF2" />
    </svg>
  );
};
