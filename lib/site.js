// The public site address. SITE_URL overrides it (for staging); local dev uses localhost.
export const DOMAIN = 'gitwrapped.site';
export const SITE = (process.env.SITE_URL
  || (process.env.NODE_ENV === 'production' ? `https://${DOMAIN}` : 'http://localhost:3000')).replace(/\/$/, '');

// Our share hashtag (unique to us; #GitWrapped is taken). One per year: #DevStory2026.
export const hashtag = (year) => `#DevStory${year}`;
