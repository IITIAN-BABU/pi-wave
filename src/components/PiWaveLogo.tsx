import React from 'react';

interface PiWaveLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  brandName?: string;
}

export const PiWaveLogo: React.FC<PiWaveLogoProps> = ({
  variant = 'light',
  size = 'md',
  brandName = 'Pi Wave',
}) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#131921]';
  const sizeClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-[22px]';
  const waveWidth = size === 'sm' ? 68 : size === 'lg' ? 112 : 84;
  const waveHeight = size === 'sm' ? 8 : size === 'lg' ? 12 : 9;

  return (
    <span className={`inline-flex flex-col items-start leading-none select-none whitespace-nowrap shrink-0 ${textColor}`}>
      <span className={`font-display font-extrabold tracking-tight flex items-baseline gap-0.5 ${sizeClass}`}>
        <span className="text-[#FF9900] font-bold">π</span>
        <span>{brandName}</span>
      </span>
      <svg
        width={waveWidth}
        height={waveHeight}
        viewBox="0 0 84 10"
        fill="none"
        aria-hidden="true"
        className="mt-0.5"
      >
        <path
          d="M2 5.5C12 1.2 22 9.8 34 5.5C46 1.2 58 9.2 72 4.8C76 3.5 79.5 2.4 82 2"
          stroke="#FF9900"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M77.5 1L82.5 1.8L80.2 6.2"
          stroke="#FF9900"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
