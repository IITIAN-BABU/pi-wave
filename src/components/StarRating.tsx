import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: 'xs' | 'sm' | 'md';
  showValue?: boolean;
  onClick?: () => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  reviewCount,
  size = 'sm',
  showValue = false,
  onClick,
}) => {
  const iconSize = size === 'xs' ? 12 : size === 'md' ? 18 : 15;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 ${
        onClick ? 'hover:opacity-80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9900] rounded-sm' : ''
      }`}
    >
      {showValue && (
        <span className="text-sm font-semibold text-[#0F1111] tabular-nums">{rating.toFixed(1)}</span>
      )}
      <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const fillRatio = Math.max(0, Math.min(1, rating - (starIndex - 1)));
          if (fillRatio >= 0.75) {
            return (
              <Star
                key={starIndex}
                size={iconSize}
                className="text-[#DE7921] fill-[#FFA41C] shrink-0"
                strokeWidth={1.6}
              />
            );
          }
          if (fillRatio >= 0.25) {
            return (
              <span
                key={starIndex}
                className="relative inline-flex shrink-0"
                style={{ width: iconSize, height: iconSize }}
              >
                <Star
                  size={iconSize}
                  className="text-[#DE7921] fill-transparent absolute inset-0"
                  strokeWidth={1.6}
                />
                <span className="overflow-hidden absolute inset-y-0 left-0 w-1/2">
                  <Star
                    size={iconSize}
                    className="text-[#DE7921] fill-[#FFA41C]"
                    strokeWidth={1.6}
                  />
                </span>
              </span>
            );
          }
          return (
            <Star
              key={starIndex}
              size={iconSize}
              className="text-[#DE7921] fill-transparent shrink-0"
              strokeWidth={1.6}
            />
          );
        })}
      </span>
      {typeof reviewCount === 'number' && (
        <span className="text-xs text-[#007185] hover:text-[#C7511F] tabular-nums">
          {reviewCount.toLocaleString('en-IN')}
        </span>
      )}
    </Wrapper>
  );
};
