export default function robots() {
  const site = process.env.SITE_URL || 'http://localhost:3000';
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/sponsor/', '/api/batch'] },
    sitemap: `${site}/sitemap.xml`,
  };
}
