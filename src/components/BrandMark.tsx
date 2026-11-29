import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
  onClick?: () => void;
}

export const BrandMark: React.FC<BrandMarkProps> = ({compact = false, onClick}) => {
  const emblem = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`font-display font-semibold tracking-[0.14em] text-[#3F414E] dark:text-[#F1F2F7] whitespace-nowrap ${
          compact ? 'text-xs' : 'text-sm sm:text-base'
        }`}
      >
        Espectro
      </span>
      <svg
        viewBox="0 0 36 36"
        aria-hidden="true"
        className={compact ? 'h-6 w-6 shrink-0' : 'h-7 w-7 sm:h-8 sm:w-8 shrink-0'}
      >
        <defs>
          <linearGradient id="espectro-pebble-grad" x1="15%" y1="10%" x2="85%" y2="92%">
            <stop offset="0%" stopColor="#8E97FD" />
            <stop offset="60%" stopColor="#7C86E8" />
            <stop offset="100%" stopColor="#B8BEFF" />
          </linearGradient>
        </defs>
        <path
          d="M18 4.5C23.5 4.5 29.5 14.5 29.5 22.8C29.5 28.4 24.7 31.5 18 31.5C11.3 31.5 6.5 28.4 6.5 22.8C6.5 14.5 12.5 4.5 18 4.5Z"
          fill="url(#espectro-pebble-grad)"
        />
        <path
          d="M10.5 24.5C13.5 22.2 16.5 23.4 19.2 24.8C21.8 26.2 24.8 25.8 27.6 24.1C26.7 28.1 23 30.2 18 30.2C13.6 30.2 11.2 28 10.5 24.5Z"
          fill="#FAF8F5"
          fillOpacity="0.45"
        />
        <circle cx="21.5" cy="14" r="2.2" fill="#FAF8F5" fillOpacity="0.55" />
      </svg>
      <span
        className={`font-display font-semibold tracking-[0.14em] text-[#3F414E] dark:text-[#F1F2F7] whitespace-nowrap ${
          compact ? 'text-xs' : 'text-sm sm:text-base'
        }`}
      >
        Adulto
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Ir para o menu inicial do Espectro Adulto"
        className="inline-flex min-h-[40px] items-center rounded-xl px-1.5 transition-opacity hover:opacity-80"
      >
        {emblem}
      </button>
    );
  }

  return emblem;
};
