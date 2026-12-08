import React from 'react';

interface UjratLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  /** Use inverted white wordmark when rendered on dark obsidian showcase panels. */
  forceDark?: boolean;
}

export const UjratLogo: React.FC<UjratLogoProps> = ({
  className = '',
  size = 28,
  showText = false,
  forceDark = false,
}) => {
  const src = forceDark
    ? showText
      ? '/logo-full-dark.webp'
      : '/logo-mark-dark.webp'
    : showText
      ? '/logo-full.webp'
      : '/logo-mark.webp';

  return (
    <span className={`inline-flex items-center select-none shrink-0 ${className}`}>
      <img
        src={src}
        alt="Ujrat"
        style={{ height: size, width: 'auto' }}
        className="block object-contain select-none"
        draggable={false}
        decoding="async"
      />
    </span>
  );
};

export default UjratLogo;
