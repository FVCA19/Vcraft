import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

interface SilkImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbackSrc?: string;
  alt: string;
}

export const SilkImage: React.FC<SilkImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  ...rest
}) => {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failedAll, setFailedAll] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setFailedAll(false);
  }, [src]);

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setFailedAll(true);
    }
  };

  if (failedAll) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-champagne-cream via-soft-silk-sand to-primary-container text-primary/70 p-4 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 mb-1.5 text-accent" aria-hidden="true" />
        <span className="font-display text-sm text-primary line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
      {...rest}
    />
  );
};
