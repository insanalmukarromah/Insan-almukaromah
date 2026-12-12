import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, title, className = '' }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasError = !src || failedSrc === src;

  if (hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#1B263B] text-white p-6 text-center overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
          viewBox="0 0 200 200"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect x="55" y="55" width="90" height="90" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
          <rect
            x="55"
            y="55"
            width="90"
            height="90"
            transform="rotate(45 100 100)"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="1.5"
          />
          <circle cx="100" cy="100" r="32" fill="none" stroke="#D4AF37" strokeWidth="1" />
        </svg>
        <BookOpen className="w-7 h-7 text-[#D4AF37] mb-2 relative z-10" />
        <p className="text-sm font-medium text-white/90 relative z-10 max-w-xs">
          {title || alt}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
};
