import { isSafeImageUrl, PROMO_IMAGE_URL, PromoConfig } from '../data/products';
import { SafeImage } from './SafeImage';

interface PromoMediaProps {
  promo: PromoConfig;
  className?: string;
}

export function PromoMedia({ promo, className = 'w-full h-72 lg:h-full object-cover' }: PromoMediaProps) {
  const safeUrl = isSafeImageUrl(promo.mediaUrl || '') ? promo.mediaUrl : PROMO_IMAGE_URL;

  if (promo.mediaType === 'video' && isSafeImageUrl(promo.mediaUrl || '')) {
    return (
      <video
        key={safeUrl}
        src={safeUrl}
        controls
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={promo.headline || 'Video promocional Crown Star'}
        className={`bg-light-surface-container-low ${className}`}
      />
    );
  }

  return (
    <SafeImage
      src={safeUrl}
      alt={promo.headline || 'Productos cosméticos en promoción semanal de Crown Star'}
      className={className}
    />
  );
}
