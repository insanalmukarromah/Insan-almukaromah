import React, { useState } from 'react';
import { APP_CONFIG } from '../../shared/appConfig.ts';

interface BrandMarkProps {
  variant?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md';
  logoPath?: string;
  brandName?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'auto',
  size = 'md',
  logoPath = APP_CONFIG.logoPath,
  brandName = APP_CONFIG.brandName,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgFailed = !logoPath || failedSrc === logoPath;

  const iconDimension = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textColor =
    variant === 'light'
      ? 'text-white'
      : variant === 'dark'
      ? 'text-[#1B263B]'
      : 'text-[#1B263B] dark:text-white';
  const textSize = size === 'sm' ? 'text-sm' : 'text-sm sm:text-base';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      {!imgFailed ? (
        <img
          src={logoPath}
          alt={`Logo ${brandName}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(logoPath)}
          className={`${iconDimension} object-contain shrink-0`}
        />
      ) : (
        <svg viewBox="0 0 48 48" className={`${iconDimension} shrink-0`} aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="28"
            height="28"
            fill="#1B263B"
            stroke="#D4AF37"
            strokeWidth="2.5"
          />
          <rect
            x="10"
            y="10"
            width="28"
            height="28"
            transform="rotate(45 24 24)"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="2"
          />
          <circle cx="24" cy="24" r="5" fill="#D4AF37" />
        </svg>
      )}
      <span className={`font-bold tracking-tight ${textSize} ${textColor} whitespace-nowrap`}>
        {brandName}
      </span>
    </span>
  );
};
