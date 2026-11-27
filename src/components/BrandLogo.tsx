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
        rx="6"
        fill="#1E2432"
        stroke="#364156"
        strokeWidth="1.2"
      />
      <rect x="6.4" y="9" width="2.3" height="6" rx="1.15" fill="#94A3B8" />
      <rect x="10.85" y="5.5" width="2.3" height="13" rx="1.15" fill="#3B82F6" />
      <rect x="15.3" y="8" width="2.3" height="8" rx="1.15" fill="#F1F5F9" />
    </svg>
  );
};
