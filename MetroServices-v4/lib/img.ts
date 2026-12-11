// Serve smaller, modern images. Cloudinary URLs get f_auto (WebP/AVIF) + q_auto + a width;
// Unsplash URLs get auto=format&fit=crop. Everything else is returned untouched.
//
// BUG FIX (v4): the old code checked `!clean.includes('/upload/f_auto')` and then did a
// blind string replace — it could double-transform an already-transformed URL, and a
// naive "strip the first segment" fix would delete the /v1234567/ version segment.
// Cloudinary URLs are: /image/upload/[transform/]v1234567/file  OR  /image/upload/file
// We parse that structure instead of guessing.
export const img = (url: string | undefined | null, width = 600): string => {
  if (!url) return '';
  const clean = url.split('?')[0];
  if (clean.includes('res.cloudinary.com') && clean.includes('/image/upload/')) {
    const [head, rest = ''] = clean.split('/image/upload/');
    if (rest.startsWith('f_auto')) return clean; // already transformed — leave it alone
    const transform = `f_auto,q_auto,w_${width}`;
    const versioned = rest.match(/^(v\d+\/.*)$/);
    if (versioned) return `${head}/image/upload/${transform}/${versioned[1]}`;
    const first = rest.split('/')[0];
    // First segment is a transform if it looks like one (commas, or f_/q_/w_/c_ prefixes)
    if (first.includes(',') || /^(f_|q_|w_|c_|h_)/.test(first)) {
      return `${head}/image/upload/${transform}/${rest.slice(first.length + 1)}`;
    }
    return `${head}/image/upload/${transform}/${rest}`;
  }
  if (url.includes('images.unsplash.com')) {
    return `${clean}?auto=format&fit=crop&q=75&w=${width}`;
  }
  return url;
};

/** Fallback chain for a service photo: own photo -> category photo -> '' (gradient placeholder). */
export const fallbackFor = (serviceImage: string | undefined, categoryImage: string | undefined): string =>
  serviceImage || categoryImage || '';
