export default function sitemap() {
  const site = process.env.SITE_URL || 'http://localhost:3000';
  const now = new Date();
  return [
    { url: `${site}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${site}/sponsor`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
  ];
}
