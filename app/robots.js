import { SITE as site } from '@/lib/site';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/sponsor/', '/api/batch'] },
    sitemap: `${site}/sitemap.xml`,
  };
}
