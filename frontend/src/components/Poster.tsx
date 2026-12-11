import { useState } from 'react';
import { resolveAssetUrl } from '../api/client';
import { titleToHue } from '../utils/format';

interface PosterProps {
  title: string;
  posterUrl?: string;
  className?: string;
  compact?: boolean;
}

export function Poster({ title, posterUrl, className = '', compact = false }: PosterProps) {
  const [failedSrc, setFailedSrc] = useState('');
  const src = resolveAssetUrl(posterUrl);
  const showImage = src !== '' && src !== failedSrc;

  if (showImage) {
    return (
      <img
        src={src}
        alt={`Poster of ${title}`}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`aspect-[2/3] w-full object-cover ${className}`}
      />
    );
  }

  const hue = titleToHue(title);
  return (
    <div
      role="img"
      aria-label={`Placeholder poster for ${title}`}
      className={`flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 p-4 text-center ${className}`}
      style={{ background: `linear-gradient(160deg, hsl(${hue} 65% 38%), hsl(${(hue + 50) % 360} 55% 14%))` }}
    >
      {compact ? (
        <span className="text-lg font-extrabold text-white/90" aria-hidden="true">
          {title.charAt(0).toUpperCase()}
        </span>
      ) : (
        <>
          <span className="text-4xl" aria-hidden="true">
            🎬
          </span>
          <span className="line-clamp-3 text-sm font-bold text-white/90 drop-shadow">{title}</span>
        </>
      )}
    </div>
  );
}
