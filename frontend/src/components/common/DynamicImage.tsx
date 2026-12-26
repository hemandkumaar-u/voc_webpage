import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface DynamicImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  square?: boolean;
  priority?: boolean;
}

export function DynamicImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  square = false,
  priority = false,
}: DynamicImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`dynamic-image-fallback ${square ? 'dynamic-image-fallback--square' : ''} ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff size={24} aria-hidden="true" />
        <span>{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'sync' : 'async'}
      onError={() => setFailed(true)}
    />
  );
}
