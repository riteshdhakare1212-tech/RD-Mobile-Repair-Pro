import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { BRAND_LOGO_URL } from '../lib/assets';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-16 w-16 rounded-2xl',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'sm', className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${SIZE_MAP[size]} flex items-center justify-center bg-gradient-to-br from-blue-600 to-slate-900 border border-blue-400/30 shrink-0 ${className}`}
        aria-label="RD Mobile Repair Pro"
      >
        <Smartphone className="h-1/2 w-1/2 text-blue-200" />
      </div>
    );
  }

  return (
    <img
      src={BRAND_LOGO_URL}
      alt="RD Mobile Repair Pro logo"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_MAP[size]} object-cover shrink-0 border border-blue-400/20 bg-[#060A12] ${className}`}
    />
  );
};
