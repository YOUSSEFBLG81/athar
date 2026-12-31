import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'noir' | 'forest' | 'cream';
  className?: string;
}

const sizeMap = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-16 w-16',
  xl: 'h-24 w-24',
};

const srcMap = {
  noir: '/pwa-192x192.png',
  forest: '/athar-badge-forest.png',
  cream: '/athar-badge-cream.png',
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  variant = 'noir',
  className = '',
}) => {
  return (
    <div
      className={`${sizeMap[size]} shrink-0 overflow-hidden rounded-full border border-[#D4A36A]/35 bg-[#141311] ${className}`}
    >
      <img
        src={srcMap[variant]}
        alt="Athar Café — أثر كافيه"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    </div>
  );
};
