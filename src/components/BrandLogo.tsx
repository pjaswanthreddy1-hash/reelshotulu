import React from 'react';

interface BrandLogoProps {
  name?: string;
  showPillars?: boolean;
  pillars?: string[];
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Faithful wordmark for REELSHOTULU:
 * Tall condensed italic typography with a bold, unmistakable fiery stylized letter "S"
 * matching the business card's flame-slashed S centerpiece.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  name = 'REELSHOTULU',
  showPillars = false,
  pillars = ['SHOOT', 'EDIT', 'CREATE'],
  size = 'md',
  className = '',
}) => {
  const upper = name.toUpperCase();
  const sIndex = upper.indexOf('S');
  const leftPart = sIndex > 0 ? upper.slice(0, sIndex) : upper;
  const rightPart = sIndex > 0 ? upper.slice(sIndex + 1) : '';

  const textSizes = {
    sm: 'text-[26px] sm:text-3xl tracking-[0.05em]',
    md: 'text-4xl sm:text-5xl tracking-[0.05em]',
    lg: 'text-5xl sm:text-6xl md:text-7xl tracking-[0.05em]',
    xl: 'text-6xl sm:text-8xl md:text-[108px] tracking-[0.04em]',
  };

  const sSvgSizes = {
    sm: 'w-6 h-7 sm:w-7 sm:h-8 -mx-0.5',
    md: 'w-8 h-10 sm:w-10 sm:h-12 -mx-0.5',
    lg: 'w-11 h-14 sm:w-14 sm:h-16 md:w-16 md:h-20 -mx-1',
    xl: 'w-14 h-16 sm:w-20 sm:h-24 md:w-24 md:h-28 -mx-1.5',
  };

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <div className="inline-flex items-center leading-none">
        <span
          className={`font-display italic font-bold text-white drop-shadow-[0_2px_18px_rgba(255,255,255,0.14)] ${textSizes[size]}`}
        >
          {leftPart}
        </span>

        {sIndex > 0 && (
          <svg
            viewBox="0 0 80 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`${sSvgSizes[size]} shrink-0 drop-shadow-[0_0_18px_rgba(232,42,30,0.9)]`}
            aria-label="S"
          >
            <defs>
              <linearGradient id="rsBoltSGrad" x1="68" y1="4" x2="12" y2="92" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF8A2B" />
                <stop offset="35%" stopColor="#FF3D1F" />
                <stop offset="72%" stopColor="#E62216" />
                <stop offset="100%" stopColor="#B81010" />
              </linearGradient>
              <linearGradient id="rsBoltSCore" x1="58" y1="12" x2="22" y2="84" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFD27D" />
                <stop offset="50%" stopColor="#FF6B2B" />
                <stop offset="100%" stopColor="#FF3A1E" />
              </linearGradient>
            </defs>

            {/* Bold fiery lightning-S silhouette matching the REELSHOTULU business card */}
            <path
              d="M72 4 C54 11, 31 21, 15 36 C9 42, 10 51, 20 53 L47 55 C38 66, 24 77, 7 91 C29 85, 53 74, 65 59 C72 51, 69 40, 58 39 L33 37 C43 26, 56 15, 72 4 Z"
              fill="url(#rsBoltSGrad)"
            />

            {/* Top-right flame accent wisp */}
            <path
              d="M64 14 C56 17, 47 22, 41 28 C48 21, 56 14, 66 9 Z"
              fill="#FFB347"
              fillOpacity="0.85"
            />

            {/* Molten inner S-spine highlight */}
            <path
              d="M59 14 C46 21, 31 30, 22 40 C20 42, 21 46, 26 46 L52 48 C56 48, 57 52, 54 56 C46 65, 34 74, 19 83 C32 76, 46 66, 54 57 C59 51, 58 46, 51 45 L27 43 C24 43, 23 41, 25 39 C34 30, 46 22, 59 14 Z"
              fill="url(#rsBoltSCore)"
              fillOpacity="0.72"
            />
          </svg>
        )}

        {rightPart && (
          <span
            className={`font-display italic font-bold text-white drop-shadow-[0_2px_18px_rgba(255,255,255,0.14)] ${textSizes[size]}`}
          >
            {rightPart}
          </span>
        )}
      </div>

      {showPillars && (
        <div className="mt-1.5 flex items-center gap-3 w-full justify-center">
          <span className="h-[1px] flex-1 max-w-[56px] bg-gradient-to-r from-transparent to-white/45" />
          <span className="font-mono-tech text-[9px] sm:text-[10px] tracking-[0.32em] text-white/75 uppercase whitespace-nowrap">
            {pillars.join(' • ')}
          </span>
          <span className="h-[1px] flex-1 max-w-[56px] bg-gradient-to-l from-transparent to-white/45" />
        </div>
      )}
    </div>
  );
};
