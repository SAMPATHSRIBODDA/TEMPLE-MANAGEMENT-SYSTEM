/**
 * Universal Cloudinary Bandwidth & Performance Optimizer for React Native
 *
 * Automatically injects Cloudinary transformations:
 * - f_auto: Automatically serves WebP / optimal formats for Android and iOS
 * - q_auto: Automatically applies visual compression, saving 70-80% cellular data
 * - Optional maxWidth limit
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
