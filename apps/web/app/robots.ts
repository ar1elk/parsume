import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/auth'],
    },
    sitemap: 'https://cheetah-res.com/sitemap.xml',
  };
}
