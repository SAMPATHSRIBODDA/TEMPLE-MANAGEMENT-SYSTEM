/**
 * Universal Cloudinary Bandwidth & Performance Optimizer
 *
 * Automatically injects Cloudinary transformations:
 * - f_auto: Automatically serves AVIF/WebP based on browser/device support
 * - q_auto: Automatically applies optimal visual compression (~70% bandwidth reduction)
 * - Optional maxWidth limit with crop: 'limit'
 */
export function getOptimizedImageUrl(url?: string, maxWidth?: number): string {
  if (!url || typeof url !== 'string') return '';

  // If Cloudinary URL and not already transformed
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    if (url.includes('/f_auto') || url.includes('/q_auto')) {
      return url;
    }

    const transformParams = maxWidth
      ? `f_auto,q_auto,w_${maxWidth},c_limit/`
      : 'f_auto,q_auto/';

    return url.replace('/upload/', `/upload/${transformParams}`);
  }

  return url;
}
