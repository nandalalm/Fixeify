// Ask Cloudinary for an optimised, auto-format (WebP/AVIF) copy of an image. Cloudinary
// generates it once and serves it from its CDN with long-lived cache headers.
// Non-Cloudinary URLs (placeholders, local previews, data URLs) are returned unchanged.
const MARKER = "/image/upload/";

const withTransform = (url: string, transform: string): string => {
  if (!url.includes("res.cloudinary.com") || !url.includes(MARKER)) return url;
  return url.replace(MARKER, `${MARKER}${transform}/`);
};

// Cropped to exactly width x height (for fixed-shape tiles such as category cards)
export const cloudinaryUrl = (url: string, width: number, height: number): string =>
  withTransform(url, `f_auto,q_auto,c_fill,w_${width},h_${height}`);

// Only scaled down to at most `width`, never cropped, so the page's own CSS (e.g. object-cover)
// frames the whole photo exactly as it would the original. Use for profile and pro photos.
export const cloudinaryResize = (url: string, width: number): string =>
  withTransform(url, `f_auto,q_auto,c_limit,w_${width}`);
