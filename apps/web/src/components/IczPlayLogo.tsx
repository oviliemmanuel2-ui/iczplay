import React from 'react';

export function IczPlayLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 font-black tracking-tight select-none">
      <span
        className={`relative inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#00E676] to-[#00B85C] text-[#101C35] shadow-brand-glow ${iconDim}`}
      >
        <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none" aria-hidden="true">
          <path
            d="M13.5 2L5 13.5H11.5L10.5 22L19 10.5H12.5L13.5 2Z"
            fill="currentColor"
          />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#FFB020] ring-2 ring-[#101C35]" />
      </span>
      <span className={`${textSize} leading-none tracking-tight`}>
        <span className="text-white">ICZ</span>
        <span className="text-[#00E676]">PLAY</span>
      </span>
    </span>
  );
}
