import React, { useState } from 'react';
import { img } from '../lib/img.ts';
import { CATEGORY_IMAGES } from './constants.tsx';
import { ServiceCategory } from '../types.ts';

/**
 * A service photo that never shows a broken image.
 * Chain: own photo -> category photo -> gradient tile with the service icon.
 * Also fixes the old `alt=""` everywhere — screen readers and SEO now get the service name.
 */
const ServiceImage: React.FC<{
  src?: string; category: ServiceCategory; alt: string; icon: string;
  width?: number; className?: string; eager?: boolean;
}> = ({ src, category, alt, icon, width = 600, className = '', eager = false }) => {
  const [step, setStep] = useState(0); // 0 = own photo, 1 = category photo, 2 = gradient fallback
  const catImg = CATEGORY_IMAGES[category];
  if (step >= 2 || !src) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 text-white ${className}`} role="img" aria-label={alt}>
        <span className="text-4xl" aria-hidden="true">{icon}</span>
      </div>
    );
  }
  const url = step === 0 ? img(src, width) : img(catImg, width);
  return (
    <img src={url} alt={alt} width={width} loading={eager ? 'eager' : 'lazy'} decoding="async"
      className={className} onError={() => setStep(s => s + 1)} />
  );
};
export default ServiceImage;
